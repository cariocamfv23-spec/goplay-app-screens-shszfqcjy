import { Link, useLocation } from "react-router-dom"
import { ShoppingBag, Gift } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Alternador Loja Oficial × Recompensas (Goplay Rewards).
 *
 * Garante que o catálogo de Recompensas em /marketplace (resgate por Goplay
 * Points) continue acessível a partir da Loja real em /store — e vice-versa —
 * sem remover telas, rotas ou o fluxo de resgate por MyPoints.
 */
export function StoreModeSwitcher() {
  const location = useLocation()
  const isRewards = location.pathname.startsWith("/marketplace")

  const tabs = [
    {
      label: "Loja",
      to: "/store",
      icon: ShoppingBag,
      active: !isRewards,
      activeClass:
        "bg-primary text-primary-foreground shadow-sm shadow-primary/25",
      inactiveClass:
        "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
    },
    {
      label: "Recompensas",
      to: "/marketplace",
      icon: Gift,
      active: isRewards,
      activeClass:
        "bg-amber-500 text-black shadow-sm shadow-amber-500/25 font-semibold",
      inactiveClass:
        "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
    },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 pt-3">
      <div
        role="tablist"
        aria-label="Alternar entre Loja Oficial e Recompensas"
        className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/70 backdrop-blur-md p-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <Link
              key={tab.to}
              to={tab.to}
              role="tab"
              aria-selected={tab.active}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary",
                tab.active ? tab.activeClass : tab.inactiveClass,
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
