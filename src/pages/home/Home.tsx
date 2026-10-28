import { useState, useEffect } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  MapPin,
  Wallet,
  MessageSquare,
  Trophy,
  GraduationCap,
  Plane,
  Globe,
  Apple,
  Stethoscope,
  Dumbbell,
  Camera,
  Car,
  Baby,
  Calendar,
  ArrowRight,
  Search,
  Activity,
  Star,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  Scan,
  ShoppingBag,
  Ticket,
  Sparkles,
  Compass,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { mockCurrentUser, mockMatches, mockPosts } from "@/lib/data"
import { cn } from "@/lib/utils"
import { StoriesRail } from "@/components/StoriesRail"
import { useAuth } from "@/hooks/use-auth"
import { useRealtimeFeed } from "@/hooks/useRealtimeFeed"
import { PostCard } from "@/components/PostCard"
import { CreatePostFab } from "@/components/CreatePostFab"
import { DemoProfilesBanner } from "@/components/profile/DemoProfilesBanner"
import { WeatherWidget } from "@/components/WeatherWidget"
import { GoalCard } from "@/components/GoalCard"
import { AiToolsRail } from "@/components/AiToolsRail"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NostalgiaStudio } from "@/components/NostalgiaStudio"
import { Replay3DWizardDialog } from "@/components/Replay3DWizardDialog"
import { Replay3DIcon } from "@/components/icons/Replay3DIcon"
import { DepthContainer } from "@/components/DepthContainer"
import { BiometricEnrollModal } from "@/components/BiometricEnrollModal"
import { LanguageSelector } from "@/components/LanguageSelector"
import { NotificationMenu } from "@/components/NotificationMenu"
import { useLanguage } from "@/context/LanguageContext"

function PostCardSkeleton() {
  return (
    <Card className="border-none shadow-sm rounded-2xl bg-card mb-4 animate-pulse">
      <CardHeader className="flex flex-row items-center p-4 pb-2 space-y-0 gap-3">
        <Skeleton className="h-10 w-10 rounded-full shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-32 rounded" />
          <Skeleton className="h-2.5 w-20 rounded" />
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-1 space-y-3">
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-4/5 rounded" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-4">
            <Skeleton className="h-5 w-12 rounded" />
            <Skeleton className="h-5 w-12 rounded" />
          </div>
          <Skeleton className="h-5 w-8 rounded" />
        </div>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const targetPostId = searchParams.get("post")
  const { user, profile } = useAuth()
  const nextMatch = mockMatches[0]
  const [wizardOpen, setWizardOpen] = useState(false)
  const { t } = useLanguage()

  // Realtime Feed State
  const {
    posts: realPosts,
    loading,
    isSyncing,
    isLiveConnected,
    refreshFeed,
    removeLocalPost,
  } = useRealtimeFeed(user?.id)

  // Scroll to target post if passed in URL query (?post=<id>)
  useEffect(() => {
    if (!loading && targetPostId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`post-${targetPostId}`)
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" })
          el.classList.add("ring-2", "ring-primary", "transition-all")
          setTimeout(() => {
            el.classList.remove("ring-2", "ring-primary")
          }, 3000)
        }
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [loading, targetPostId])

  // Convert real posts to PostCard format
  const formattedRealPosts = realPosts.map((p) => ({
    id: p.id,
    type: p.type,
    user: {
      id: p.user.id,
      name: p.user.name,
      avatar: p.user.avatar,
      type: p.user.type,
      sport: p.user.sport,
    },
    content: p.content,
    media: p.media,
    image: p.media?.[0],
    videoUrl: p.videoUrl,
    audioUrl: p.audioUrl,
    musicLink: p.musicLink,
    mentions: p.mentions,
    likes: p.likesCount,
    comments: p.commentsCount,
    shares: 0,
    applauds: 0,
    supports: 0,
    time: p.timeAgo,
    liked: p.isLiked,
  }))

  // Merged feed: real Supabase posts displayed first, followed by legacy items
  const allPosts = [...formattedRealPosts, ...mockPosts]
  const socialPosts = [
    ...formattedRealPosts.filter((p) => p.type !== "article"),
    ...mockPosts.filter((p) => p.type !== "article" && p.type !== "event"),
  ]
  const eventPosts = [
    ...formattedRealPosts.filter((p) => p.type === "article"),
    ...mockPosts.filter((p) => p.type === "article" || p.type === "event"),
  ]

  // Real user display data with fallback to guest/mock
  const displayName =
    profile?.full_name?.trim() ||
    user?.user_metadata?.full_name?.trim() ||
    user?.email?.split("@")[0] ||
    mockCurrentUser.name
  const firstName = displayName.split(" ")[0]
  const displayAvatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    mockCurrentUser.avatar
  const displayInitials =
    displayName.length >= 2 ? displayName.substring(0, 2).toUpperCase() : "GP"

  // Priority Shortcuts Configuration (reused as-is)
  const shortcuts = [
    {
      label: t("home.shortcuts.checkin"),
      icon: MapPin,
      path: "/check-in",
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: t("home.shortcuts.wallet"),
      icon: Wallet,
      path: "/wallet",
      color: "text-emerald-600",
      bg: "bg-emerald-500/10",
    },
    {
      label: t("home.shortcuts.messages"),
      icon: MessageSquare,
      path: "/messages",
      color: "text-blue-600",
      bg: "bg-blue-500/10",
    },
    {
      label: t("home.shortcuts.ranking"),
      icon: Trophy,
      path: "/ranking",
      color: "text-gold",
      bg: "bg-[hsl(var(--gold)/0.1)]",
    },
    {
      label: t("home.shortcuts.store"),
      icon: ShoppingBag,
      path: "/marketplace",
      color: "text-purple-600",
      bg: "bg-purple-500/10",
    },
    {
      label: t("home.shortcuts.replay3d"),
      icon: Replay3DIcon,
      path: "#",
      action: () => setWizardOpen(true),
      color: "text-primary",
      bg: "bg-gradient-to-tr from-primary/20 to-gold/20 border border-primary/20",
      isNew: true,
    },
    {
      label: t("home.shortcuts.bookGame"),
      icon: Trophy,
      path: "/matchmaking",
      color: "text-primary",
      bg: "bg-gradient-to-tr from-primary/10 to-purple-500/10 border border-primary/10",
      isNew: true,
      badgeText: t("home.shortcuts.newBadge"),
    },
  ]

  // Grouped Features Configuration (reused as-is)
  const featureGroups = [
    {
      title: t("home.featureGroups.careerTitle"),
      description: t("home.featureGroups.careerDesc"),
      icon: TrendingUp,
      color: "text-amber-600",
      items: [
        {
          label: t("home.featureGroups.scholarships"),
          icon: GraduationCap,
          path: "/explore/scholarships",
          iconColor: "text-emerald-600",
          bg: "bg-emerald-100 dark:bg-emerald-900/20",
        },
        {
          label: t("home.featureGroups.agencies"),
          icon: Plane,
          path: "/explore/agencies",
          iconColor: "text-sky-600",
          bg: "bg-sky-100 dark:bg-sky-900/20",
        },
        {
          label: t("home.featureGroups.worldwide"),
          icon: Globe,
          path: "/explore/international",
          iconColor: "text-indigo-600",
          bg: "bg-indigo-100 dark:bg-indigo-900/20",
        },
        {
          label: t("home.featureGroups.jobs"),
          icon: Ticket,
          path: "/explore/jobs",
          iconColor: "text-pink-600",
          bg: "bg-pink-100 dark:bg-pink-900/20",
        },
      ],
    },
    {
      title: t("home.featureGroups.healthTitle"),
      description: t("home.featureGroups.healthDesc"),
      icon: Activity,
      color: "text-rose-600",
      items: [
        {
          label: t("home.featureGroups.nutrition"),
          icon: Apple,
          path: "/explore/nutrition",
          iconColor: "text-lime-600",
          bg: "bg-lime-100 dark:bg-lime-900/20",
        },
        {
          label: t("home.featureGroups.clinics"),
          icon: Stethoscope,
          path: "/explore/clinics",
          iconColor: "text-teal-600",
          bg: "bg-teal-100 dark:bg-teal-900/20",
        },
        {
          label: t("home.featureGroups.gyms"),
          icon: Dumbbell,
          path: "/explore/gyms",
          iconColor: "text-red-600",
          bg: "bg-red-100 dark:bg-red-900/20",
        },
      ],
    },
    {
      title: t("home.featureGroups.servicesTitle"),
      description: t("home.featureGroups.servicesDesc"),
      icon: Star,
      color: "text-primary",
      items: [
        {
          label: t("home.featureGroups.photos"),
          icon: Camera,
          path: "/explore/photographers",
          iconColor: "text-purple-600",
          bg: "bg-purple-100 dark:bg-purple-900/20",
        },
        {
          label: t("home.featureGroups.driver"),
          icon: Car,
          path: "/explore/drivers",
          iconColor: "text-green-600",
          bg: "bg-green-100 dark:bg-green-900/20",
        },
        {
          label: t("home.featureGroups.kids"),
          icon: Baby,
          path: "/explore/kids",
          iconColor: "text-pink-600",
          bg: "bg-pink-100 dark:bg-pink-900/20",
        },
        {
          label: t("home.featureGroups.events"),
          icon: Calendar,
          path: "/explore/events",
          iconColor: "text-orange-600",
          bg: "bg-orange-100 dark:bg-orange-900/20",
        },
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-background pb-28 animate-in fade-in duration-500 relative">
      <BiometricEnrollModal />
      <Replay3DWizardDialog open={wizardOpen} onOpenChange={setWizardOpen} />

      {/* 1. Compact Header: Greeting + Avatar + Level + Global Controls (Language & Notifications) */}
      <div className="px-4 pt-4 pb-2 border-b border-border/30 bg-background/80 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="relative cursor-pointer shrink-0"
              onClick={() => navigate("/profile/me")}
            >
              <Avatar className="h-11 w-11 border-2 border-primary/20 hover:border-primary transition-colors shadow-sm">
                <AvatarImage src={displayAvatar} alt={displayName} />
                <AvatarFallback>{displayInitials}</AvatarFallback>
              </Avatar>
              <Badge
                className="absolute -bottom-1 -right-1 bg-gradient-to-r from-gold to-amber-600 border border-background px-1 py-0 text-[9px] font-bold shadow-sm"
                variant="secondary"
              >
                {t("home.level", { level: mockCurrentUser.level || 1 })}
              </Badge>
            </div>
            <div className="space-y-0.5 min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">
                {t("home.greeting", { name: firstName })}
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {profile?.sport
                  ? t("home.sportReady", { sport: profile.sport })
                  : t("home.gameReady")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <LanguageSelector variant="icon" align="end" />
            <NotificationMenu />
          </div>
        </div>
      </div>

      {/* 2. Single Stories Rail (elimina duplicação) */}
      <div className="border-b border-border/30 bg-background/95">
        <StoriesRail />
      </div>

      {/* 3. Demo Profiles Banner (reutilizado do Feed) */}
      <div className="px-4 pt-3 pb-1">
        <DemoProfilesBanner />
      </div>

      {/* 4. Social Feed First: Tabs (Todos / Social / Eventos) + Realtime Status + Post Cards */}
      <div className="px-4 py-2">
        <Tabs defaultValue="all" className="w-full">
          <div className="flex items-center justify-between gap-2 mb-3">
            <TabsList className="flex-1 grid grid-cols-3 h-9 bg-secondary/50 p-1">
              <TabsTrigger value="all" className="text-xs font-semibold">
                {t("feed.tabs.all")}
              </TabsTrigger>
              <TabsTrigger value="social" className="text-xs font-semibold">
                {t("feed.tabs.social")}
              </TabsTrigger>
              <TabsTrigger value="events" className="text-xs font-semibold">
                {t("feed.tabs.events")}
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-1.5 shrink-0">
              {isSyncing && realPosts.length > 0 && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-primary animate-ping"
                  title={t("feed.syncingBackground")}
                />
              )}
              {isLiveConnected && (
                <Badge
                  variant="outline"
                  className="h-7 px-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] font-bold flex items-center gap-1.5 shrink-0 animate-in fade-in"
                  title={t("feed.liveConnectedTitle")}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{t("feed.liveBadge")}</span>
                </Badge>
              )}
            </div>
          </div>

          {/* Feed Content */}
          <div className="space-y-4">
            <TabsContent
              value="all"
              className="space-y-5 m-0 animate-in fade-in slide-in-from-bottom-3 duration-300"
            >
              {loading && allPosts.length === 0 ? (
                <div className="space-y-4">
                  <PostCardSkeleton />
                  <PostCardSkeleton />
                  <PostCardSkeleton />
                </div>
              ) : (
                allPosts.map((post) => (
                  <div
                    id={`post-${post.id}`}
                    key={post.id}
                    className="rounded-2xl"
                  >
                    <PostCard
                      post={post}
                      onDeleted={(deletedId) => {
                        removeLocalPost(String(deletedId))
                      }}
                    />
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent
              value="social"
              className="space-y-5 m-0 animate-in fade-in slide-in-from-bottom-3 duration-300"
            >
              {loading && socialPosts.length === 0 ? (
                <div className="space-y-4">
                  <PostCardSkeleton />
                  <PostCardSkeleton />
                </div>
              ) : (
                socialPosts.map((post) => (
                  <div
                    id={`post-${post.id}`}
                    key={post.id}
                    className="rounded-2xl"
                  >
                    <PostCard
                      post={post}
                      onDeleted={(deletedId) => {
                        removeLocalPost(String(deletedId))
                      }}
                    />
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent
              value="events"
              className="space-y-5 m-0 animate-in fade-in slide-in-from-bottom-3 duration-300"
            >
              {eventPosts.length > 0 ? (
                eventPosts.map((post) => <PostCard key={post.id} post={post} />)
              ) : (
                <div className="text-center py-10 text-muted-foreground text-sm">
                  {t("feed.noEvents")}
                </div>
              )}
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* 5. Footer da Home: "Seu universo GoPlay" com Dashboard, Nostalgia, Atalhos e Grupos */}
      <section
        aria-label={t("home.universeTitle")}
        className="mt-10 pt-8 pb-4 border-t border-border/50 bg-gradient-to-b from-secondary/20 via-background to-background"
      >
        <div className="px-5">
          {/* Section Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-purple-600 flex items-center justify-center text-white shadow-sm">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
                  {t("home.universeTitle")}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {t("home.universeSubtitle")}
                </p>
              </div>
            </div>
          </div>

          {/* Tabs Dashboard / Nostalgia da Home Original — Preservadas Integralmente */}
          <Tabs defaultValue="dashboard" className="w-full">
            <div className="flex justify-center mb-6">
              <TabsList className="grid w-full grid-cols-2 bg-secondary/40 border border-border/50 h-11 p-1 shadow-sm rounded-xl">
                <TabsTrigger
                  value="dashboard"
                  className="font-semibold text-xs h-full rounded-lg"
                >
                  {t("home.tabs.dashboard")}
                </TabsTrigger>
                <TabsTrigger
                  value="nostalgia"
                  className="font-bold text-xs h-full rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary/10 data-[state=active]:to-gold/10 data-[state=active]:text-foreground relative overflow-hidden group"
                >
                  <span className="relative z-10 flex items-center gap-1.5 bg-clip-text text-transparent bg-gradient-to-r from-primary to-gold group-data-[state=active]:text-foreground">
                    <Sparkles className="w-3.5 h-3.5 text-gold" />
                    {t("home.tabs.nostalgia")}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-gold/5 opacity-0 group-data-[state=active]:opacity-100 transition-opacity" />
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="dashboard"
              className="space-y-6 animate-in slide-in-from-left-4 duration-300 m-0"
            >
              {/* Search Bar & Scan */}
              <div className="flex gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t("home.searchPlaceholder")}
                    className="pl-9 bg-secondary border-none rounded-xl shadow-inner"
                    onClick={() => navigate("/explore")}
                    readOnly
                  />
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-xl border-dashed border-2 shrink-0 hover:border-primary/50"
                  onClick={() => navigate("/explore")}
                  title="Scan / Explorar"
                >
                  <Scan className="h-5 w-5 text-muted-foreground" />
                </Button>
              </div>

              {/* Priority Shortcuts */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-6 mt-2">
                {shortcuts.map((shortcut, idx) => (
                  <button
                    key={idx}
                    onClick={() =>
                      shortcut.action
                        ? shortcut.action()
                        : navigate(shortcut.path)
                    }
                    className="flex flex-col items-center gap-1.5 group relative p-1 rounded-xl hover:bg-secondary/30 transition-colors"
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-sm group-hover:shadow-md group-hover:-translate-y-1 relative",
                        shortcut.bg,
                        shortcut.color,
                      )}
                    >
                      <shortcut.icon className="w-5 h-5" />
                      {shortcut.isNew && !shortcut.badgeText && (
                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary border-2 border-background"></span>
                        </span>
                      )}
                      {shortcut.badgeText && (
                        <span className="absolute -top-2 -right-2 bg-gradient-to-r from-primary to-purple-600 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full shadow-md border border-background whitespace-nowrap">
                          {shortcut.badgeText}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground transition-colors truncate w-full text-center">
                      {shortcut.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Widgets Row (Weather & Goals) */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <DepthContainer maxRotation={4}>
                  <WeatherWidget />
                </DepthContainer>
                <DepthContainer maxRotation={4}>
                  <GoalCard />
                </DepthContainer>
              </div>

              {/* Highlight Card - Next Activity */}
              <div className="mb-6">
                <div className="flex items-center justify-between px-1 mb-2">
                  <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    {t("home.nextActivity")}
                  </h3>
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => navigate("/profile/passport")}
                  >
                    {t("home.viewSchedule")}
                  </Button>
                </div>
                <DepthContainer maxRotation={3}>
                  <Card
                    className="border-none shadow-lg bg-gradient-to-br from-primary/90 to-purple-900 text-white overflow-hidden relative cursor-pointer group hover:shadow-xl transition-all h-full"
                    onClick={() => navigate("/profile/stats")}
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />

                    <CardHeader className="pb-2 relative z-10 translate-z-10">
                      <div className="flex justify-between items-center">
                        <Badge className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm shadow-md">
                          {t("home.confirmed")}
                        </Badge>
                        <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 transition-transform" />
                      </div>
                      <CardTitle className="text-xl mt-2 flex items-center gap-2 drop-shadow-md">
                        {nextMatch
                          ? nextMatch.teamName
                          : t("home.noMatchesScheduled")}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="relative z-10 translate-z-10">
                      {nextMatch ? (
                        <div className="flex items-center gap-4 text-sm text-white/90">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            <span>{nextMatch.time.split(",")[0]}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4" />
                            <span className="truncate max-w-[120px]">
                              {nextMatch.location}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-white/80">
                          {t("home.scheduleNextMatchDesc")}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </DepthContainer>
              </div>

              {/* AI Suite Rail */}
              <div className="mb-6">
                <AiToolsRail />
              </div>

              {/* Feature Groups Grid */}
              <div className="space-y-6">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-primary" />
                    {t("home.tabs.dashboard")}
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {featureGroups.map((group, groupIdx) => (
                    <DepthContainer key={groupIdx} maxRotation={2}>
                      <Card className="border-border/50 shadow-sm hover:shadow-md transition-all duration-300 h-full">
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-2 mb-1">
                            <div
                              className={cn(
                                "p-2 rounded-lg bg-secondary shadow-inner",
                                group.color,
                              )}
                            >
                              <group.icon className="w-4 h-4" />
                            </div>
                            <CardTitle className="text-base font-bold">
                              {group.title}
                            </CardTitle>
                          </div>
                          <CardDescription className="text-xs">
                            {group.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-2">
                            {group.items.map((item, idx) => (
                              <button
                                key={idx}
                                onClick={() => navigate(item.path)}
                                className="flex flex-col items-center gap-2 p-2 rounded-xl hover:bg-secondary/50 transition-colors group/item"
                              >
                                <div
                                  className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center transition-transform group-hover/item:scale-110 shadow-sm",
                                    item.bg,
                                    item.iconColor,
                                  )}
                                >
                                  <item.icon className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-medium text-center leading-tight">
                                  {item.label}
                                </span>
                              </button>
                            ))}
                          </div>
                          <Button
                            variant="ghost"
                            className="w-full mt-2 text-xs h-8 text-muted-foreground hover:text-primary"
                            onClick={() => navigate("/explore")}
                          >
                            {t("home.viewFullCategory")}
                            <ChevronRight className="w-3 h-3 ml-1" />
                          </Button>
                        </CardContent>
                      </Card>
                    </DepthContainer>
                  ))}
                </div>

                {/* Quick Access to Full Explore */}
                <div className="pt-2">
                  <Button
                    variant="outline"
                    className="w-full h-12 rounded-xl border-dashed border-2 hover:bg-secondary/50 hover:border-primary/50 group shadow-sm hover:shadow-md transition-all"
                    onClick={() => navigate("/explore")}
                  >
                    <Search className="w-4 h-4 mr-2 group-hover:text-primary transition-colors" />
                    <span className="font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                      {t("home.exploreAllPrompt")}
                    </span>
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="nostalgia"
              className="h-[600px] animate-in slide-in-from-right-4 duration-300 m-0"
            >
              <NostalgiaStudio />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Floating Action Button for post creation (reused as-is) */}
      <CreatePostFab onPostCreated={refreshFeed} />
    </div>
  )
}
