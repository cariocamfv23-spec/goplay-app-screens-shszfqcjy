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
