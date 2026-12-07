// Painel Clube & Organizador — kit visual premium (Goplay Serenity).
// Componentes 100% presentacionais: nenhum comportamento, estado ou handler
// vive aqui — a página (ChampionshipsList.tsx) continua dona de toda a lógica.
// Identidade: Roxo Serenity (primary) + Dourado Soft (gold), gradientes
// profundos, borda luminosa sutil e microinterações leves (press/scale),
// sem animações infinitas (economia de bateria no PWA mobile).
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Plus, Loader2 } from "lucide-react"

/* Componentes importados por ChampionshipsList.tsx */

/* ------------------------------------------------------------------ */
/* Botão principal de ação — gradiente profundo roxo com brilho dourado */
/* ------------------------------------------------------------------ */
export function PanelHeroButton({
  onClick,
  children,
  className,
}: {
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl px-5 py-3 text-sm font-black text-white",
        "bg-gradient-to-r from-purple-800 via-purple-600 to-indigo-600",
        "border border-purple-400/40",
        "shadow-[0_6px_24px_rgba(124,58,237,0.4),inset_0_1px_0_rgba(255,255,255,0.18)]",
        "transition-all duration-200 ease-out outline-none",
        "hover:border-gold/60 hover:shadow-[0_8px_32px_rgba(124,58,237,0.55),0_0_18px_rgba(245,158,11,0.25)]",
        "active:scale-[0.96] active:shadow-[0_2px_10px_rgba(124,58,237,0.3)]",
        "focus-visible:ring-2 focus-visible:ring-gold/70",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      {/* Brilho superior fixo (reflexo de vidro, sem animação) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-4 right-4 h-[3px] rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-70"
      />
      {/* Luz dourada varrendo no hover (movimento único, não infinito) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-300/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </button>
  )
}

export function CreateEventHeroButton({ onClick }: { onClick: () => void }) {
  return (
    <PanelHeroButton onClick={onClick}>
      <span
        className="flex h-6 w-6 -ml-1 items-center justify-center rounded-lg bg-white/15 border border-white/25 text-base leading-none"
        aria-hidden="true"
      >
        🏆
      </span>
      <Plus className="h-4 w-4" aria-hidden="true" />
      <span>Criar Peneira ou Evento</span>
      <span
        aria-hidden="true"
        className="ml-0.5 hidden sm:inline text-amber-300 opacity-90"
      >
        ✨
      </span>
    </PanelHeroButton>
  )
}

/* ------------------------------------------------------------------ */
/* Botão mágico de OPORTUNIDADE — o destaque máximo da página.          */
/* Moldura dourada luminosa + degradê roxo profundo, glow pulsante      */
/* SUAVE (2 ciclos curtos ao carregar, sem loop infinito), varredura    */
/* de luz dourada no hover/toque e sparkles ✨ em CSS puro.             */
/* ------------------------------------------------------------------ */
export interface PanelMagicButtonProps {
  onClick: () => void
  icon: ReactNode
  title: string
  subtitle: string
  sparkleTop: string
  sparkleBottom: string
  ariaLabel: string
  className?: string
} // formatter-proof

export function PanelMagicButton({
  onClick,
  icon,
  title,
  subtitle,
  sparkleTop,
  sparkleBottom,
  ariaLabel,
  className,
}: PanelMagicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[2px] text-left",
        "bg-gradient-to-r from-purple-500/70 via-amber-400/90 to-purple-500/70",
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
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-400/30 to-purple-500/20 text-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_18px_rgba(245,158,11,0.35)]"
        >
          {icon}
        </span>
        {/* Textos */}
        <span className="relative z-10 flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="bg-gradient-to-r from-white via-amber-100 to-amber-200 bg-clip-text text-base font-black leading-tight text-transparent sm:text-lg">
            {title}
          </span>
          <span className="text-xs font-medium leading-snug text-purple-100/70 sm:text-[13px]">
            {subtitle}
          </span>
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

/* ------------------------------------------------------------------ */
/* KPI — card com número gigante em degradê roxo/dourado e ícone chip  */
/* ------------------------------------------------------------------ */
export type PanelKpiTone = "neutral" | "gold" | "emerald" | "rose"

const KPI_TONES: Record<PanelKpiTone, {
  card: string
  chip: string
  label: string
}> = {
  neutral: {
    card: "border-purple-400/25 bg-gradient-to-br from-[#1c1235] to-[#151027]",
    chip: "border-purple-400/30 bg-purple-500/15 text-purple-200",
    label: "text-purple-200/70",
  },
  gold: {
    card: "border-amber-400/30 bg-gradient-to-br from-[#2a1e0a] to-[#1a1308]",
    chip: "border-amber-400/40 bg-amber-500/15 text-amber-300",
    label: "text-amber-300/90",
  },
  emerald: {
    card: "border-emerald-400/25 bg-gradient-to-br from-[#0d241c] to-[#0a1712]",
    chip: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
    label: "text-emerald-300/90",
  },
  rose: {
    card: "border-rose-400/25 bg-gradient-to-br from-[#2b0f16] to-[#180a0e]",
    chip: "border-rose-400/30 bg-rose-500/15 text-rose-300",
    label: "text-rose-300/90",
  },
}

export function PanelKpiCard({
  label,
  value,
  emoji,
  tone,
}: {
  label: string
  value: number
  emoji: string
  tone: PanelKpiTone
}) {
  const t = KPI_TONES[tone]
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-3.5",
        "shadow-[0_4px_20px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.05)]",
        "transition-transform duration-200 ease-out active:scale-[0.97]",
        "motion-reduce:transition-none motion-reduce:active:scale-100",
        t.card,
      )}
    >
      {/* Número-fantasma de fundo — profundidade sem custo de render */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-1 -top-3 select-none font-black leading-none opacity-[0.08]",
          "text-[64px]",
          tone === "gold"
            ? "text-amber-300"
            : tone === "emerald"
              ? "text-emerald-300"
              : tone === "rose"
                ? "text-rose-300"
                : "text-purple-300",
        )}
      >
        {value}
      </span>
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span
            className={cn(
              "block truncate text-[10px] font-bold uppercase tracking-widest",
              t.label,
            )}
          >
            {label}
          </span>
          <span className="mt-0.5 block bg-gradient-to-b from-white via-white to-white/40 bg-clip-text text-3xl font-black leading-none text-transparent">
            {value}
          </span>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-base",
            t.chip,
          )}
        >
          {emoji}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Aba interna — pill flutuante com glow quando ativa                  */
/* ------------------------------------------------------------------ */
export function PanelTabPill({
  active,
  emoji,
  label,
  onClick,
  count,
  className,
}: {
  active: boolean
  emoji: string
  label: string
  onClick: () => void
  count?: number
  className?: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "relative inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5",
        "text-xs font-bold whitespace-nowrap outline-none transition-all duration-200 ease-out",
        "border focus-visible:ring-2 focus-visible:ring-gold/70",
        "motion-reduce:transition-none",
        active
          ? "border-gold/50 bg-gradient-to-r from-purple-700/90 via-purple-600/90 to-indigo-600/90 text-white shadow-[0_4px_18px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.15)] scale-[1.02]"
          : "border-border/50 bg-secondary/40 text-muted-foreground hover:border-purple-400/40 hover:text-foreground active:scale-[0.96]",
      )}
    >
      <span aria-hidden="true" className="text-sm leading-none">
        {emoji}
      </span>
      <span className="truncate">{label}</span>
      {typeof count === "number" && (
        <span
          className={cn(
            "ml-0.5 rounded-full px-1.5 py-px text-[10px] font-black leading-tight",
            active
              ? "bg-white/20 text-white"
              : "bg-secondary/80 text-muted-foreground",
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Busca — campo com lupa dourada e foco luminoso                      */
/* ------------------------------------------------------------------ */
export function PanelSearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm"
      >
        🔍
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          "h-11 w-full rounded-2xl border border-border/50 bg-secondary/40 pl-10 pr-4",
          "text-sm text-foreground placeholder:text-muted-foreground/70 outline-none",
          "transition-all duration-200",
          "focus:border-gold/50 focus:bg-secondary/60",
          "focus:shadow-[0_0_0_3px_rgba(245,158,11,0.15),0_0_16px_rgba(124,58,237,0.2)]",
          "motion-reduce:transition-none",
        )}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Vazio/estado inicial — cartão decorativo coerente com o painel      */
/* ------------------------------------------------------------------ */
export function PanelEmptyCard({
  emoji,
  title,
  description,
  action,
}: {
  emoji: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-dashed border-purple-400/30 bg-gradient-to-br from-[#17102b]/60 to-[#120d1f]/60 px-5 py-10 text-center">
      <div
        aria-hidden="true"
        className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/10 text-2xl shadow-[0_0_24px_rgba(124,58,237,0.25)]"
      >
        {emoji}
      </div>
      <p className="font-bold text-sm text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Spinner de carregamento — coerente com o painel                     */
/* ------------------------------------------------------------------ */
export function PanelLoading({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12">
      <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}
