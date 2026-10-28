import type { LucideIcon } from "lucide-react"
import {
  Home,
  LayoutList,
  Zap,
  Search,
  Orbit,
  Trophy,
  User,
  Utensils,
  Flame,
} from "lucide-react"
import { COPA_2026_ENABLED } from "@/lib/features"

export interface NavItem {
  icon: LucideIcon
  label: string
  translationKey: string
  path: string
  highlight?: boolean
  badge?: string
}

export interface ConfigurableNavItem extends NavItem {
  featureFlag?: boolean
}

/**
 * Lista COMPLETA de todas as abas potenciais de navegação do GoPlay.
 * Ordem canônica do produto:
 * 1. Home (/home) — área própria restaurada como ponto de partida
 * 2. Feed (/feed)
 * 3. MOVE (/move)
 * 4. Explorar (/explore)
 * 5. Nexus (/nexus)
 * 6. Painel Clube (/organizer)
 * 7. Perfil (/profile/me)
 * 8. Food (/food-sport)
 * 9. Arena Go (/arena)
 * 10. Copa 26 (/album) — mantido integralmente sob flag COPA_2026_ENABLED
 */
const ALL_GOPLAY_NAV_ITEMS: readonly ConfigurableNavItem[] = [
  {
    icon: Home,
    label: "Home",
    translationKey: "nav.home",
    path: "/home",
  },
  {
    icon: LayoutList,
    label: "Feed",
    translationKey: "nav.feed",
    path: "/feed",
  },
  {
    icon: Zap,
    label: "MOVE",
    translationKey: "nav.move",
    path: "/move",
  },
  {
    icon: Search,
    label: "Explorar",
    translationKey: "nav.explore",
    path: "/explore",
  },
  {
    icon: Orbit,
    label: "Nexus",
    translationKey: "nav.nexus",
    path: "/nexus",
  },
  {
    icon: Trophy,
    label: "Painel Clube",
    translationKey: "nav.clubPanel",
    path: "/organizer",
  },
  {
    icon: User,
    label: "Perfil",
    translationKey: "nav.profile",
    path: "/profile/me",
  },
  {
    icon: Utensils,
    label: "Food",
    translationKey: "nav.food",
    path: "/food-sport",
  },
  {
    icon: Flame,
    label: "Arena Go",
    translationKey: "nav.arenaGo",
    path: "/arena",
  },
  {
    icon: Trophy,
    label: "Copa 26",
    translationKey: "nav.copa26",
    path: "/album",
    highlight: true,
    featureFlag: COPA_2026_ENABLED,
  },
]

/**
 * Lista CANÔNICA de abas ativas do GoPlay.
 * Fonte única de verdade compartilhada entre Mobile (BottomNav) e Desktop (DesktopSidebar).
 * Filtra itens temporariamente desativados via feature flags (ex: Copa 2026).
 */
export const GOPLAY_NAV_ITEMS: readonly NavItem[] = ALL_GOPLAY_NAV_ITEMS.filter(
  (item) => item.featureFlag === undefined || item.featureFlag === true,
).map((item) => ({
  icon: item.icon,
  label: item.label,
  translationKey: item.translationKey,
  path: item.path,
  highlight: item.highlight,
  badge: item.badge,
}))

/**
 * Determina se a rota atual ativa o item de navegação.
 * Trata correspondência exata para a raiz ("/") e prefixo para sub-rotas.
 */
export function isNavItemActive(
  currentPath?: string,
  itemPath?: string,
): boolean {
  if (!currentPath || !itemPath) return false
  if (itemPath === "/") {
    return currentPath === "/"
  }
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`)
}
