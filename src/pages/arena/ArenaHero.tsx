// Arena Go 3.6 — Cabeçalho de impacto: identidade, posicionamento e acesso rápido
// a World e Amateur. Logo oficial do Goplay preservada (não redesenhada) — este
// bloco vive abaixo da logo, no conteúdo da página.
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ArenaSport } from "@/types/arena"
import { AmateurIcon, WorldIcon } from "@/components/arena/ArenaCategoryIcons"

export type ArenaTabArea = "World" | "Amateur"

export interface ArenaHeroProps {
  activeArea: ArenaTabArea
  onAreaChange: (area: ArenaTabArea) => void
  search: string
  onSearchChange: (v: string) => void
  sports: ArenaSport[]
  activeSport: string
  onSportChange: (slug: string) => void
  lastRefreshedAt: Date
  loading: boolean
  onRefresh: () => void
  worldCount?: number
  amateurCount?: number
}

function RefreshGlyph({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={cn("w-3.5 h-3.5", spinning && "motion-safe:animate-spin")}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

function SearchGlyph() {
  return (
    <svg
      className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

export function ArenaHero({
  activeArea,
  onAreaChange,
  search,
  onSearchChange,
  lastRefreshedAt,
  loading,
  onRefresh,
  worldCount,
  amateurCount,
}: ArenaHeroProps) {
  return (
    <header
      aria-label="Arena Go"
      className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-[#17102b] via-[#1d1338] to-[#241646] px-5 pt-7 pb-6 shadow-[0_18px_50px_-24px_rgba(88,28,135,0.55)]"
    >
      {/* Iluminação sutil (glows decorativos, aria-hidden) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-purple-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-0 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/50 to-transparent"
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-3xl md:text-4xl font-black uppercase tracking-[0.18em] bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-amber-200 drop-shadow-sm">
                Arena Go
              </h1>
              <Badge
                variant="outline"
                className="border-amber-400/40 bg-amber-400/10 text-amber-300 text-[10px] uppercase font-bold tracking-wider"
              >
                Oficial
              </Badge>
            </div>
            <p className="mt-1.5 text-sm md:text-base font-semibold text-purple-100/90">
              O esporte acontece em todos os lugares.
            </p>
            <p className="mt-0.5 text-xs text-purple-200/50">
              Notícias, competições e transmissões — World e Amateur na mesma
              arena.
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              className="hidden md:inline-flex items-center gap-1 text-[11px] text-purple-200/60 font-mono"
              title="Última verificação da redação"
            >
              {lastRefreshedAt.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              className="text-xs gap-1.5 h-8 text-purple-200/80 hover:text-white hover:bg-white/10"
            >
              <RefreshGlyph spinning={loading} />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>

        {/* Acesso rápido World / Amateur — cards de identidade distinta */}
        <div
          role="tablist"
          aria-label="Áreas editoriais da Arena Go"
          className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {([
            {
              key: "World" as const,
              label: "World",
              subtitle: "Competição, elite e cenário mundial",
              Icon: WorldIcon,
              count: worldCount,
              active:
                "border-amber-400/60 bg-gradient-to-br from-amber-400/20 via-purple-500/10 to-transparent shadow-[0_10px_30px_-12px_rgba(251,191,36,0.35)]",
              idle: "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]",
              iconWrap: "bg-amber-400/15 text-amber-300 border-amber-300/30",
              countStyle: "text-amber-300/90",
            },
            {
              key: "Amateur" as const,
              label: "Amateur",
              subtitle: "Várzea, comunidade e quem faz acontece",
              Icon: AmateurIcon,
              count: amateurCount,
              active:
                "border-emerald-400/60 bg-gradient-to-br from-emerald-400/20 via-purple-500/10 to-transparent shadow-[0_10px_30px_-12px_rgba(52,211,153,0.35)]",
              idle: "border-white/10 bg-white/[0.04] hover:bg-white/[0.09]",
              iconWrap:
                "bg-emerald-400/15 text-emerald-300 border-emerald-300/30",
              countStyle: "text-emerald-300/90",
            },
          ] as const).map(
            ({
              key,
              label,
              subtitle,
              Icon,
              count,
              active,
              idle,
              iconWrap,
              countStyle,
            }) => {
              const isActive = activeArea === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onAreaChange(key)}
                  className={cn(
                    "group flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all motion-safe:duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#17102b]",
                    isActive ? active : idle,
                  )}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 transition-transform motion-safe:group-hover:scale-105",
                      iconWrap,
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold uppercase tracking-[0.14em] text-white">
                      {label}
                    </span>
                    <span className="block text-[11px] leading-tight text-purple-100/60">
                      {subtitle}
                    </span>
                  </span>
                  {typeof count === "number" && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                        countStyle,
                        isActive ? "bg-white/10" : "bg-white/5",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            },
          )}
        </div>

        {/* Busca editorial */}
        <div className="relative mt-5">
          <SearchGlyph />
          <Input
            aria-label="Buscar notícias"
            placeholder="Buscar notícias, modalidades, fontes, regiões…"
            className="h-11 rounded-xl border-white/10 bg-white/[0.07] pl-9 text-white placeholder:text-purple-200/40 focus-visible:ring-amber-300/50 focus-visible:ring-offset-0"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
    </header>
  )
}
