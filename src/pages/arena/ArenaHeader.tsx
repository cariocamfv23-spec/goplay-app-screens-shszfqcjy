// Arena Go 3.5-C: cabeçalho editorial da Arena Go com as abas World e Amateur.
// Ícones próprios (ArenaIcons) — emoji é proibido como ícone.
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ArenaSport } from "@/types/arena"
import { AmateurIcon, WorldIcon } from "@/components/arena/ArenaIcons"

export type ArenaTabArea = "World" | "Amateur"

const TABS: Array<{
  key: ArenaTabArea
  label: string
  subtitle: string
  activeClass: string
  idleClass: string
  Icon: typeof WorldIcon
}> = [
  {
    key: "World",
    label: "World",
    subtitle: "Esporte profissional e mundial",
    activeClass: "bg-purple-600 text-white shadow-md border-transparent",
    idleClass:
      "bg-secondary/60 text-muted-foreground hover:bg-secondary border-border/50",
    Icon: WorldIcon,
  },
  {
    key: "Amateur",
    label: "Amateur",
    subtitle: "Várzea, amador e comunidade",
    activeClass: "bg-amber-500 text-white shadow-md border-transparent",
    idleClass:
      "bg-secondary/60 text-muted-foreground hover:bg-secondary border-border/50",
    Icon: AmateurIcon,
  },
]

interface ArenaHeaderProps {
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
}

export function ArenaHeader({
  activeArea,
  onAreaChange,
  search,
  onSearchChange,
  sports,
  activeSport,
  onSportChange,
  lastRefreshedAt,
  loading,
  onRefresh,
}: ArenaHeaderProps) {
  return (
    <div className="px-5 pt-6 pb-2 sticky top-16 z-30 bg-background/90 backdrop-blur-md border-b border-border/40">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-600/10 text-purple-600">
            <WorldIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-indigo-600">
                Arena Go
              </h1>
              <Badge
                variant="outline"
                className="border-purple-500/30 text-purple-400 text-[10px] uppercase font-bold"
              >
                Oficial
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              Portal esportivo editorial e transmissões oficiais
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="hidden md:inline-flex items-center gap-1 text-[11px] text-muted-foreground font-mono"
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
            className="text-xs gap-1.5 h-8 text-muted-foreground hover:text-foreground"
          >
            <RefreshGlyph spinning={loading} />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
        </div>
      </div>

      {/* Abas World / Amateur — visualmente distintas por área editorial */}
      <div
        role="tablist"
        aria-label="Áreas editoriais da Arena Go"
        className="grid grid-cols-2 gap-3 mb-4"
      >
        {TABS.map(({ key, label, subtitle, activeClass, idleClass, Icon }) => {
          const isActive = activeArea === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onAreaChange(key)}
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-2",
                isActive ? activeClass : idleClass,
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="min-w-0">
                <span className="block text-sm font-extrabold uppercase tracking-wider">
                  {label}
                </span>
                <span
                  className={cn(
                    "block text-[11px] leading-tight",
                    isActive ? "text-white/85" : "text-muted-foreground",
                  )}
                >
                  {subtitle}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="relative mb-4">
        <SearchGlyph />
        <Input
          aria-label="Buscar notícias"
          placeholder="Buscar notícias, modalidades, fontes, regiões..."
          className="pl-9 bg-secondary/50 border-none rounded-xl h-11 focus-visible:ring-purple-600/50"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  )
}

function RefreshGlyph({ spinning }: { spinning: boolean }) {
  return (
    <svg
      className={cn("w-3.5 h-3.5", spinning && "animate-spin")}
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
