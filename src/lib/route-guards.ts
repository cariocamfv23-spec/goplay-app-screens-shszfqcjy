/**
 * Utilitário centralizado para identificação de rotas protegidas de banners/overlays
 * e notificações intrusivas no GoPlay.
 *
 * Ao navegar para telas de foco do atleta (Estatísticas, Ranking, Passaporte,
 * Modo Evolução, Linha do Tempo e rotas do perfil), NENHUMA frase de motivação,
 * overlay de presença invisível ou banner de notificação simulada deve interceptar
 * a navegação do usuário.
 */
export function isProfileOrStatsRoute(pathname: string): boolean {
  if (!pathname) return false

  // Rotas de perfil e suas subrotas (/profile, /profile/stats, /profile/evolution, /profile/timeline, etc.)
  if (pathname.startsWith("/profile")) return true

  // Rotas de passaporte (/passport, /passport/:id, /p/:id)
  if (pathname.startsWith("/passport") || pathname.startsWith("/p/"))
    return true

  // Rotas de estatísticas (/stats, /profile/stats, /album/stats)
  if (pathname.includes("/stats")) return true

  // Rotas de ranking (/ranking, /nexus/ranking, etc.)
  if (pathname.startsWith("/ranking") || pathname.includes("/ranking"))
    return true

  // Rotas diretas de evolução ou linha do tempo
  if (pathname.includes("/evolution") || pathname.includes("/timeline"))
    return true

  // Time capsule
  if (pathname.startsWith("/timecapsule")) return true

  return false
}
