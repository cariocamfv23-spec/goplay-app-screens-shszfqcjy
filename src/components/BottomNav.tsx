import { Link, useLocation } from "react-router-dom"
import {
  GOPLAY_NAV_ITEMS,
  isNavItemActive,
  type NavItem,
} from "@/lib/navigation"
import { COPA_2026_ENABLED } from "@/lib/features"
import { cn } from "@/lib/utils"
import { Trophy } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"

export function BottomNav() {
  const location = useLocation()
  const pathname = location?.pathname || ""
  const { t } = useLanguage()

  return (
    <>
      {COPA_2026_ENABLED && pathname === "/album" && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Link
            to="/album/stats"
            className="flex items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-600 text-black px-6 py-3 rounded-full font-bold shadow-lg shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all whitespace-nowrap"
          >
            <Trophy className="w-5 h-5" />
            {t("nav.copaHub")}
          </Link>
        </div>
      )}
      <div className="w-full min-h-16 h-auto bg-background/95 backdrop-blur-md border-t border-border/40 flex items-center justify-around px-0.5 z-40 pb-safe pt-1.5 transition-all shadow-[0_-5px_20px_-10px_rgba(0,0,0,0.1)] overflow-x-auto no-scrollbar">
        {GOPLAY_NAV_ITEMS.map((item: NavItem) => {
          if (!item || !item.path) return null
          const isActive = isNavItemActive(pathname, item.path)
          const isHighlight = !!item.highlight
          const highlightColorClass =
            item.path === "/album" ? "text-green-600" : "text-purple-600"
          const IconComponent = item.icon

          return (
            <Link
              key={item.path}
              to={item.path}
              aria-label={
                item.translationKey ? t(item.translationKey) : item.label || ""
              }
              className={cn(
                "flex flex-col items-center justify-center flex-1 min-w-0 px-1 py-1 h-full transition-all duration-200 group active:scale-95 select-none",
                isActive
                  ? isHighlight
                    ? highlightColorClass
                    : "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {IconComponent ? (
                <IconComponent
                  className={cn(
                    "h-5 w-5 shrink-0 transition-all duration-300 group-active:scale-95",
                    isActive ? "scale-110" : "scale-100 opacity-70",
                    isHighlight && !isActive && `${highlightColorClass}/70`,
                  )}
                />
              ) : (
                <div className="h-5 w-5 shrink-0" />
              )}
              <span
                className={cn(
                  "text-[9px] leading-tight font-medium transition-all tracking-tight text-center max-w-full truncate px-0.5",
                  isActive ? "font-bold" : "",
                )}
              >
                {item.translationKey
                  ? t(item.translationKey)
                  : item.label || ""}
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
