import { FlaskConical } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * DemoBadge — selo único e reutilizável de "Demonstração" do GoPlay.
 *
 * Identidade visual premium: pílula em Dourado Soft (bg-gold) + texto
 * explicativo em Roxo Serenity (text-primary). Posicionar no cabeçalho/topo
 * da tela, SEM sobrepor controles: o componente é pointer-events-none e
 * ocupa fluxo próprio (nunca position absoluto sobre botões).
 *
 * Os textos de TODAS as telas ficam centralizados aqui (DEMO_MESSAGES).
 * Telas com variação de texto passam `messageKey`; caso raro de texto
 * avulso usa `message`.
 */

export const DEMO_MESSAGES = {
  default: "Conteúdo ilustrativo — os dados desta tela não são reais.",
  foodSport:
    "Conteúdo ilustrativo — os dados desta tela não são reais. Curtidas, comentários e publicações não são persistidos.",
  driver:
    "Conteúdo ilustrativo — corridas, ganhos, avaliações e mapas exibidos não são reais.",
  arena:
    "Conteúdo ilustrativo — artigos e transmissões fictícias; as lives exibidas NÃO são transmissões reais.",
  arenaMode:
    "Conteúdo ilustrativo — conversas, pontuações e progressos simulados; nada é persistido.",
  botDaVerdade:
    "Conteúdo ilustrativo — respostas simuladas, sem IA real; conversas e análises não são salvas.",
  nexus:
    "Conteúdo ilustrativo — ranking, chat e eventos demonstrativos; módulo ainda não conectado.",
  marketplaceProduct:
    "Produto ilustrativo — não disponível para compra ou resgate.",
} as const

export type DemoMessageKey = keyof typeof DEMO_MESSAGES

interface DemoBadgeProps {
  /** Chave do texto padronizado (ver DEMO_MESSAGES). Padrão: "default". */
  messageKey?: DemoMessageKey
  /** Texto customizado avulso (sobrepõe messageKey). Use com moderação. */
  message?: string
  /** Classes extras (margens/largura) — não usar para posicionar sobre controles. */
  className?: string
}

export function DemoBadge({
  messageKey = "default",
  message,
  className,
}: DemoBadgeProps) {
  const text = message ?? DEMO_MESSAGES[messageKey]

  return (
    <div
      role="note"
      aria-label={`Demonstração: ${text}`}
      className={cn(
        "flex w-full items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-2 py-1",
        "pointer-events-none select-none shadow-sm",
        className,
      )}
    >
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black shadow-sm">
        <FlaskConical className="h-3 w-3" />
        Demonstração
      </span>
      <span className="min-w-0 flex-1 truncate text-[10px] font-medium leading-tight text-primary sm:text-[11px]">
        {text}
      </span>
    </div>
  )
}
