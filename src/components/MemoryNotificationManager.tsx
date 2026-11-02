import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import useNotificationStore from "@/stores/useNotificationStore"
import { useMemoryNotificationState } from "@/stores/useMemoryNotificationState"
import { mockDailyMemories } from "@/lib/data"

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

export function MemoryNotificationManager() {
  const { addNotification } = useNotificationStore()
  const { lastNotifiedDate, setLastNotifiedDate } = useMemoryNotificationState()
  const location = useLocation()

  useEffect(() => {
    if (isProfileOrStatsRoute(location.pathname)) return
    if (
      typeof window !== "undefined" &&
      isProfileOrStatsRoute(window.location.pathname)
    )
      return

    const todayStr = new Date().toDateString()

    if (lastNotifiedDate !== todayStr) {
      const todayMemory = mockDailyMemories["today"]

      if (todayMemory && todayMemory.items.length > 0) {
        const yearsAgo = todayMemory.items[0].yearsAgo

        addNotification({
          title: "Memória Goplay ⏳",
          message: `Revisite um momento especial! Veja o que você postou neste dia há ${yearsAgo} ano(s).`,
          type: "time_travel",
          priority: "high",
          link: `modal:${todayMemory.id}`,
        })

        setLastNotifiedDate(todayStr)
      }
    }
  }, [
    addNotification,
    lastNotifiedDate,
    setLastNotifiedDate,
    location.pathname,
  ])

  return null
}
