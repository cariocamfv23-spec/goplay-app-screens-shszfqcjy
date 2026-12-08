// Central de Oportunidades & Goplay Match — kit visual premium dourado.
// Componentes 100% presentacionais: nenhum comportamento, estado, handler ou rota vive aqui.
// Identidade: Roxo Serenity (primary) + Dourado Mágico (gold), gradientes profundos,
// moldura luminosa, varredura de luz ao toque, reflexo de vidro e sparkles ✨ em CSS puro.
// Otimizado para PWA mobile (Samsung A54 e navegadores modernos), sem loops infinitos
// e com suporte integral a reduced-motion.
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ */
/* Botão Mágico Principal de Oportunidade                             */
/* Moldura degradê roxo→dourado, miolo profundo, varredura de luz ao  */
/* toque/hover, sparkles em CSS puro e textos destacados.             */
/* ------------------------------------------------------------------ */
export interface OpportunityMagicButtonProps {
  onClick: () => void
  icon: ReactNode
  title: string
  subtitle: string
  sparkleTop?: string
  sparkleBottom?: string
  ariaLabel: string
  className?: string
  arrow?: boolean
  children?: ReactNode
} // formatter-proof

export function OpportunityMagicButton({
  onClick,
  icon,
  title,
  subtitle,
  sparkleTop = "✨",
  sparkleBottom = "⭐",
  ariaLabel,
  className,
  arrow = true,
  children,
}: OpportunityMagicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[2px] text-left",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/95 to-purple-500/70",
        "shadow-[0_8px_36px_rgba(245,158,11,0.28),0_6px_28px_rgba(124,58,237,0.45)]",
        "outline-none transition-transform duration-200 ease-out",
        "hover:shadow-[0_10px_44px_rgba(245,158,11,0.45),0_8px_36px_rgba(124,58,237,0.6)]",
        "active:scale-[0.97] active:shadow-[0_3px_14px_rgba(245,158,11,0.35)]",
        "focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      style={{
        animation: "goplay-magic-glow 2.4s ease-in-out 2",
        animationDelay: "0.3s",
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
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full group-active:translate-x-full motion-reduce:hidden"
        />
        {/* Reflexo de vidro superior */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-75"
        />
        {/* Sparkles ✨ em CSS puro (gêmeos espelhados no hover) */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute h-2 w-2 text-lg leading-none",
            "-top-1.5 right-8 rotate-12 opacity-0 transition-all duration-500",
            "group-hover:opacity-100 group-hover:-translate-y-1 group-hover:translate-x-1",
            "motion-reduce:hidden",
          )}
        >
          {sparkleTop}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute h-2 w-2 text-base leading-none",
            "bottom-0.5 left-1/3 -rotate-12 opacity-0 transition-all duration-500 delay-100",
            "group-hover:opacity-100 group-hover:translate-y-1",
            "motion-reduce:hidden",
          )}
        >
          {sparkleBottom}
        </span>
        {/* Chip do ícone */}
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-400/35 to-purple-500/25 text-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_18px_rgba(245,158,11,0.35)]"
        >
          {icon}
        </span>
        {/* Textos */}
        <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black leading-tight text-transparent sm:text-lg">
            {title}
          </span>
          <span className="text-xs font-medium leading-snug text-purple-100/75 sm:text-[13px] line-clamp-2">
            {subtitle}
          </span>
          {children}
        </span>
        {/* Setinha de ação */}
        {arrow && (
          <span
            aria-hidden="true"
            className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300/40 bg-white/10 text-amber-200 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
          >
            →
          </span>
        )}
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Botão Herói Dourado (ex.: CTAs de formulário, submissão)            */
/* ------------------------------------------------------------------ */
export interface OpportunityHeroButtonProps {
  onClick?: () => void
  type?: "button" | "submit" | "reset"
  disabled?: boolean
  children: ReactNode
  className?: string
  ariaLabel?: string
} // formatter-proof

export function OpportunityHeroButton({
  onClick,
  type = "button",
  disabled = false,
  children,
  className,
  ariaLabel,
}: OpportunityHeroButtonProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "group relative overflow-hidden rounded-2xl px-6 py-3.5 text-sm font-black text-white",
        "bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500",
        "border border-amber-400/50",
        "shadow-[0_8px_32px_rgba(245,158,11,0.32),0_4px_20px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.25)]",
        "transition-all duration-200 ease-out outline-none",
        "hover:border-amber-300 hover:shadow-[0_10px_40px_rgba(245,158,11,0.45),0_0_22px_rgba(245,158,11,0.35)]",
        "active:scale-[0.97] active:shadow-[0_2px_12px_rgba(245,158,11,0.3)]",
        "focus-visible:ring-2 focus-visible:ring-gold/80 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:opacity-50 disabled:pointer-events-none disabled:transform-none",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      {/* Brilho superior fixo (reflexo de vidro) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-80"
      />
      {/* Luz dourada varrendo no hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-200/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Botões de Decisão e Interesse (Matches: Enviar interesse, Aceitar, Recusar) */
/* ------------------------------------------------------------------ */
export interface OpportunityActionButtonProps {
  onClick: () => void
  disabled?: boolean
  children: ReactNode
  tone?: "gold" | "emerald" | "rose" | "purple"
  size?: "sm" | "md"
  className?: string
  ariaLabel?: string
} // formatter-proof

export function OpportunityActionButton({
  onClick,
  disabled = false,
  children,
  tone = "gold",
  size = "md",
  className,
  ariaLabel,
}: OpportunityActionButtonProps) {
  const tones = {
    gold: "border-amber-400/50 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white hover:border-amber-300 shadow-[0_4px_18px_rgba(245,158,11,0.35)]",
    emerald:
      "border-emerald-400/50 bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 text-white hover:border-emerald-300 shadow-[0_4px_18px_rgba(16,185,129,0.35)]",
    rose: "border-rose-400/40 bg-gradient-to-r from-rose-600/90 to-red-700/90 text-white hover:border-rose-300 shadow-[0_4px_16px_rgba(244,63,94,0.3)]",
    purple:
      "border-purple-400/50 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-700 text-white hover:border-purple-300 shadow-[0_4px_18px_rgba(124,58,237,0.35)]",
  }

  const sizes = {
    sm: "h-8 px-3 text-xs rounded-full",
    md: "h-10 px-4 text-xs sm:text-sm rounded-xl font-bold",
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "group relative inline-flex items-center justify-center gap-1.5 overflow-hidden font-bold transition-all duration-200 ease-out outline-none",
        "active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-1",
        "disabled:opacity-50 disabled:pointer-events-none disabled:transform-none",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        tones[tone],
        sizes[size],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-2 right-2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {children}
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Card com Moldura Dourada Mágica                                    */
/* ------------------------------------------------------------------ */
export interface OpportunityGoldCardProps {
  children: ReactNode
  className?: string
  innerClassName?: string
  onClick?: () => void
  highlight?: boolean
} // formatter-proof

export function OpportunityGoldCard({
  children,
  className,
  innerClassName,
  onClick,
  highlight = false,
}: OpportunityGoldCardProps) {
  const content = (
    <div
      className={cn(
        "group relative block overflow-hidden rounded-2xl p-[1.5px]",
        highlight
          ? "bg-gradient-to-r from-purple-500/80 via-amber-400/90 to-purple-500/80 shadow-[0_8px_32px_rgba(245,158,11,0.25)]"
          : "bg-gradient-to-br from-purple-500/30 via-amber-400/40 to-indigo-500/30 hover:via-amber-400/70",
        "transition-all duration-200 ease-out",
        onClick &&
          "cursor-pointer active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-gold",
        className,
      )}
      onClick={onClick}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#1a122e] via-[#161026] to-[#120d1e] p-4",
          innerClassName,
        )}
      >
        {/* Reflexo superior fino */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-amber-200/40 to-transparent"
        />
        {children}
      </div>
    </div>
  )

  return content
}

/* ------------------------------------------------------------------ */
/* Texto em degradê dourado/branco                                    */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Card Link com Moldura Dourada Mágica (para links e navegação)      */
/* ------------------------------------------------------------------ */
export interface GoldLinkCardProps {
  to: string
  icon: ReactNode
  title: string
  subtitle: string
  ariaLabel: string
  className?: string
  children?: ReactNode
} // formatter-proof

export function GoldLinkCard({
  to,
  icon,
  title,
  subtitle,
  ariaLabel,
  className,
  children,
}: GoldLinkCardProps) {
  // Navegação SPA obrigatória: <Link> do router (nunca <a href> cru, que
  // recarrega o documento inteiro e reapresenta o splash de boot do app).
  return (
    <Link
      to={to}
      aria-label={ariaLabel}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[2px] text-left no-underline",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/95 to-purple-500/70",
        "shadow-[0_8px_36px_rgba(245,158,11,0.28),0_6px_28px_rgba(124,58,237,0.45)]",
        "outline-none transition-transform duration-200 ease-out",
        "hover:shadow-[0_10px_44px_rgba(245,158,11,0.45),0_8px_36px_rgba(124,58,237,0.6)]",
        "active:scale-[0.97] active:shadow-[0_3px_14px_rgba(245,158,11,0.35)]",
        "focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
      style={{
        animation: "goplay-magic-glow 2.4s ease-in-out 2",
        animationDelay: "0.3s",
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
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full group-active:translate-x-full motion-reduce:hidden"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-75"
        />
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute h-2 w-2 text-lg leading-none",
            "-top-1.5 right-8 rotate-12 opacity-0 transition-all duration-500",
            "group-hover:opacity-100 group-hover:-translate-y-1 group-hover:translate-x-1",
            "motion-reduce:hidden",
          )}
        >
          ✨
        </span>
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-400/35 to-purple-500/25 text-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_18px_rgba(245,158,11,0.35)]"
        >
          {icon}
        </span>
        <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black leading-tight text-transparent sm:text-lg">
            {title}
          </span>
          <span className="text-xs font-medium leading-snug text-purple-100/75 sm:text-[13px] line-clamp-2">
            {subtitle}
          </span>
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

/* ------------------------------------------------------------------ */
/* Botão Suave Dourado (ex.: Voltar ao Goplay)                         */
/* ------------------------------------------------------------------ */
export interface GoldSoftButtonProps {
  onClick: () => void
  children: ReactNode
  ariaLabel?: string
  className?: string
  disabled?: boolean
} // formatter-proof

export function GoldSoftButton({
  onClick,
  children,
  ariaLabel,
  className,
  disabled = false,
}: GoldSoftButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-xs font-bold text-amber-200",
        "border border-amber-400/40 bg-gradient-to-r from-purple-900/60 via-amber-950/40 to-purple-900/60",
        "shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all duration-200 ease-out outline-none",
        "hover:border-amber-300 hover:text-white hover:shadow-[0_0_18px_rgba(245,158,11,0.3)]",
        "active:scale-95 focus-visible:ring-2 focus-visible:ring-gold/70",
        "disabled:opacity-50 disabled:pointer-events-none disabled:transform-none",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/20 to-transparent transition-transform duration-500 group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {children}
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Botão Pill Dourado Mágico (compatível com GoldPillButton)           */
/* ------------------------------------------------------------------ */
export interface GoldPillButtonProps {
  onClick: () => void
  children: ReactNode
  ariaLabel?: string
  className?: string
  disabled?: boolean
} // formatter-proof

export function GoldPillButton({
  onClick,
  children,
  ariaLabel,
  className,
  disabled = false,
}: GoldPillButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-xs sm:text-sm font-black text-white",
        "border border-amber-400/50 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700",
        "shadow-[0_4px_20px_rgba(245,158,11,0.35),0_2px_10px_rgba(124,58,237,0.3)] transition-all duration-200 ease-out outline-none",
        "hover:border-amber-300 hover:shadow-[0_6px_26px_rgba(245,158,11,0.5),0_0_16px_rgba(245,158,11,0.4)]",
        "active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-gold",
        "disabled:opacity-50 disabled:pointer-events-none disabled:transform-none",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-80"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-600 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {children}
      </span>
    </button>
  )
}

interface OpportunityGoldTextProps {
  children: ReactNode
  className?: string
} // formatter-proof

export function OpportunityGoldText({
  children,
  className,
}: OpportunityGoldTextProps) {
  return (
    <span
      className={cn(
        "bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text font-black text-transparent",
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Alias para compatibilidade com formulários de atleta. */
export const GoldGradientText = OpportunityGoldText

/**
 * Aliases para compatibilidade com OpportunitiesListPage.tsx
 */
export const MagicGoldButton = OpportunityMagicButton
export const GoldResultCard = OpportunityGoldCard
