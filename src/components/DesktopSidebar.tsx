import { Link, useLocation } from "react-router-dom"
import {
  GOPLAY_NAV_ITEMS,
  isNavItemActive,
  type NavItem,
} from "@/lib/navigation"
import { COPA_2026_ENABLED } from "@/lib/features"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/context/LanguageContext"

interface DesktopSidebarProps {
  className?: string
}

export function DesktopSidebar({ className }: DesktopSidebarProps) {
  const location = useLocation()
  const pathname = location?.pathname || ""
  const { t } = useLanguage()

  return (
    <aside
      aria-label="Navegação Principal"
      className={cn(
        "hidden md:flex flex-col w-64 shrink-0 bg-background/95 backdrop-blur-xl border-r border-border/40 select-none z-30",
        className,
      )}
    >
      {/* Header com indicador de menu */}
      <div className="px-5 py-4 border-b border-border/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {t("nav.navigation")}
          </span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
          {t("nav.tabsCount", { count: GOPLAY_NAV_ITEMS.length })}
        </span>
      </div>

      {/* Lista de abas verticais */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 no-scrollbar">
        {GOPLAY_NAV_ITEMS.map((item: NavItem) => {
          if (!item || !item.path) return null
          const isActive = isNavItemActive(pathname, item.path)
          const isHighlight = !!item.highlight
          const IconComponent = item.icon

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "group relative flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary",
                isActive
                  ? "bg-primary/10 text-primary font-bold shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                // Estilo especial para destaque (Copa 26 quando ativa)
                isHighlight &&
                  isActive &&
                  "bg-gradient-to-r from-amber-500/15 via-gold/15 to-transparent text-amber-500 dark:text-gold border border-gold/30 shadow-[0_0_15px_-3px_hsl(var(--gold)/0.25)]",
                isHighlight &&
                  !isActive &&
                  "hover:bg-amber-500/10 hover:text-amber-500 dark:hover:text-gold",
              )}
            >
              {/* Barra indicadora vertical no item ativo (estilo Discord/Linear/Notion) */}
              {isActive && (
                <span
                  className={cn(
                    "absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-all duration-300",
                    isHighlight
                      ? "bg-gradient-to-b from-amber-400 to-amber-600 shadow-sm"
                      : "bg-primary shadow-sm",
                  )}
                />
              )}

              {/* Ícone com wrapper estilizado */}
              <div
                className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 shrink-0 bg-secondary/60 text-muted-foreground",
                  isActive &&
                    (isHighlight
                      ? "bg-amber-500/20 text-amber-500 shadow-inner"
                      : "bg-primary text-primary-foreground shadow-sm shadow-primary/25"),
                  !isActive &&
                    isHighlight &&
                    "bg-amber-500/10 text-amber-500/80 group-hover:bg-amber-500/20 group-hover:text-amber-500",
                  !isActive &&
                    !isHighlight &&
                    "group-hover:bg-secondary group-hover:text-foreground group-hover:scale-105",
                )}
              >
                {IconComponent ? (
                  <IconComponent className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-current" />
                )}
              </div>

              {/* Rótulo da aba */}
              <span className="flex-1 min-w-0 truncate tracking-tight text-sm">
                {item.translationKey
                  ? t(item.translationKey)
                  : item.label || ""}
              </span>

              {/* Badge ou indicador de destaque para Copa 26 */}
              {isHighlight && (
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[hsl(var(--gold))] to-amber-600 text-black shadow-sm shrink-0">
                  2026
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer do Sidebar com atalho da Copa 26 / Destaque GoPlay — visível apenas quando Copa ativa */}
      {COPA_2026_ENABLED && (
        <div className="p-3 border-t border-border/30 bg-muted/20">
          <Link
            to="/album/stats"
            className={cn(
              "flex items-center gap-2.5 p-2.5 rounded-xl border transition-all duration-200 group",
              pathname.startsWith("/album/stats")
                ? "bg-amber-500/15 border-amber-500/40 text-foreground"
                : "bg-background/80 hover:bg-background border-border/50 hover:border-amber-500/30 text-muted-foreground hover:text-foreground",
            )}
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <span className="text-xs font-black">26</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-foreground truncate">
                {t("nav.copaHub")}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {t("nav.copaTablesStats")}
              </p>
            </div>
          </Link>
        </div>
      )}
    </aside>
  )
}
