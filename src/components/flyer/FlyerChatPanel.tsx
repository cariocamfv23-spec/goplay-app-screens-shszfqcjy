// FLYER CREATOR 2.0 — ETAPA A: painel do chat de criação.
//
// Conversa em PT-BR que muta a arte: mensagens anteriores ficam visíveis,
// cada comando cria uma versão recuperável, e o histórico é navegável
// (desfazer / refazer / tocar numa versão). Rotulagem HONESTA: "assistente
// de criação" — nada de "IA generativa" (o interpretador é regras PT-BR).
//
// ETAPA C: o aviso de sistema (ex.: "recurso de IA desativado") vive no
// ESTADO LOCAL DESTE PAINEL — o hook do chat (use-flyer-chat.ts) é protegido
// e não expõe injeção de mensagens; assim o aviso aparece no fluxo de
// conversa sem tocar no hook e sem simular geração de IA.

import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import {
  FLYER_AI_GATEWAY_ENABLED,
  generateFlyerBackground,
  registerFlyerAiLocalInterpret,
} from "@/lib/flyer-ai-gateway-client"
import { Check, History, Redo2, Send, Sparkles, Undo2 } from "lucide-react"
import type {
  FlyerChatMessage,
  FlyerChatVersion,
} from "@/lib/flyer-chat-history"

/** Aviso local do sistema: mensagem do assistente que NÃO muta a arte e não
 * entra no histórico persistido (interface nomeada — convenção formatter). */
interface SystemNoticeState {
  text: string
  at: number
}

interface FlyerChatPanelProps {
  /** Rótulo acessível do painel (distinto por etapa da tela). */
  ariaLabel: string
  messages: FlyerChatMessage[]
  versions: FlyerChatVersion[]
  activeIndex: number
  value: string
  onChange: (v: string) => void
  onSend: () => void
  onUndo: () => void
  onRedo: () => void
  onRestore: (index: number) => void
  disabled?: boolean
  /** ETAPA C: canal opcional para a tela saber de avisos do sistema. O
   * conteúdo exibido no chat vive no estado LOCAL do painel. */
  onSystemNotice?: (message: string) => void
}

export function FlyerChatPanel({
  ariaLabel,
  messages,
  versions,
  activeIndex,
  value,
  onChange,
  onSend,
  onUndo,
  onRedo,
  onRestore,
  disabled,
  onSystemNotice,
}: FlyerChatPanelProps) {
  const endRef = useRef<HTMLDivElement>(null)
  const [systemNotice, setSystemNotice] = useState<SystemNoticeState | null>(
    null,
  )

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" })
  }, [messages.length])

  const canUndo = activeIndex > 0
  const canRedo = activeIndex >= 0 && activeIndex < versions.length - 1

  /** Registra um aviso do sistema no estado local do painel (e loga, para
   * diagnóstico) — sem mutar a arte, sem fingir geração. */
  const handleSystemNotice = useCallback((message: string) => {
    console.warn("[FlyerChatPanel] aviso do sistema:", message)
    setSystemNotice({ text: message, at: Date.now() })
  }, [])

  // ETAPA C: o formulário chama emitSystemNotice(...) — o painel guarda o
  // aviso no estado local e, se a tela passou um callback, repassa adiante.
  const emitSystemNotice = useCallback(
    (message: string) => {
      handleSystemNotice(message)
      onSystemNotice?.(message)
    },
    [handleSystemNotice, onSystemNotice],
  )

  /** Lista de mensagens exibida = conversa + aviso local do sistema (se houver
   * e ainda não foi substituído por outra mensagem do assistente). */
  const visibleMessages: FlyerChatMessage[] = systemNotice
    ? [
        ...messages,
        {
          id: `system-notice-${systemNotice.at}`,
          role: "assistant",
          text: systemNotice.text,
          at: systemNotice.at,
        },
      ]
    : messages

  return (
    <section
      aria-label={ariaLabel}
      className="flex flex-col rounded-xl border bg-card overflow-hidden"
    >
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/40">
        <Sparkles className="h-4 w-4 text-primary shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-tight">
            Assistente de criação
          </p>
          <p className="text-[10px] text-muted-foreground leading-tight">
            Peça ajustes em português — a arte atualiza na hora
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onUndo}
            disabled={!canUndo || disabled}
            aria-label="Desfazer último comando"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onRedo}
            disabled={!canRedo || disabled}
            aria-label="Refazer comando desfeito"
          >
            <Redo2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ScrollArea className="h-56">
        <div className="px-3 py-2 space-y-2">
          {visibleMessages.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Experimente: “Aumente o nome dos times”, “Coloque os dois escudos
              em destaque”, “Mude a data para domingo”.
            </p>
          ) : (
            visibleMessages.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex w-full",
                  m.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-xs whitespace-pre-wrap break-words",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted text-foreground rounded-bl-sm",
                  )}
                >
                  {m.text}
                </div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      {versions.length > 0 && (
        <div className="border-t px-3 py-2">
          <p className="text-[10px] font-medium text-muted-foreground flex items-center gap-1 mb-1.5">
            <History className="h-3 w-3" aria-hidden />
            Versões da arte ({versions.length})
          </p>
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="list">
            {versions.map((v, i) => (
              <button
                key={v.id}
                type="button"
                role="listitem"
                onClick={() => onRestore(i)}
                disabled={disabled}
                aria-label={`Recuperar versão ${i + 1}: ${v.label}`}
                aria-current={i === activeIndex ? "true" : undefined}
                className={cn(
                  "shrink-0 max-w-[140px] rounded-full border px-2.5 py-1 text-[10px] leading-tight transition-colors",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                  i === activeIndex
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border text-muted-foreground hover:bg-muted",
                )}
              >
                {i === activeIndex && (
                  <Check
                    className="inline h-3 w-3 mr-0.5 -mt-0.5"
                    aria-hidden
                  />
                )}
                {i + 1}. {v.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        className="flex items-center gap-2 border-t px-3 py-2"
        onSubmit={(e) => {
          e.preventDefault()
          // ETAPA B: caminho preparado, DESATIVADO — quando ligado, o comando
          // (já resolvido localmente pela Etapa A) é registrado no gateway
          // com a sessão do usuário. Falha é silenciosa: nunca afeta o chat.
          if (FLYER_AI_GATEWAY_ENABLED && value.trim().length > 0) {
            registerFlyerAiLocalInterpret(value)
          }
          // ETAPA C: comando "/fundo ..." pede fundo artístico por IA. Enquanto
          // a flag estiver desativada, a resposta é HONESTA (nenhuma geração
          // simulada, nenhum resultado fake): avisa que o recurso não está
          // ativo e segue o fluxo local da Etapa A intacto.
          const text = value.trim()
          if (
            !FLYER_AI_GATEWAY_ENABLED &&
            text.toLowerCase().startsWith("/fundo")
          ) {
            void generateFlyerBackground({
              prompt: text.replace(/^\/fundo\s*/i, ""),
            }).then((r) => {
              if (!r.ok && r.code === "AI_DISABLED") {
                emitSystemNotice(
                  "Geração de fundo por IA ainda não está ativa neste app. Por enquanto, escolha uma imagem da biblioteca, envie a sua ou use o assistente de criação para ajustar a arte.",
                )
              }
            })
          }
          onSend()
        }}
      >
        <label htmlFor="flyer-chat-input" className="sr-only">
          Descreva o ajuste que quer na arte
        </label>
        <Input
          id="flyer-chat-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ex.: Aumente o nome dos times"
          autoComplete="off"
          disabled={disabled}
          className="h-9 text-xs"
        />
        <Button
          type="submit"
          size="icon"
          className="h-9 w-9 shrink-0"
          disabled={disabled || value.trim().length === 0}
          aria-label="Enviar comando"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </section>
  )
}
