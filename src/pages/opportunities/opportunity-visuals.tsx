// Central de Oportunidades — kit visual mágico dourado (mesmo padrão do
// botão "✨ Enviar Oportunidade" do Painel em src/pages/organizer/
// panel-visuals.tsx). 100% presentacional: nenhum handler, estado ou
// navegação vive aqui — as páginas continuam donas de toda a lógica.
// Identidade: Roxo Serenity + Dourado Soft. Moldura dourada em degradê
// roxo→dourado, glow pulsante SUAVE (2 ciclos no carregamento, sem loop
// infinito), varredura de luz ao toque, sparkles CSS e resposta tátil
// (encolhe ao toque). Tudo com caminho motion-reduce.
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

export interface MagicGoldButtonProps {
  onClick: () => void
  icon: ReactNode
  title: string
  subtitle?: string
  ariaLabel: string
  disabled?: boolean
  className?: string
} // formatter-proof

/* Botão mágico de destaque máximo: moldura dourada luminosa + degradê
 * roxo profundo, glow pulsante 2x ao carregar, varredura dourada no
 * hover/toque e sparkles ✨ em CSS puro. */
export function MagicGoldButton({
  onClick,
  icon,
  title,
  subtitle,
  ariaLabel,
  disabled,
  className,
}: MagicGoldButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[2px] text-left",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/90 to-purple-500/70",
        "shadow-[0_8px_36px_rgba(245,158,11,0.28),0_6px_28px_rgba(124,58,237,0.45)]",
        "outline-none transition-transform duration-200 ease-out",
        "hover:shadow-[0_10px_44px_rgba(245,158,11,0.45),0_8px_36px_rgba(124,58,237,0.6)]",
        "active:scale-[0.97] active:shadow-[0_3px_14px_rgba(245,158,11,0.35)]",
        "focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-60",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      style={{
        animation: disabled
          ? undefined
          : "goplay-magic-glow 2.4s ease-in-out 2",
        animationDelay: "0.4s",
      }}
    >
      {/* Miolo: degradê profundo roxo -> dourado */}
      <span
        className={cn(
          "relative flex items-center gap-3.5 overflow-hidden rounded-[14px] px-4 py-4 sm:px-5",
          "bg-gradient-to-br from-[#241646] via-[#2b1a54] to-[#3d2a12]",
        )}
      >
        {/* Varredura de luz dourada no hover/toque (movimento único) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full group-active:translate-x-full motion-reduce:hidden"
        />
        {/* Reflexo de vidro superior */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
        />
        {/* Sparkles ✨ em CSS puro (gêmeos espelhados no hover) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 right-8 h-2 w-2 rotate-12 text-lg leading-none opacity-0 transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:opacity-100 motion-reduce:hidden"
        >
          ✨
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0.5 left-1/3 h-2 w-2 -rotate-12 text-base leading-none opacity-0 transition-all delay-100 duration-500 group-hover:translate-y-1 group-hover:opacity-100 motion-reduce:hidden"
        >
          ✨
        </span>
        {/* Chip do ícone */}
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-400/30 to-purple-500/20 text-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_18px_rgba(245,158,11,0.35)]"
        >
          {icon}
        </span>
        {/* Textos */}
        <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black leading-tight text-transparent sm:text-lg">
            {title}
          </span>
          {subtitle && (
            <span className="text-xs font-medium leading-snug text-purple-100/70 sm:text-[13px]">
              {subtitle}
            </span>
          )}
        </span>
        {/* Setinha de ação */}
        <span
          aria-hidden="true"
          className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300/40 bg-white/10 text-amber-200 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
        >
          →
        </span>
      </span>
    </button>
  )
}

export interface GoldPillButtonProps {
  onClick?: () => void
  children: ReactNode
  ariaLabel?: string
  disabled?: boolean
  className?: string
  type?: "button" | "submit"
} // formatter-proof

/* Botão-pílula dourado flutuante para CTAs de formulário: degradê
 * dourado, glow suave e varredura de luz ao toque. */
export function GoldPillButton({
  onClick,
  children,
  ariaLabel,
  disabled,
  className,
  type = "button",
}: GoldPillButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[2px] text-center",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/90 to-purple-500/70",
        "shadow-[0_6px_28px_rgba(245,158,11,0.3),0_4px_20px_rgba(124,58,237,0.4)]",
        "outline-none transition-transform duration-200 ease-out",
        "hover:shadow-[0_8px_36px_rgba(245,158,11,0.45),0_6px_28px_rgba(124,58,237,0.55)]",
        "active:scale-[0.97] active:shadow-[0_2px_12px_rgba(245,158,11,0.35)]",
        "focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-60",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      style={{
        animation: disabled
          ? undefined
          : "goplay-magic-glow 2.4s ease-in-out 2",
        animationDelay: "0.4s",
      }}
    >
      <span className="relative flex items-center justify-center gap-2 overflow-hidden rounded-[14px] bg-gradient-to-br from-[#241646] via-[#2b1a54] to-[#3d2a12] px-4 py-3.5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full group-active:translate-x-full motion-reduce:hidden"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
        />
        <span className="relative z-10 inline-flex items-center gap-2 bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black text-transparent">
          {children}
        </span>
      </span>
    </button>
  )
}

export interface GoldLinkCardProps {
  to: string
  icon: ReactNode
  title: string
  subtitle?: string
  ariaLabel: string
  className?: string
  children?: ReactNode
} // formatter-proof

/* Card-caminho do hub: mesma moldura dourada mágica, mas como Link de
 * navegação (o destino continua sendo definido pela página chamadora).
 * `children` opcional é conteúdo extra (ex.: contador real do banco). */
export function GoldLinkCard({
  to,
  icon,
  title,
  subtitle,
  ariaLabel,
  className,
  children,
}: GoldLinkCardProps) {
  return (
    <Link
      to={to}
      aria-label={ariaLabel}
      className={cn(
        "group relative block overflow-hidden rounded-2xl p-[2px] no-underline",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/90 to-purple-500/70",
        "shadow-[0_8px_36px_rgba(245,158,11,0.28),0_6px_28px_rgba(124,58,237,0.45)]",
        "outline-none transition-transform duration-200 ease-out",
        "hover:shadow-[0_10px_44px_rgba(245,158,11,0.45),0_8px_36px_rgba(124,58,237,0.6)]",
        "active:scale-[0.97]",
        "focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      style={{
        animation: "goplay-magic-glow 2.4s ease-in-out 2",
        animationDelay: "0.4s",
      }}
    >
      <span
        className={cn(
          "relative flex items-center gap-3.5 overflow-hidden rounded-[14px] px-4 py-4 sm:px-5",
          "bg-gradient-to-br from-[#241646] via-[#2b1a54] to-[#3d2a12]",
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full group-active:translate-x-full motion-reduce:hidden"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 right-8 h-2 w-2 rotate-12 text-lg leading-none opacity-0 transition-all duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:opacity-100 motion-reduce:hidden"
        >
          ✨
        </span>
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-400/30 to-purple-500/20 text-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_18px_rgba(245,158,11,0.35)]"
        >
          {icon}
        </span>
        <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black leading-tight text-transparent sm:text-lg">
            {title}
          </span>
          {subtitle && (
            <span className="text-xs font-medium leading-snug text-purple-100/70 sm:text-[13px]">
              {subtitle}
            </span>
          )}
          {children}
        </span>
        <span
          aria-hidden="true"
          className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300/40 bg-white/10 text-amber-200 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
        >
          →
        </span>
      </span>
    </Link>
  )
}

export interface GoldResultCardProps {
  children: ReactNode
  className?: string
} // formatter-proof

/* Card de resultado da lista: mesma moldura dourada do hub, porém
 * estático (não é link — o clique de navegação continua no título,
 * onde sempre esteve). Glow de hover apenas, sem animação de entrada. */
export function GoldResultCard({ children, className }: GoldResultCardProps) {
  return (
    <div
      className={cn(
        "group overflow-hidden rounded-2xl p-[2px]",
        "bg-gradient-to-r from-purple-500/60 via-amber-400/80 to-purple-500/60",
        "shadow-[0_6px_28px_rgba(245,158,11,0.22),0_4px_20px_rgba(124,58,237,0.35)]",
        "transition-shadow duration-200",
        "hover:shadow-[0_10px_40px_rgba(245,158,11,0.4),0_8px_30px_rgba(124,58,237,0.5)]",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[14px] bg-gradient-to-br from-[#241646] via-[#2b1a54] to-[#3d2a12] text-purple-50">
        {children}
      </div>
    </div>
  )
}

export interface GoldSoftButtonProps {
  onClick?: () => void
  children: ReactNode
  ariaLabel?: string
  disabled?: boolean
  className?: string
} // formatter-proof

/* Variante premium DISCRETA (Recusar,Voltar,limpar): borda dourada fina,
 * sem glow pulsante nem varredura — elegância sem competir com o CTA. */
export function GoldSoftButton({
  onClick,
  children,
  ariaLabel,
  disabled,
  className,
}: GoldSoftButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/40",
        "bg-amber-400/10 px-4 py-2 text-sm font-bold text-amber-100",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
        "outline-none transition-all duration-200",
        "hover:border-amber-300/70 hover:bg-amber-400/20 hover:text-white",
        "active:scale-[0.96]",
        "focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-60",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      {children}
    </button>
  )
}

export interface GoldGradientTextProps {
  as?: "h1" | "h2" | "span" | "p"
  children: ReactNode
  className?: string
} // formatter-proof

/* Título com degradê branco → dourado (bg-clip-text), para títulos
 * de página da Central. Estático: sem animação, só cor. */
export function GoldGradientText({
  as,
  children,
  className,
}: GoldGradientTextProps) {
  const Tag = as ?? "span"
  return (
    <Tag
      className={cn(
        "bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent",
        className,
      )}
    >
      {children}
    </Tag>
  )
}
