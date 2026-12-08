// Pré-carregamento dos chunks das abas principais do GoPlay.
//
// Cada página é React.lazy() em App.tsx; a primeira visita a uma rota ainda
// precisava buscar o chunk sob demanda, exibindo o fallback (PageLoader).
// Este módulo dispara as importações dinâmicas logo após o app montar — na
// primeira janela ociosa do navegador — para que o clique na aba encontre o
// chunk já resolvido e a troca seja praticamente instantânea.
//
// Falhas são silenciosas (sem retry): o React.lazy() continua funcionando
// normalmente com o próprio fallback se o prefetch falhar.

const IDLE_TIMEOUT_MS = 2000

function scheduleIdle(cb: () => void) {
  if (typeof window === "undefined") return
  const idle =
    (window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number },
      ) => number
    }).requestIdleCallback ?? null
  if (idle) {
    idle(cb, { timeout: IDLE_TIMEOUT_MS })
  } else {
    window.setTimeout(cb, IDLE_TIMEOUT_MS)
  }
}

export function prefetchMainRoutes() {
  scheduleIdle(() => {
    // Abas da barra inferior (BottomNav) + destinos mais visitados.
    void import("@/pages/home/Home").catch(() => {})
    void import("@/pages/move/Move").catch(() => {})
    void import("@/pages/profile/Profile").catch(() => {})
    void import("@/pages/explore/Explore").catch(() => {})
    void import("@/pages/store/StoreCatalog").catch(() => {})
    void import("@/pages/nexus/NexusHub").catch(() => {})
    void import("@/pages/organizer/ChampionshipsList").catch(() => {})
    void import("@/pages/food-sport/FoodSport").catch(() => {})
    void import("@/pages/arena/ArenaGo").catch(() => {})
    void import("@/pages/gamification/Ranking").catch(() => {})
    void import("@/pages/notifications/Notifications").catch(() => {})
    void import("@/pages/settings/Settings").catch(() => {})
    void import("@/pages/messages/MessagesList").catch(() => {})
    void import("@/pages/marketplace/Marketplace").catch(() => {})
    // Central de Oportunidades + Goplay Match: clique → tela, sem fallback.
    void import("@/pages/opportunities/OpportunitiesHub").catch(() => {})
    void import("@/pages/opportunities/OpportunitiesListPage").catch(() => {})
    void import("@/pages/opportunities/OpportunityDetailPage").catch(() => {})
    void import("@/pages/opportunities/OpportunitySubmitPage").catch(() => {})
    void import("@/pages/opportunities/TeamSeekingFormPage").catch(() => {})
    void import("@/pages/opportunities/AthleteSeekingFormPage").catch(() => {})
    void import("@/pages/opportunities/MyMatchesPage").catch(() => {})
  })
}
