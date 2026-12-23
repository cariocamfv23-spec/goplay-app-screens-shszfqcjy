// FLYER CREATOR 2.0 — ETAPA A: hook do chat conversacional.
//
// Liga o interpretador determinístico (flyer-conversation.ts) ao estado da
// tela: cada comando entendido MUTA o estado que gera o FlyerArtSpec
// (flyerData + designData + escudo-como-fundo + campos exclusivos do chat) e
// cria uma NOVA versão no histórico — nada é apagado. Desfazer, refazer e
// recuperar versão restauram o snapshot completo via os setters da tela.
//
// Persistência é LOCAL (localStorage via flyer-chat-history.ts), sem tabelas
// novas, sem backend. Nada aqui simula IA: é interpretação por regras PT-BR.

import { useCallback, useEffect, useRef, useState } from "react"
import { interpretFlyerCommand } from "@/lib/flyer-conversation"
import {
  loadFlyerChat,
  saveFlyerChat,
  newChatId,
  type FlyerChatMessage,
  type FlyerChatOverlay,
  type FlyerChatVersion,
  type FlyerVersionSnapshot,
} from "@/lib/flyer-chat-history"
import type {
  FlyerArtSpec,
  FlyerData,
  FlyerDesignData,
} from "@/lib/flyer-types"

/** Props do hook — setters são os useState da tela do Criador. */
export interface UseFlyerChatParams {
  flyerData: FlyerData
  designData: FlyerDesignData
  badgeAsBackground: boolean
  setFlyerData: React.Dispatch<React.SetStateAction<FlyerData>>
  setDesignData: React.Dispatch<React.SetStateAction<FlyerDesignData>>
  setBadgeAsBackground: React.Dispatch<React.SetStateAction<boolean>>
}

interface FlyerChatState {
  messages: FlyerChatMessage[]
  versions: FlyerChatVersion[]
  activeIndex: number
}

const EMPTY_CHAT: FlyerChatState = {
  messages: [],
  versions: [],
  activeIndex: -1,
}

export function useFlyerChat(params: UseFlyerChatParams) {
  const [chat, setChat] = useState<FlyerChatState>(EMPTY_CHAT)
  const [overlay, setOverlay] = useState<FlyerChatOverlay>({})

  /** refs "latest" — callbacks memorizados leem sempre o valor atual. */
  const stateRef = useRef(params)
  stateRef.current = params
  const chatRef = useRef(chat)
  const overlayRef = useRef(overlay)
  overlayRef.current = overlay
  const loadedRef = useRef(false)

  useEffect(() => {
    chatRef.current = chat
  }, [chat])

  /** Restaura um snapshot completo nos estados da tela. */
  const applySnapshot = useCallback((snap: FlyerVersionSnapshot) => {
    const s = stateRef.current
    s.setFlyerData({ ...snap.flyerData })
    s.setDesignData({ ...snap.designData })
    s.setBadgeAsBackground(snap.badgeAsBackground)
    setOverlay({ ...snap.overlay })
  }, [])

  // Recuperação do histórico persistido (localStorage) na montagem:
  // mensagens e versões voltam à lista, mas o snapshot NÃO é aplicado
  // automaticamente — a pessoa recupera tocando na versão (evita sobrescrever
  // uma arte recém-criada com estado antigo, surpresa indesejada).
  useEffect(() => {
    const persisted = loadFlyerChat()
    loadedRef.current = true
    if (
      !persisted ||
      (persisted.versions.length === 0 && persisted.messages.length === 0)
    ) {
      return
    }
    const activeIndex = Math.min(
      Math.max(persisted.activeIndex, 0),
      persisted.versions.length - 1,
    )
    const restored: FlyerChatState = {
      messages: persisted.messages,
      versions: persisted.versions,
      activeIndex: persisted.versions.length > 0 ? activeIndex : -1,
    }
    setChat({
      ...restored,
      messages: [
        ...restored.messages,
        {
          id: newChatId(),
          role: "assistant",
          text: "Histórico recuperado — toque numa versão abaixo para reaplicá-la.",
          at: Date.now(),
        },
      ],
    })
    // setters e load são estáveis; roda uma única vez na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persistência local a cada mudança do histórico (versões + mensagens).
  useEffect(() => {
    if (!loadedRef.current) return
    if (chat.versions.length === 0 && chat.messages.length === 0) return
    saveFlyerChat({
      messages: chat.messages,
      versions: chat.versions,
      activeIndex: chat.activeIndex,
    })
  }, [chat])

  /** Envia um comando: interpreta, muta o estado e versiona (quando muda). */
  const send = useCallback(
    (
      text: string,
      currentSpec: FlyerArtSpec,
      currentStockLabel?: string | null,
    ) => {
      const trimmed = text.trim()
      if (trimmed.length === 0) return
      const userMsg: FlyerChatMessage = {
        id: newChatId(),
        role: "user",
        text: trimmed,
        at: Date.now(),
      }
      const result = interpretFlyerCommand(trimmed, currentSpec)
      const assistantMsg: FlyerChatMessage = {
        id: newChatId(),
        role: "assistant",
        text: result.notUnderstood
          ? (result.help ??
            "Não entendi esse comando. Tente algo como \u201cAumente o nome dos times\u201d.")
          : result.changes.map((c) => c.label).join(" · "),
        at: Date.now(),
      }

      // Sem mutação real (nada entendido): registra a conversa, NÃO cria
      // versão — o histórico só guarda mudança real na arte.
      if (result.notUnderstood) {
        const prev = chatRef.current
        setChat({
          ...prev,
          messages: [...prev.messages, userMsg, assistantMsg],
        })
        return
      }

      const s = stateRef.current
      const beforeSnapshot: FlyerVersionSnapshot = {
        flyerData: { ...s.flyerData },
        designData: { ...s.designData },
        badgeAsBackground: s.badgeAsBackground,
        overlay: { ...overlayRef.current },
      }

      // Mutações cirúrgicas: só campos efetivamente alterados pelo comando.
      const fd: FlyerData = { ...s.flyerData }
      if (result.spec.date !== currentSpec.date) fd.date = result.spec.date
      if (result.spec.time !== currentSpec.time) fd.time = result.spec.time
      if (result.spec.location !== currentSpec.location)
        fd.location = result.spec.location
      s.setFlyerData(fd)

      const dd: FlyerDesignData = { ...s.designData }
      if (result.spec.styleId !== currentSpec.styleId)
        dd.styleId = result.spec.styleId
      if (result.spec.palette.text !== currentSpec.palette.text)
        dd.textColorOverride = result.spec.palette.text
      if (result.spec.palette.accent !== currentSpec.palette.accent)
        dd.accentColorOverride = result.spec.palette.accent
      if (result.spec.palette.accentSoft !== currentSpec.palette.accentSoft)
        dd.accentSoftColorOverride = result.spec.palette.accentSoft
      if (result.spec.palette.bg !== currentSpec.palette.bg)
        dd.bgColorOverride = result.spec.palette.bg
      if (result.stockImage) {
        dd.imageSource = "stock"
        dd.stockImage = result.stockImage.url
        dd.stockLabel = result.stockImage.label
      }
      s.setDesignData(dd)

      const nextOverlay: FlyerChatOverlay = {
        titleScale: result.spec.titleScale,
        badgeScale: result.spec.badgeScale,
        emphasizedInfo: result.spec.emphasizedInfo
          ? [...result.spec.emphasizedInfo]
          : undefined,
      }
      setOverlay(nextOverlay)

      const afterSnapshot: FlyerVersionSnapshot = {
        flyerData: fd,
        designData: dd,
        badgeAsBackground: s.badgeAsBackground,
        overlay: nextOverlay,
      }

      const versions = [...chatRef.current.versions]
      if (versions.length === 0) {
        versions.push({
          id: newChatId(),
          label: "Arte original",
          at: Date.now(),
          snapshot: beforeSnapshot,
        })
      }
      versions.push({
        id: newChatId(),
        label: (result.changes[0]?.label ?? trimmed).slice(0, 60),
        at: Date.now(),
        snapshot: afterSnapshot,
      })
      setChat({
        messages: [...chatRef.current.messages, userMsg, assistantMsg],
        versions,
        activeIndex: versions.length - 1,
      })
    },
    [],
  )

  /** Desfazer: volta para a versão imediatamente anterior. */
  const undo = useCallback(() => {
    const prev = chatRef.current
    if (prev.activeIndex <= 0) return
    const idx = prev.activeIndex - 1
    const snap = prev.versions[idx]?.snapshot
    if (!snap) return
    applySnapshot(snap)
    setChat({
      ...prev,
      activeIndex: idx,
      messages: [
        ...prev.messages,
        {
          id: newChatId(),
          role: "assistant",
          text: "Versão anterior recuperada (desfazer).",
          at: Date.now(),
        },
      ],
    })
  }, [applySnapshot])

  /** Refazer: reaplica a versão à frente da atual, se houver. */
  const redo = useCallback(() => {
    const prev = chatRef.current
    if (prev.activeIndex >= prev.versions.length - 1) return
    const idx = prev.activeIndex + 1
    const snap = prev.versions[idx]?.snapshot
    if (!snap) return
    applySnapshot(snap)
    setChat({
      ...prev,
      activeIndex: idx,
      messages: [
        ...prev.messages,
        {
          id: newChatId(),
          role: "assistant",
          text: "Versão seguinte reaplicada (refazer).",
          at: Date.now(),
        },
      ],
    })
  }, [applySnapshot])

  /** Recupera qualquer versão do histórico pelo índice. */
  const restoreVersion = useCallback(
    (index: number) => {
      const prev = chatRef.current
      const snap = prev.versions[index]?.snapshot
      if (!snap) return
      applySnapshot(snap)
      setChat({
        ...prev,
        activeIndex: index,
        messages: [
          ...prev.messages,
          {
            id: newChatId(),
            role: "assistant",
            text: `Versão ${index + 1} restaurada.`,
            at: Date.now(),
          },
        ],
      })
    },
    [applySnapshot],
  )

  return {
    messages: chat.messages,
    versions: chat.versions,
    activeIndex: chat.activeIndex,
    overlay,
    send,
    undo,
    redo,
    restoreVersion,
  }
}
