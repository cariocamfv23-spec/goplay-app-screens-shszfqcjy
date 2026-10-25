import type { LucideIcon } from "lucide-react"
import {
  LayoutList,
  Zap,
  Search,
  Orbit,
  Trophy,
  User,
  Utensils,
  Flame,
} from "lucide-react"

export interface NavItem {
  icon: LucideIcon
  label: string
  path: string
  highlight?: boolean
  badge?: string
}

/**
 * Lista CANÔNICA das 9 abas de navegação do GoPlay.
 * Fonte única de verdade compartilhada entre Mobile (BottomNav) e Desktop (DesktopSidebar).
 * Ordem e rotas fiéis ao BottomNav existente:
 * 1. Feed (/feed)
 * 2. MOVE (/move)
 * 3. Explorar (/explore)
 * 4. Nexus (/nexus)
 * 5. Painel Clube (/organizer)
 * 6. Perfil (/profile/me)
 * 7. Food (/food-sport)
 * 8. Arena Go (/arena)
 * 9. Copa 26 (/album)
 */
export const GOPLAY_NAV_ITEMS: readonly NavItem[] = [
  {
    icon: LayoutList,
    label: "Feed",
    path: "/feed",
  },
  {
    icon: Zap,
    label: "MOVE",
    path: "/move",
  },
  {
    icon: Search,
    label: "Explorar",
    path: "/explore",
  },
  {
    icon: Orbit,
    label: "Nexus",
    path: "/nexus",
  },
  {
    icon: Trophy,
    label: "Painel Clube",
    path: "/organizer",
  },
  {
    icon: User,
    label: "Perfil",
    path: "/profile/me",
  },
  {
    icon: Utensils,
    label: "Food",
    path: "/food-sport",
  },
  {
    icon: Flame,
    label: "Arena Go",
    path: "/arena",
  },
  {
    icon: Trophy,
    label: "Copa 26",
    path: "/album",
    highlight: true,
  },
] as const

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
