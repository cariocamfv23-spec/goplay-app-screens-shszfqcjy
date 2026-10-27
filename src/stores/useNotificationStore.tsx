import { create } from "zustand"
import { notificationService } from "@/services/notifications"
import useSoundStore from "./useSoundStore"

export interface Notification {
  id: string
  userId?: string
  actorId?: string | null
  type: string
  title: string
  message: string
  link?: string | null
  read: boolean
  createdAt?: string
  date?: string
  time?: string
  timeAgo?: string
  priority?: "low" | "medium" | "high" | "critical"
  avatarUrl?: string
  imageUrl?: string
  suggestedUserId?: string
  isReal?: boolean
  user?: {
    id?: string
    name: string
    avatar?: string
  }
  actor?: {
    id: string
    name: string
    avatar: string
  }
}

interface NotificationState {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  activeUserId: string | null
  setNotifications: (notifications: Notification[]) => void
  fetchNotifications: (userId: string) => Promise<void>
  markAsRead: (id: string, userId?: string) => Promise<void>
  markAllAsRead: (userId?: string) => Promise<void>
  addNotification: (
    notification: Omit<Notification, "id" | "read" | "date" | "time"> & {
      time?: string
    },
  ) => string
}

// In-flight read tracking to prevent duplicate network calls (idempotency standard 0.0.1124)
const inFlightReads = new Set<string>()

// Purge any stale mock notifications from previous versions in localStorage
try {
  if (typeof window !== "undefined") {
    localStorage.removeItem("goplay-notifications-storage")
  }
} catch {
  // Ignore localStorage access errors
}

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  activeUserId: null,

  setNotifications: (notifications) => {
    set({
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
    })
  },

  fetchNotifications: async (userId: string) => {
    if (!userId) {
      set({
        notifications: [],
        unreadCount: 0,
        loading: false,
        activeUserId: null,
      })
      return
    }

    set({ loading: true, activeUserId: userId })
    try {
      const items = await notificationService.getMyNotifications(userId)
      const mapped: Notification[] = items.map((item) => ({
        id: item.id,
        userId: item.userId,
        actorId: item.actorId,
        type: item.type,
        title: item.title,
        message: item.message,
        link: item.link,
        read: Boolean(item.read),
        createdAt: item.createdAt,
        date: "Hoje",
        time: item.timeAgo,
        timeAgo: item.timeAgo,
        priority: "medium",
        isReal: true,
        user: item.actor
          ? {
              id: item.actor.id,
              name: item.actor.name,
              avatar: item.actor.avatar,
            }
          : undefined,
        actor: item.actor,
      }))

      set({
        notifications: mapped,
        unreadCount: mapped.filter((n) => !n.read).length,
        loading: false,
      })
    } catch {
      set({ loading: false })
    }
  },

  markAsRead: async (id: string, userId?: string) => {
    if (!id || inFlightReads.has(id)) return

    const { notifications, activeUserId } = get()
    const target = notifications.find((n) => n.id === id)
    if (!target || target.read) return

    inFlightReads.add(id)

    // Optimistic idempotent update in memory
    const updated = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n,
    )
    set({
      notifications: updated,
      unreadCount: updated.filter((n) => !n.read).length,
    })

    const targetUserId = userId || target.userId || activeUserId
    if (targetUserId) {
      try {
        await notificationService.markAsRead(id, targetUserId)
      } catch {
        // Non-blocking
      }
    }

    inFlightReads.delete(id)
  },

  markAllAsRead: async (userId?: string) => {
    const { notifications, activeUserId, unreadCount } = get()
    if (unreadCount === 0) return

    // Optimistic idempotent update in memory
    const updated = notifications.map((n) => ({ ...n, read: true }))
    set({
      notifications: updated,
      unreadCount: 0,
    })

    const targetUserId = userId || activeUserId
    if (targetUserId) {
      try {
        await notificationService.markAllAsRead(targetUserId)
      } catch {
        // Non-blocking
      }
    }
  },

  addNotification: (data) => {
    const id = (data as any).id || Math.random().toString(36).substring(2, 9)
    set((state) => {
      const newNotification: Notification = {
        ...data,
        id,
        time: data.time || "Agora",
        timeAgo: data.time || "Agora",
        date: "Hoje",
        read: false,
        isReal: true,
      }

      if (data.type === "weather") {
        useSoundStore.getState().playTone("weather")
      } else if (
        data.type === "system" ||
        data.type === "verification" ||
        data.priority === "critical" ||
        data.priority === "high"
      ) {
        useSoundStore.getState().playTone("system")
      } else {
        useSoundStore.getState().playTone("engagement")
      }

      // Avoid duplicates
      if (state.notifications.some((n) => n.id === id)) {
        return state
      }

      const updatedNotifications = [newNotification, ...state.notifications]
      return {
        notifications: updatedNotifications,
        unreadCount: updatedNotifications.filter((n) => !n.read).length,
      }
    })
    return id
  },
}))

export default useNotificationStore
