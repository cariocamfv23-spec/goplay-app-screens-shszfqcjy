// FLYER CREATOR 2.0 — ETAPA A: histórico de versões do chat.
//
// Cada comando entendido do conversacional cria uma NOVA versão da arte —
// nada é apagado. A versão é um snapshot completo do estado que gera o
// FlyerArtSpec (flyerData + designData + escudo-como-fundo + campos
// exclusivos do chat), o que permite desfazer e recuperar qualquer versão.
//
// Persistência é LOCAL (localStorage, chave fixa), sem tabelas novas, sem
// backend. Se o storage estourar a cota (data URLs de escudo/fundo são
// grandes), tentamos uma versão sem as imagens grandes; se ainda assim
// falhar, a sessão segue só em memória — nada quebra.

import type { FlyerData, FlyerDesignData, FlyerInfoKey } from "./flyer-types"

/** Campos exclusivos da conversa que não têm controle manual na tela. */
export interface FlyerChatOverlay {
  titleScale?: number
  badgeScale?: number
  emphasizedInfo?: FlyerInfoKey[]
}

/** Estado completo que gera a arte num dado momento. */
export interface FlyerVersionSnapshot {
  flyerData: FlyerData
  designData: FlyerDesignData
  badgeAsBackground: boolean
  overlay: FlyerChatOverlay
}

export interface FlyerChatMessage {
  id: string
  role: "user" | "assistant"
  text: string
  at: number
}

export interface FlyerChatVersion {
  id: string
  label: string
  at: number
  snapshot: FlyerVersionSnapshot
}

export interface FlyerChatPersisted {
  messages: FlyerChatMessage[]
  versions: FlyerChatVersion[]
  activeIndex: number
}

const STORAGE_KEY = "goplay-flyer-chat-v1"

function normalizeDesignData(raw: FlyerDesignData): FlyerDesignData {
  return {
    styleId: raw.styleId,
    textColorOverride: raw.textColorOverride ?? null,
    accentColorOverride: raw.accentColorOverride ?? null,
    accentSoftColorOverride: raw.accentSoftColorOverride ?? null,
    bgColorOverride: raw.bgColorOverride ?? null,
    imageSource: raw.imageSource === "upload" ? "upload" : "stock",
    customImage: raw.customImage ?? null,
    stockImage: raw.stockImage ?? null,
    stockLabel: raw.stockLabel ?? null,
    badgeImage: raw.badgeImage ?? null,
  }
}

function normalizePersisted(
  parsed: FlyerChatPersisted,
): FlyerChatPersisted | null {
  if (
    !parsed ||
    !Array.isArray(parsed.messages) ||
    !Array.isArray(parsed.versions)
  ) {
    return null
  }
  return {
    messages: parsed.messages.filter(
      (m) =>
        m &&
        typeof m.text === "string" &&
        (m.role === "user" || m.role === "assistant"),
    ),
    versions: parsed.versions
      .filter(
        (v) => v && v.snapshot && v.snapshot.flyerData && v.snapshot.designData,
      )
      .map((v) => ({
        ...v,
        snapshot: {
          flyerData: v.snapshot.flyerData,
          designData: normalizeDesignData(v.snapshot.designData),
          badgeAsBackground: Boolean(v.snapshot.badgeAsBackground),
          overlay: v.snapshot.overlay ?? {},
        },
      })),
    activeIndex:
      typeof parsed.activeIndex === "number" ? parsed.activeIndex : -1,
  }
}

/** Carrega o histórico persistido (localStorage) — null se não houver. */
export function loadFlyerChat(): FlyerChatPersisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normalizePersisted(JSON.parse(raw) as FlyerChatPersisted)
  } catch {
    return null
  }
}

/** Salva o histórico localmente. Sem cota, tenta sem as imagens grandes;
 * sem cota nem assim, segue só em memória (a sessão não é afetada). */
export function saveFlyerChat(data: FlyerChatPersisted): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return
  } catch {
    // cota estourada (data URLs de escudo/fundo) — tenta sem as imagens
  }
  try {
    const slim: FlyerChatPersisted = {
      ...data,
      versions: data.versions.map((v) => ({
        ...v,
        snapshot: {
          ...v.snapshot,
          designData: {
            ...v.snapshot.designData,
            badgeImage: null,
            customImage: null,
          },
        },
      })),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slim))
  } catch {
    // persistência local indisponível — a sessão continua em memória
  }
}

export function newChatId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
