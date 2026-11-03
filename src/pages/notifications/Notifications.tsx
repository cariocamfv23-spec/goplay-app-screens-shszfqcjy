import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  ArrowLeft,
  Bell,
  Calendar,
  UserPlus,
  Heart,
  Trophy,
  CloudLightning,
  GraduationCap,
  Zap,
  TrendingUp,
  Target,
  ShieldCheck,
  Clock,
  Handshake,
  Baby,
  TrendingDown,
  Crown,
  Eye,
  MessageCircle,
  MessageSquare,
  Megaphone,
  History,
  CheckCircle2,
  AlertCircle,
  Gift,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import useNotificationStore from "@/stores/useNotificationStore"
import { useFlashbackStore } from "@/stores/useFlashbackStore"
import { cn } from "@/lib/utils"

import { useAuth } from "@/hooks/use-auth"
import { useRealtimeNotifications } from "@/hooks/useRealtimeFeed"
import { useT } from "@/context/LanguageContext"

export default function Notifications() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useT()
  const { openFlashback } = useFlashbackStore()

  const {
    notifications: realNotifications,
    markAsRead: markRealAsRead,
    markAllAsRead: markRealAllAsRead,
  } = useRealtimeNotifications(user?.id)

  // Real Supabase notifications only
  const allNotifications = realNotifications.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    date: "Hoje",
    time: n.timeAgo,
    read: n.read,
    priority: "medium" as const,
    link: n.link || undefined,
    imageUrl: undefined as string | undefined,
    avatarUrl: undefined as string | undefined,
    user: n.actor
      ? {
          name: n.actor.name,
          avatar: n.actor.avatar,
        }
      : undefined,
    isReal: true,
  }))
  const unreadCount = allNotifications.filter((n) => !n.read).length

  const isVipAlert = (title: string, message: string = "") => {
    const text = (title + " " + message).toLowerCase()
    return (
      text.includes("vip") ||
      text.includes("scout") ||
      text.includes("sponsor") ||
      text.includes("olheiro") ||
      text.includes("patrocinador") ||
      text.includes("recrutador") ||
      text.includes("bolsa") ||
      text.includes("de olho em você")
    )
  }

  const getIcon = (type: string, title: string = "", message: string = "") => {
    switch (type) {
      case "challenge":
        return <Trophy className="h-5 w-5 text-gold" />
      case "invite":
        return <Calendar className="h-5 w-5 text-blue-500" />
      case "referral_reward":
      case "point_credit":
      case "reward":
        return <Gift className="h-5 w-5 text-gold" />
      case "like":
        return <Heart className="h-5 w-5 text-red-500" />
      case "weather":
        return <CloudLightning className="h-5 w-5 text-yellow-500" />
      case "scholarship":
        return <GraduationCap className="h-5 w-5 text-emerald-500" />
      case "level_up":
        return <Zap className="h-5 w-5 text-purple-500" />
      case "registration_approved":
        return <CheckCircle2 className="h-5 w-5 text-emerald-500" />
      case "registration_rejected":
        return <AlertCircle className="h-5 w-5 text-red-500" />
      case "event_registration":
        return <Calendar className="h-5 w-5 text-primary" />
      case "ranking":
        if (
          title.toLowerCase().includes("caiu") ||
          title.toLowerCase().includes("desceu")
        ) {
          return <TrendingDown className="h-5 w-5 text-orange-500" />
        }
        return <TrendingUp className="h-5 w-5 text-green-500" />
      case "event_reminder":
        return <Clock className="h-5 w-5 text-orange-500" />
      case "goal_deadline":
        return <Target className="h-5 w-5 text-red-500" />
      case "verification":
        if (
          title.toLowerCase().includes("scout") ||
          title.toLowerCase().includes("olheiro")
        )
          return <Eye className="h-5 w-5 text-blue-500" />
        if (
          title.toLowerCase().includes("time") ||
          title.toLowerCase().includes("de olho")
        )
          return <Crown className="h-5 w-5 text-emerald-500" />
        if (
          title.toLowerCase().includes("sponsor") ||
          title.toLowerCase().includes("patrocinador")
        )
          return <Handshake className="h-5 w-5 text-emerald-500" />
        if (isVipAlert(title, message)) {
          return <Crown className="h-5 w-5 text-gold" />
        }
        return <ShieldCheck className="h-5 w-5 text-blue-600" />
      case "sponsorship_match":
        return <Handshake className="h-5 w-5 text-indigo-500" />
      case "kids_zone":
        return <Baby className="h-5 w-5 text-pink-500" />
      case "comment":
        return <MessageCircle className="h-5 w-5 text-blue-500" />
      case "thread_comment":
        return <MessageSquare className="h-5 w-5 text-blue-500" />
      case "system_update":
        return <Megaphone className="h-5 w-5 text-primary" />
      case "memory":
      case "time_travel":
        return <History className="h-5 w-5 text-purple-500" />
      case "friend_suggestion":
        return <UserPlus className="h-5 w-5 text-pink-500" />
      default:
        return <Bell className="h-5 w-5 text-primary" />
    }
  }

  const getPriorityStyle = (
    priority?: string,
    title: string = "",
    message: string = "",
    type?: string,
  ) => {
    if (type === "friend_suggestion")
      return "border-l-4 border-l-pink-500 bg-pink-500/10 dark:bg-pink-900/20"

    if (type === "memory" || type === "time_travel")
      return "border-l-4 border-l-purple-500 bg-purple-500/10 dark:bg-purple-900/20"

    if (priority === "critical")
      return "border-l-4 border-l-red-500 bg-red-500/10 dark:bg-red-900/20"

    if (isVipAlert(title, message)) {
      if (
        title.toLowerCase().includes("scout") ||
        title.toLowerCase().includes("olheiro")
      )
        return "border-l-4 border-l-blue-500 bg-blue-500/10 dark:bg-blue-900/20"
      if (
        title.toLowerCase().includes("sponsor") ||
        title.toLowerCase().includes("patrocinador")
      )
        return "border-l-4 border-l-emerald-500 bg-emerald-500/10 dark:bg-emerald-900/20"
      return "border-l-4 border-l-gold bg-gold/10 dark:bg-gold/10"
    }

    if (type === "registration_approved")
      return "border-l-4 border-l-emerald-500 bg-emerald-500/10 dark:bg-emerald-950/20"

    if (
      type === "referral_reward" ||
      type === "point_credit" ||
      type === "reward"
    )
      return "border-l-4 border-l-amber-500 bg-amber-500/10 dark:bg-amber-950/20"

    if (type === "registration_rejected")
      return "border-l-4 border-l-red-500 bg-red-500/10 dark:bg-red-950/20"

    if (priority === "high")
      return "border-l-4 border-l-green-500 bg-green-500/10 dark:bg-green-900/20"

    return "hover:bg-secondary/30"
  }

  const handleNotificationClick = (not: any) => {
    if (!not.read) {
      if (user?.id) {
        markRealAsRead(not.id)
      }
      useNotificationStore.getState().markAsRead(not.id, user?.id)
    }

    if (not.type === "time_travel" || not.type === "memory") {
      const memoryId =
        not.link?.replace("modal:", "")?.replace("/memory/", "") || "today"
      openFlashback(memoryId, not.id)
      return
    }

    if (not.link) {
      navigate(not.link)
    } else if (not.type === "follow") {
      if (not.user?.id) {
        navigate(`/profile/${not.user.id}`)
      }
    } else if (not.type === "friend_suggestion") {
      const profileId = not.suggestedUserId || not.id || "new-friend"
      navigate(`/profile/${profileId}`)
    }
  }

  const groupedNotifications: Record<string, any[]> = allNotifications.reduce(
    (acc: Record<string, any[]>, not: any) => {
      const date = not.date || "Anteriores"
      if (!acc[date]) {
        acc[date] = []
      }
      acc[date].push(not)
      return acc
    },
    {} as Record<string, any[]>,
  )

  const hasNotifications = allNotifications.length > 0

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 bg-background/80 backdrop-blur-md z-20 p-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-secondary/80"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">{t("notifications.title")}</h1>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-primary text-xs h-8 px-2"
              onClick={() => {
                if (user?.id) {
                  markRealAllAsRead()
                  useNotificationStore.getState().markAllAsRead(user.id)
                }
              }}
            >
              {t("notifications.markAllRead")}
            </Button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-6">
        {hasNotifications ? (
          Object.entries(groupedNotifications).map(([date, items]) => (
            <div key={date} className="space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground px-1 uppercase tracking-wide">
                {date === "Anteriores" ? "Anteriores" : date}
              </h3>
              <div className="space-y-2">
                {items.map((not) => (
                  <div
                    key={not.id}
                    className={cn(
                      "p-4 rounded-xl flex gap-4 transition-all relative overflow-hidden border border-border/30 shadow-sm",
                      not.type === "friend_suggestion" && "items-center",
                      not.read
                        ? "bg-card opacity-90"
                        : "bg-card ring-1 ring-primary/20 shadow-md",
                      getPriorityStyle(
                        not.priority,
                        not.title,
                        not.message,
                        not.type,
                      ),
                      (not.link ||
                        not.type === "time_travel" ||
                        not.type === "memory" ||
                        not.type === "friend_suggestion") &&
                        "cursor-pointer active:scale-[0.98]",
                    )}
                    onClick={() => handleNotificationClick(not)}
                  >
                    {not.user ||
                    not.imageUrl ||
                    not.avatarUrl ||
                    not.type === "friend_suggestion" ? (
                      <div
                        className={cn(
                          "relative shrink-0",
                          not.type !== "friend_suggestion" && "mt-1",
                        )}
                      >
                        <Avatar
                          className={cn(
                            "ring-2 ring-offset-2 ring-offset-background",
                            not.type === "friend_suggestion"
                              ? "h-14 w-14 ring-pink-500"
                              : "h-10 w-10",
                            not.type === "live_stream"
                              ? not.link?.includes("/replay/")
                                ? "ring-primary"
                                : "ring-red-500"
                              : not.type !== "friend_suggestion" &&
                                  "ring-transparent border border-border",
                          )}
                        >
                          {not.user?.avatar || not.avatarUrl || not.imageUrl ? (
                            <AvatarImage
                              src={
                                not.user?.avatar ||
                                not.avatarUrl ||
                                not.imageUrl
                              }
                              alt={not.user?.name || not.title || "Usuário"}
                            />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-primary font-bold">
                            {(not.user?.name || not.title || "U")
                              .substring(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {not.type === "live_stream" &&
                          !not.link?.includes("/replay/") && (
                            <span className="absolute -bottom-1 -right-1 h-3 w-3 bg-red-500 border-2 border-background rounded-full animate-pulse" />
                          )}
                        {not.type === "comment" && (
                          <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-blue-500 border-2 border-background rounded-full flex items-center justify-center shadow-sm">
                            <MessageCircle className="h-2 w-2 text-white" />
                          </div>
                        )}
                        {not.type === "thread_comment" && (
                          <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-blue-500 border-2 border-background rounded-full flex items-center justify-center shadow-sm">
                            <MessageSquare className="h-2 w-2 text-white" />
                          </div>
                        )}
                        {not.type === "friend_suggestion" && (
                          <div className="absolute bottom-0 -right-1 h-5 w-5 bg-pink-500 border-2 border-background rounded-full flex items-center justify-center shadow-sm">
                            <UserPlus className="h-3 w-3 text-white" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "mt-1 h-10 w-10 rounded-full flex items-center justify-center shrink-0 border border-border/50",
                          not.read ? "bg-secondary/50" : "bg-secondary",
                          (not.type === "referral_reward" ||
                            not.type === "point_credit" ||
                            not.type === "reward") &&
                            "bg-amber-500/10 border-amber-500/30",
                          isVipAlert(not.title, not.message) &&
                            "bg-gold/10 border-gold/30",
                          (not.title.toLowerCase().includes("scout") ||
                            not.title.toLowerCase().includes("olheiro")) &&
                            "bg-blue-500/10 border-blue-500/30",
                          (not.title.toLowerCase().includes("sponsor") ||
                            not.title.toLowerCase().includes("patrocinador")) &&
                            "bg-emerald-500/10 border-emerald-500/30",
                          not.type === "system_update" &&
                            "bg-primary/10 border-primary/30",
                          (not.type === "memory" ||
                            not.type === "time_travel") &&
                            "bg-purple-500/10 border-purple-500/30",
                          not.type as string === "friend_suggestion" &&
                            "bg-pink-500/10 border-pink-500/30",
                        )}
                      >
                        {getIcon(not.type, not.title, not.message)}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <h4
                          className={cn(
                            "font-bold text-sm leading-tight",
                            not.read ? "text-foreground/80" : "text-foreground",
                            not.priority === "critical" &&
                              "text-red-600 dark:text-red-400",
                            isVipAlert(not.title, not.message) && "text-gold",
                            (not.title.toLowerCase().includes("scout") ||
                              not.title.toLowerCase().includes("olheiro")) &&
                              "text-blue-600 dark:text-blue-400",
                            (not.title.toLowerCase().includes("sponsor") ||
                              not.title
                                .toLowerCase()
                                .includes("patrocinador")) &&
                              "text-emerald-600 dark:text-emerald-400",
                            not.type === "live_stream" &&
                              !not.link?.includes("/replay/") &&
                              "text-red-500",
                            (not.type === "memory" ||
                              not.type === "time_travel") &&
                              "text-purple-600 dark:text-purple-400",
                          )}
                        >
                          {not.title}
                        </h4>
                      </div>
                      {not.type === "friend_suggestion" && (
                        <p className="text-xs font-semibold text-pink-500 mb-0.5 uppercase tracking-wider">
                          Sugestão de Amizade
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground leading-snug line-clamp-2">
                        {not.message}
                      </p>

                      {not.type === "live_stream" &&
                      not.link?.includes("/replay/") ? (
                        <div className="flex items-center gap-2 mt-2">
                          <Badge
                            variant="secondary"
                            className="h-5 text-[10px] px-1.5 border-0 bg-secondary/50"
                          >
                            REPLAY
                          </Badge>
                          <span className="text-xs text-primary font-bold">
                            Assistir Replay
                          </span>
                        </div>
                      ) : (
                        not.type === "live_stream" && (
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant="destructive"
                              className="h-5 text-[10px] px-1.5 animate-pulse border-0"
                            >
                              AO VIVO
                            </Badge>
                            <span className="text-xs text-primary font-bold">
                              Assistir Agora
                            </span>
                          </div>
                        )
                      )}

                      {not.type === "friend_suggestion" ? (
                        <div className="mt-3 flex items-center gap-2">
                          <Button
                            size="sm"
                            className="h-8 rounded-full flex-1 bg-pink-500 hover:bg-pink-600 text-xs text-white border-0 shadow-sm shadow-pink-500/20"
                          >
                            Ver Perfil
                          </Button>
                          <span className="text-xs text-muted-foreground/70 font-medium ml-2">
                            {not.time}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-xs text-muted-foreground/70 font-medium">
                            {not.time}
                          </span>
                          {not.priority &&
                            not.priority !== "low" &&
                            not.type !== "live_stream" && (
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] h-5 px-1.5 font-normal border-0",
                                  not.type === "memory" ||
                                    not.type === "time_travel"
                                    ? "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
                                    : not.priority === "critical"
                                      ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                                      : isVipAlert(not.title, not.message)
                                        ? "bg-gold/20 text-gold border-gold/30"
                                        : not.priority === "high"
                                          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                          : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
                                )}
                              >
                                {not.type === "memory" ||
                                not.type === "time_travel"
                                  ? "Flashback"
                                  : not.priority === "critical"
                                    ? "Urgente"
                                    : isVipAlert(not.title, not.message)
                                      ? "VIP"
                                      : not.priority === "high"
                                        ? "Importante"
                                        : "Info"}
                              </Badge>
                            )}
                        </div>
                      )}
                    </div>
                    {!not.read && (
                      <div className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-primary" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in zoom-in duration-500">
            <div className="h-24 w-24 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
              <Bell className="h-10 w-10 text-muted-foreground/40" />
            </div>
            <h3 className="text-lg font-bold mb-2">
              {t("notifications.noNotifications")}
            </h3>
            <p className="text-muted-foreground max-w-[250px]">
              {t("notifications.noNotificationsDesc")}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
