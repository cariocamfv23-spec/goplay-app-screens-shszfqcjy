import { useEffect } from "react"
import { usePassportStore } from "@/stores/usePassportStore"
import useNotificationStore from "@/stores/useNotificationStore"
import { useSmartNotificationState } from "@/stores/useSmartNotificationState"
import { usePrivacyStore } from "@/stores/usePrivacyStore"
import { toast } from "sonner"
import { useNavigate, useLocation } from "react-router-dom"
import { Crown, Eye, Handshake, UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"
import { mockCurrentUser, mockProfiles } from "@/lib/data"

// Helper to check if a pathname is a profile, stats or ranking route
function isProfileOrStatsRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/profile") ||
    pathname.startsWith("/passport") ||
    pathname.includes("/stats") ||
    pathname.startsWith("/album/stats") ||
    pathname.startsWith("/ranking")
  )
}

export function SmartNotificationManager() {
  const { competitions, goals } = usePassportStore()
  const { addNotification } = useNotificationStore()
  const { hasNotified, addNotifiedId, canNotifyVip, recordVipView } =
    useSmartNotificationState()
  const { isInvisibleMode } = usePrivacyStore()
  const navigate = useNavigate()
  const location = useLocation()

  // Helper to parse DD/MM/YYYY
  const parseDate = (dateStr: string) => {
    const parts = (dateStr || "").split("/")
    if (parts.length !== 3) return new Date()
    const [day, month, year] = parts
    return new Date(Number(year), Number(month) - 1, Number(day))
  }

  // VIP Profile View Simulation (within 2 seconds of landing on Home)
  useEffect(() => {
    if (isProfileOrStatsRoute(location.pathname)) return

    const simulateVipView = () => {
      if (isProfileOrStatsRoute(window.location.pathname)) return
      const visitorsPool = [
        {
          id: "vis-scout-1",
          name: "Carlos Meneghel",
          role: "Scout Chefe / RB Bragantino",
          type: "scout",
          avatar: "https://img.usecurling.com/ppl/medium?gender=male&seed=88",
          title: "Um olheiro visualizou seu perfil",
          message:
            "Carlos Meneghel (Scout Chefe) está analisando seus lances e gols recentes!",
        },
        {
          id: "vis-uni-1",
          name: "Marcus Vance",
          role: "Recrutador / University of Florida",
          type: "university",
          avatar: "https://img.usecurling.com/ppl/medium?gender=male&seed=62",
          title: "Um recrutador de faculdade/bolsa de estudos viu seu perfil",
          message:
            "University of Florida avaliou seu histórico para bolsa esportiva 100%.",
        },
        {
          id: "vis-team-1",
          name: "Comissão Técnica Sub-21",
          role: "Palmeiras FC Scouting",
          type: "team",
          avatar: "https://img.usecurling.com/ppl/medium?gender=male&seed=44",
          title: "Um time está de olho em você",
          message:
            "O Palmeiras FC visitou seu perfil para analisar estatísticas de desempenho.",
        },
      ]

      // Pick a random visitor
      const visitor =
        visitorsPool[Math.floor(Math.random() * visitorsPool.length)]
      const now = Date.now()

      if (canNotifyVip(visitor.id, now)) {
        recordVipView(visitor.id, now)

        const isScout = visitor.type === "scout"
        const isUni = visitor.type === "university"
        const NotificationIcon = isScout ? Eye : isUni ? Crown : Eye

        addNotification({
          title: visitor.title,
          message: visitor.message,
          type: isUni ? "scholarship" : "verification",
          priority: "high",
          link: "/profile/views",
          user: {
            id: visitor.id,
            name: visitor.name,
            avatar: visitor.avatar,
          },
        })

        // Custom Futuristic UI Feedback for VIP View
        toast.custom(
          (t) => (
            <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-primary/30 bg-background/95 p-3 shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-opacity-20",
                  isScout
                    ? "bg-blue-500/20 text-blue-500"
                    : isUni
                      ? "bg-amber-500/20 text-amber-500"
                      : "bg-emerald-500/20 text-emerald-500",
                )}
              >
                <NotificationIcon className="h-6 w-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-foreground truncate">
                  {visitor.title}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-tight">
                  {visitor.message}
                </p>
              </div>
              <button
                onClick={() => {
                  toast.dismiss(t)
                  navigate("/profile/views")
                }}
                className="shrink-0 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-all hover:scale-105 active:scale-95 shadow-md shadow-primary/20"
              >
                Ver Perfil
              </button>
            </div>
          ),
          { duration: 6000, position: "top-center" },
        )
      }
    }

    const timer = setTimeout(simulateVipView, 2000)
    return () => clearTimeout(timer)
  }, [
    canNotifyVip,
    recordVipView,
    addNotification,
    navigate,
    location.pathname,
  ])

  // Check for upcoming events from user's real passport
  useEffect(() => {
    if (isProfileOrStatsRoute(location.pathname)) return

    const checkUpcomingEvents = () => {
      if (isProfileOrStatsRoute(window.location.pathname)) return
      const today = new Date()

      competitions.forEach((comp) => {
        try {
          const compDate = parseDate(comp.date)
          const diffTime = compDate.getTime() - today.getTime()
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

          if (diffDays >= 0 && diffDays <= 3) {
            const notificationId = `event-reminder-${comp.id}`
            if (!hasNotified(notificationId)) {
              addNotification({
                title: "Lembrete de Evento",
                message: `Faltam ${
                  diffDays === 0 ? "poucas horas" : diffDays + " dias"
                } para ${comp.name}. Prepare-se!`,
                type: "event_reminder",
                priority: "high",
                link: "/profile",
              })
              addNotifiedId(notificationId)
            }
          }
        } catch {
          // ignore
        }
      })
    }

    const timer = setTimeout(checkUpcomingEvents, 3000)
    return () => clearTimeout(timer)
  }, [
    competitions,
    addNotification,
    hasNotified,
    addNotifiedId,
    location.pathname,
  ])

  // Check for goal deadlines from user's real goals
  useEffect(() => {
    if (isProfileOrStatsRoute(location.pathname)) return

    const checkGoalDeadlines = () => {
      if (isProfileOrStatsRoute(window.location.pathname)) return
      const today = new Date()

      goals.forEach((goal) => {
        if (goal.status === "achieved") return

        try {
          const deadlineDate = parseDate(goal.targetDate)
          const diffTime = deadlineDate.getTime() - today.getTime()
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

          if (diffDays >= 0 && diffDays <= 7) {
            const notificationId = `goal-deadline-${goal.id}`
            if (!hasNotified(notificationId)) {
              addNotification({
                title: "Prazo da Meta Próximo",
                message: `Atenção! Faltam ${diffDays} dias para atingir sua meta: "${goal.title}".`,
                type: "goal_deadline",
                priority: "medium",
                link: "/profile",
              })
              addNotifiedId(notificationId)
            }
          } else if (diffDays < 0) {
            const notificationId = `goal-expired-${goal.id}`
            if (!hasNotified(notificationId)) {
              addNotification({
                title: "Prazo da Meta Expirado",
                message: `O prazo para "${goal.title}" encerrou. Atualize seu status.`,
                type: "goal_deadline",
                priority: "medium",
                link: "/profile",
              })
              addNotifiedId(notificationId)
            }
          }
        } catch {
          // ignore
        }
      })
    }

    const timer = setTimeout(checkGoalDeadlines, 4000)
    return () => clearTimeout(timer)
  }, [goals, addNotification, hasNotified, addNotifiedId, location.pathname])

  // Simulate Friendship Suggestion (Proximity + Interests)
  useEffect(() => {
    if (isProfileOrStatsRoute(location.pathname)) return

    const checkFriendshipSuggestions = () => {
      if (isInvisibleMode) return
      if (isProfileOrStatsRoute(window.location.pathname)) return

      const myInterests = mockCurrentUser.interests || []
      if (myInterests.length === 0) return

      // Find users within 5km sharing at least 2 interests
      const suggestions = mockProfiles.filter((p) => {
        if (p.id === mockCurrentUser.id) return false
        if (!p.isDiscovered) return false

        const distance = p.distanceValue || Math.random() * 10
        if (distance > 5) return false

        const theirInterests = p.interests || []
        const sharedInterests = theirInterests.filter((i) =>
          myInterests.includes(i),
        )

        return sharedInterests.length >= 2
      })

      if (suggestions.length > 0) {
        // Pick a random suggestion to avoid always showing the same one if multiple match
        const friend =
          suggestions[Math.floor(Math.random() * suggestions.length)]
        const distance = friend.distanceValue || Math.random() * 4 + 1
        const shared = (friend.interests || []).filter((i) =>
          myInterests.includes(i),
        )

        const notificationId = `friend-suggestion-${friend.id}`

        if (!hasNotified(notificationId)) {
          addNotification({
            title: friend.name,
            message: `Tem interesses semelhantes aos seus! Gosta de ${shared.slice(0, 2).join(" e ")}.`,
            type: "friend_suggestion",
            priority: "medium",
            link: `/profile/${friend.id}`,
            user: {
              id: String(friend.id),
              name: friend.name,
              avatar: friend.avatar,
            },
          })
          addNotifiedId(notificationId)

          // Glassmorphism Toast for Friendship Suggestion
          toast.custom(
            (t) => (
              <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-pink-500/30 bg-background/95 p-3 shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-500/20 text-pink-500">
                  <UserPlus className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {friend.name}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-tight">
                    Tem interesses semelhantes aos seus!
                  </p>
                </div>
                <button
                  onClick={() => {
                    toast.dismiss(t)
                    navigate(`/profile/${friend.id}`)
                  }}
                  className="shrink-0 rounded-xl bg-pink-500 px-3 py-2 text-xs font-bold text-white transition-all hover:scale-105 active:scale-95 shadow-md shadow-pink-500/20"
                >
                  Ver Perfil
                </button>
              </div>
            ),
            { duration: 6000, position: "top-center" },
          )
        }
      }
    }

    // Delay slightly to not conflict with VIP notification
    const timer = setTimeout(checkFriendshipSuggestions, 6000)
    return () => clearTimeout(timer)
  }, [
    isInvisibleMode,
    addNotification,
    hasNotified,
    addNotifiedId,
    navigate,
    location.pathname,
  ])

  return null
}
