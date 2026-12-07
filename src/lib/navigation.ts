import type { LucideIcon } from "lucide-react"
import {
  Home,
  Zap,
  Search,
  ShoppingBag,
  Orbit,
  Trophy,
  User,
  Utensils,
  Flame,
  Handshake,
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
 * Ordem canônica do produto (Feed unificado dentro da Home):
 * 1. Home (/home) — experiência unificada com Stories, Feed e universo de serviços
 * 2. MOVE (/move)
 * 3. Explorar (/explore)
 * 4. Loja (/store)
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
    icon: ShoppingBag,
    label: "Loja",
    translationKey: "nav.store",
    path: "/store",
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
    icon: Handshake,
    label: "Oportunidades",
    translationKey: "nav.opportunities",
    path: "/oportunidades",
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
  // Suporte a legado /feed: se o usuário estiver em /feed (durante redirect/deep-link), ativa a aba Home (/home)
  if (
    itemPath === "/home" &&
    (currentPath === "/feed" || currentPath.startsWith("/feed/"))
  ) {
    return true
  }
  // Aba Loja ativa tanto para a Loja real (/store) quanto para Recompensas (/marketplace) e Cartão Goplay (/goplay-card)
  if (
    itemPath === "/store" &&
    (currentPath.startsWith("/store") ||
      currentPath.startsWith("/marketplace") ||
      currentPath.startsWith("/goplay-card"))
  ) {
    return true
  }
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`)
}
