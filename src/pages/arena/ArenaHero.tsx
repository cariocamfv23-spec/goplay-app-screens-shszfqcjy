// Arena Go 3.6 — Cabeçalho de impacto: identidade, posicionamento e acesso rápido
// a World e Amateur. Logo oficial do Goplay preservada (não redesenhada) — este
// bloco vive abaixo da logo, no conteúdo da página.
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { AmateurIcon, WorldIcon } from "@/components/arena/ArenaCategoryIcons"

export type ArenaTabArea = "World" | "Amateur" | "Unclassified"

export interface ArenaHeroProps {
  activeArea: ArenaTabArea
  onAreaChange: (area: ArenaTabArea) => void
  search: string
  onSearchChange: (v: string) => void
  lastRefreshedAt: Date
  loading: boolean
  onRefresh: () => void
  worldCount?: number
  amateurCount?: number
  unclassifiedCount?: number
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

function focusRingOf(isWorld: boolean): string {
  return isWorld
    ? "focus-visible:ring-amber-300/70 focus-visible:ring-offset-[#17102b]"
    : "focus-visible:ring-purple-500/60 focus-visible:ring-offset-white"
}

function NewspaperGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
      aria-hidden="true"
    >
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
      <path d="M18 14h-8" />
      <path d="M15 18h-5" />
      <path d="M10 6h8v4h-8V6Z" />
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
  unclassifiedCount,
}: ArenaHeroProps) {
  // Identidade visual por área: World = escuro sofisticado (roxo + dourado);
  // Amateur = claro, comunitário e vibrante (azul/verde/laranja controlados).
  const isWorld = activeArea === "World"
  return (
    <header
      aria-label="Arena Go"
      className={cn(
        "relative overflow-hidden rounded-3xl border px-4 pt-5 pb-5 transition-colors motion-safe:duration-500 sm:px-5",
        isWorld
          ? "border-purple-500/20 bg-gradient-to-br from-[#17102b] via-[#1d1338] to-[#241646] shadow-[0_18px_50px_-24px_rgba(88,28,135,0.55)]"
          : "border-emerald-900/10 bg-gradient-to-br from-white via-sky-50 to-emerald-50 shadow-[0_18px_50px_-24px_rgba(16,185,129,0.4)]",
      )}
    >
      {/* Iluminação sutil (glows decorativos, aria-hidden) */}
      {isWorld ? (
        <>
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
        </>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-sky-400/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-0 h-56 w-56 rounded-full bg-orange-300/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
          />
        </>
      )}

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1
                className={cn(
                  "text-3xl md:text-4xl font-black uppercase tracking-[0.18em] bg-clip-text text-transparent drop-shadow-sm",
                  isWorld
                    ? "bg-gradient-to-r from-white via-purple-200 to-amber-200"
                    : "bg-gradient-to-r from-emerald-800 via-sky-700 to-orange-600",
                )}
              >
                Arena Go
              </h1>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] uppercase font-bold tracking-wider",
                  isWorld
                    ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                    : "border-emerald-600/40 bg-emerald-500/10 text-emerald-700",
                )}
              >
                Oficial
              </Badge>
            </div>
            <p
              className={cn(
                "mt-1.5 text-sm md:text-base font-semibold",
                isWorld ? "text-purple-100/90" : "text-emerald-900/90",
              )}
            >
              O esporte acontece em todos os lugares.
            </p>
            <p
              className={cn(
                "mt-0.5 text-xs",
                isWorld ? "text-purple-200/50" : "text-emerald-900/50",
              )}
            >
              Notícias, competições e transmissões — World e Amateur na mesma
              arena.
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              className={cn(
                "hidden md:inline-flex items-center gap-1 text-[11px] font-mono",
                isWorld ? "text-purple-200/60" : "text-emerald-900/50",
              )}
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
              className={cn(
                "text-xs gap-1.5 h-8",
                isWorld
                  ? "text-purple-200/80 hover:text-white hover:bg-white/10"
                  : "text-emerald-900/70 hover:text-emerald-950 hover:bg-emerald-900/5",
              )}
            >
              <RefreshGlyph spinning={loading} />
              <span className="hidden sm:inline">Atualizar</span>
            </Button>
          </div>
        </div>

        {/* Acesso rápido World / Amateur — pills compactas de linha única
            (3.6.5: os cartões antigos tinham ~200px no A54 com caixa de ícone
            grande vazia; agora é uma linha de ~64px com ícone pequeno nas
            cores Goplay, contagem em badge e subtítulo só onde cabe). */}
        <div
          role="tablist"
          aria-label="Áreas editoriais da Arena Go"
          className="mt-4 grid grid-cols-3 gap-2"
        >
          {([
            {
              key: "World" as const,
              label: "World",
              Icon: WorldIcon,
              count: worldCount,
              active:
                "border-amber-400/70 bg-amber-400/15 shadow-[0_8px_24px_-12px_rgba(251,191,36,0.45)]",
              idle: isWorld
                ? "border-white/10 bg-white/[0.05] hover:bg-white/[0.09]"
                : "border-emerald-900/10 bg-white/70 hover:bg-white",
              iconWrap: isWorld
                ? "bg-amber-400/15 text-amber-300"
                : "bg-amber-400/10 text-amber-500",
              countStyle: isWorld
                ? "bg-amber-400/15 text-amber-300"
                : "bg-amber-500/15 text-amber-600",
              labelStyle: isWorld ? "text-white" : "text-purple-950",
            },
            {
              key: "Amateur" as const,
              label: "Amateur",
              Icon: AmateurIcon,
              count: amateurCount,
              active: isWorld
                ? "border-emerald-400/70 bg-emerald-400/15 shadow-[0_8px_24px_-12px_rgba(52,211,153,0.45)]"
                : "border-emerald-500/60 bg-emerald-50 shadow-[0_8px_24px_-12px_rgba(16,185,129,0.4)]",
              idle: isWorld
                ? "border-white/10 bg-white/[0.05] hover:bg-white/[0.09]"
                : "border-emerald-900/10 bg-white/70 hover:bg-white",
              iconWrap: isWorld
                ? "bg-emerald-400/15 text-emerald-300"
                : "bg-purple-500/10 text-purple-700",
              countStyle: isWorld
                ? "bg-emerald-400/15 text-emerald-300"
                : "bg-purple-500/10 text-purple-700",
              labelStyle: isWorld ? "text-white" : "text-purple-950",
            },
            {
              key: "Unclassified" as const,
              label: "A classificar",
              Icon: NewspaperGlyph,
              count: unclassifiedCount,
              active: isWorld
                ? "border-white/40 bg-white/10 shadow-[0_8px_24px_-12px_rgba(255,255,255,0.3)]"
                : "border-slate-400/60 bg-slate-100 shadow-[0_8px_24px_-12px_rgba(100,116,139,0.4)]",
              idle: isWorld
                ? "border-white/10 bg-white/[0.05] hover:bg-white/[0.09]"
                : "border-emerald-900/10 bg-white/70 hover:bg-white",
              iconWrap: isWorld
                ? "bg-white/10 text-zinc-300"
                : "bg-slate-500/10 text-slate-600",
              countStyle: isWorld
                ? "bg-white/10 text-zinc-300"
                : "bg-slate-500/10 text-slate-600",
              labelStyle: isWorld ? "text-white" : "text-purple-950",
            },
          ] as const).map(
            ({
              key,
              label,
              Icon,
              count,
              active,
              idle,
              iconWrap,
              countStyle,
              labelStyle,
            }) => {
              const isActive = activeArea === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${label} — ${
                    key === "World"
                      ? "competição, elite e cenário mundial"
                      : key === "Amateur"
                        ? "várzea, comunidade e quem faz acontecer"
                        : "artigos aguardando classificação editorial"
                  }`}
                  onClick={() => onAreaChange(key)}
                  className={cn(
                    "group flex h-11 items-center gap-2.5 rounded-full border pl-2 pr-3 text-left transition-all motion-safe:duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                    focusRingOf(isWorld),
                    isActive ? active : idle,
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full shrink-0 transition-transform motion-safe:group-hover:scale-105",
                      iconWrap,
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-[13px] font-extrabold uppercase tracking-[0.12em]",
                      labelStyle,
                    )}
                  >
                    {label}
                  </span>
                  {typeof count === "number" && (
                    <span
                      className={cn(
                        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                        countStyle,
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

        {/* Busca editorial compacta */}
        <div className="relative mt-3">
          <SearchGlyph />
          <Input
            aria-label="Buscar notícias"
            placeholder="Buscar notícias, modalidades, fontes…"
            className={cn(
              "h-10 rounded-full pl-9 focus-visible:ring-offset-0",
              isWorld
                ? "border-white/10 bg-white/[0.07] text-white placeholder:text-purple-200/40 focus-visible:ring-amber-300/50"
                : "border-emerald-900/15 bg-white text-emerald-950 placeholder:text-emerald-900/40 focus-visible:ring-emerald-500/50",
            )}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
    </header>
  )
}
