import { mockCurrentUser, mockPosts, type MusicTrack } from "@/lib/data"
import { ProfilePostsSection } from "@/components/profile/ProfilePostsSection"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  ProfileActionButton,
  ProfileFollowButton,
  ProfileMessageButton,
  ProfileRankingButton,
  ProfileStatButton,
  ProfilePassportButton,
  ProfileEvolutionButton,
  ProfileTimeCapsuleButton,
  ProfileTimelineButton,
  ProfileBotTruthButton,
  ProfileAiAvatarButton,
  ProfileReferralBannerButton,
  ProfileStoreCardButton,
  ProfileFinancialStatementRow,
} from "@/components/profile/ProfileActionButton"
import {
  MapPin,
  Grid,
  Video,
  PlayCircle,
  Trophy,
  BarChart2,
  Users,
  FileText,
  ShoppingBag,
  Music,
  Edit2,
  Eye,
  History,
  Sparkles,
  IdCard,
  Gift,
  Package,
  Play,
  Share2,
  Palette,
  TrendingUp,
  ImageOff,
  UserPlus,
  MessageCircle,
  Bot,
  Info,
  Waves,
  ChevronRight,
  Zap,
  Store,
  Calendar,
  Clock,
  Lock,
  Crown,
  Wand2,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MusicSelector } from "@/components/MusicSelector"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { ShareDialog } from "@/components/ShareDialog"
import { AppIcon } from "@/components/AppIcon"
import { useRetrospectiveStore } from "@/stores/useRetrospectiveStore"
import { RetrospectiveThemeSelector } from "@/components/RetrospectiveThemeSelector"
import { cn } from "@/lib/utils"
import { PostDetailDialog } from "@/components/PostDetailDialog"
import { AthleteAura } from "@/components/AthleteAura"
import { getAuraConfig } from "@/lib/aura-utils"
import { AuraLegend } from "@/components/AuraLegend"
import { EcoHumanoWaves } from "@/components/EcoHumanoWaves"
import { EcoLegend } from "@/components/EcoLegend"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { getSportCoverImage } from "@/lib/sport-utils"
import { DepthContainer } from "@/components/DepthContainer"
import {
  Camera,
  Award,
  Target,
  CheckCircle2,
  ShieldAlert,
  UserX,
  MoreVertical,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ReportDialog } from "@/components/moderation/ReportDialog"
import { BlockDialog } from "@/components/moderation/BlockDialog"
import { moderationService } from "@/services/moderation"
import { EditCoverDialog } from "@/components/profile/EditCoverDialog"
import { NostalgiaFilter } from "@/components/NostalgiaFilter"
import { useReplayStore } from "@/stores/useReplayStore"
import { usePrivacyStore } from "@/stores/usePrivacyStore"
import { PaymentDialog } from "@/components/PaymentDialog"
import { GhostEmojiIcon } from "@/components/GhostEmojiIcon"
import { LinkedInProfileViewsCard } from "@/components/LinkedInProfileViewsCard"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useMemorySimulation } from "@/hooks/useMemorySimulation"
import { EditProfileDialog } from "@/components/profile/EditProfileDialog"
import { connectionService } from "@/services/connections"
import { ConnectionsListDialog } from "@/components/profile/ConnectionsListDialog"
import { ProUnlockSection } from "@/components/profile/ProUnlockSection"
import { AthleteProSettings } from "@/components/profile/AthleteProSettings"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"
import { UserCheck, Loader2, Plus } from "lucide-react"
import {
  athleteStatsService,
  AthleteStatsSummary,
} from "@/services/athlete-stats"

export default function AthleteView({
  user: initialUser = mockCurrentUser,
  isMe = true,
}: {
  user?: any
  isMe?: boolean
}) {
  const navigate = useNavigate()
  const { user: authUser } = useAuth()
  const { t } = useT()
  const [activeTab, setActiveTab] = useState("gallery")
  const [user, setUser] = useState(initialUser)

  // Keep internal user in sync with incoming prop updates (e.g. async Supabase fetch in Profile.tsx)
  useEffect(() => {
    setUser(initialUser)
  }, [initialUser])
  const [isMusicSelectorOpen, setIsMusicSelectorOpen] = useState(false)
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false)
  const [isThemeSelectorOpen, setIsThemeSelectorOpen] = useState(false)
  const [isAuraLegendOpen, setIsAuraLegendOpen] = useState(false)
  const [isEcoLegendOpen, setIsEcoLegendOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isEditCoverOpen, setIsEditCoverOpen] = useState(false)

  // Real connection state
  const [isFollowing, setIsFollowing] = useState(false)
  const [followingLoading, setFollowingLoading] = useState(false)
  const [realFollowersCount, setRealFollowersCount] = useState<number>(0)
  const [realFollowingCount, setRealFollowingCount] = useState<number>(0)
  const [connectionsDialog, setConnectionsDialog] = useState<{
    open: boolean
    mode: "followers" | "following"
  }>({ open: false, mode: "followers" })

  // Real Athlete Stats State from Supabase
  const [realStats, setRealStats] = useState<AthleteStatsSummary | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)

  // Moderation state
  const { user: currentAuthUser } = useAuth()
  const [reportOpen, setReportOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)
  const [isBlockedByMe, setIsBlockedByMe] = useState(false)
  const [isBlockingMe, setIsBlockingMe] = useState(false)
  const [checkingBlock, setCheckingBlock] = useState(false)

  useEffect(() => {
    if (!isMe && currentAuthUser?.id && user?.id) {
      setCheckingBlock(true)
      moderationService
        .checkMutualBlock(currentAuthUser.id, String(user.id))
        .then((res) => {
          setIsBlockedByMe(res.isBlockedByMe)
          setIsBlockingMe(res.isBlockingMe)
        })
        .finally(() => setCheckingBlock(false))
    }
  }, [isMe, currentAuthUser?.id, user?.id])

  const isSupabaseProfile =
    typeof user.id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      user.id,
    )

  useEffect(() => {
    if (isSupabaseProfile && user.id) {
      connectionService.getCounts(user.id).then((counts) => {
        setRealFollowersCount(counts.followers)
        setRealFollowingCount(counts.following)
      })

      if (authUser?.id && !isMe) {
        connectionService.isFollowing(authUser.id, user.id).then((status) => {
          setIsFollowing(status)
        })
      }

      // Fetch real athlete stats strictly from Supabase
      // Se isMe = true, busca dados próprios (ou RPC); se outro atleta, usa RPC pública segura
      setStatsLoading(true)
      const fetchPromise = isMe
        ? athleteStatsService.getOwnStats(user.id)
        : athleteStatsService.getPublicStats(user.id)

      fetchPromise
        .then((res) => {
          setRealStats(res.summary)
        })
        .finally(() => {
          setStatsLoading(false)
        })
    } else {
      setRealStats(null)
    }
  }, [user.id, authUser?.id, isMe, isSupabaseProfile])

  const handleToggleFollow = async () => {
    if (!authUser?.id) {
      toast.error("Faça login para seguir outros perfis.")
      return
    }
    if (!isSupabaseProfile) {
      setIsFollowing(!isFollowing)
      return
    }

    setFollowingLoading(true)
    if (isFollowing) {
      const { success, error } = await connectionService.unfollow(
        authUser.id,
        user.id,
      )
      setFollowingLoading(false)
      if (error) {
        toast.error("Erro ao deixar de seguir.")
        return
      }
      setIsFollowing(false)
      setRealFollowersCount((prev) => Math.max(0, prev - 1))
      toast.success(`Você deixou de seguir ${user.name}.`)
    } else {
      const { success, error } = await connectionService.follow(
        authUser.id,
        user.id,
      )
      setFollowingLoading(false)
      if (error) {
        toast.error(error.message || "Erro ao seguir.")
        return
      }
      setIsFollowing(true)
      setRealFollowersCount((prev) => prev + 1)
      toast.success(`Você agora segue ${user.name}!`)
    }
  }

  useEffect(() => {
    setUser(initialUser)
  }, [initialUser])

  // Post Detail State
  const [selectedPost, setSelectedPost] = useState<any>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const { getTheme } = useRetrospectiveStore()
  const { replays } = useReplayStore()
  const { isInvisibleMode, isPremium, toggleInvisibleMode, upgradeToPremium } =
    usePrivacyStore()
  const { simulateMemory } = useMemorySimulation()

  const currentTheme = getTheme()
  const auraConfig = getAuraConfig(user)

  // Simulated Tracking Suppression Logic
  useEffect(() => {
    if (!isMe) {
      if (isInvisibleMode) {
        console.log(
          `[Invisible Mode] Visit tracking suppressed for profile: ${user.id}`,
        )
      } else {
        console.log(
          `[Tracker] Broadcasting VIP presence to profile: ${user.id}`,
        )
      }
    }
  }, [isMe, user.id, isInvisibleMode])

  const userPosts = mockPosts
  const customCoverUrl =
    user.rawProfile?.cover_url || (user as any).cover_url || null
  const customCoverType =
    user.rawProfile?.cover_type || (user as any).cover_type || "image"
  const coverPosX = user.rawProfile?.cover_position_x ?? 50
  const coverPosY = user.rawProfile?.cover_position_y ?? 50
  const coverZoom = user.rawProfile?.cover_zoom ?? 1
  const defaultSportCover = getSportCoverImage(user?.sport)
  const activeCover = customCoverUrl || defaultSportCover

  const handleMusicSelect = (track: MusicTrack) => {
    if (!user) return
    setUser({ ...user, favoriteSong: track })
    toast.success("Música do perfil atualizada!", {
      description: `${track.title} - ${track.artist}`,
      icon: <Music className="h-4 w-4 text-primary" />,
    })
  }

  const handlePostClick = (post: any) => {
    setSelectedPost(post)
    setIsDetailOpen(true)
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in relative">
      {/* Cinematic Profile Background Contextual Aura */}
      {auraConfig?.type && auraConfig.type !== "none" && (
        <div
          className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
          style={{ height: "600px" }}
        >
          <div
            className="absolute top-0 inset-x-0 h-full opacity-10 mix-blend-screen transition-colors duration-1000"
            style={{
              background: `radial-gradient(circle at 50% 30%, ${auraConfig.colorEnd}, transparent 70%)`,
            }}
          />
          <div
            className="absolute top-0 inset-x-0 h-full opacity-5 mix-blend-plus-lighter animate-pulse transition-colors duration-1000"
            style={{
              background: `radial-gradient(circle at 50% 20%, ${auraConfig.colorStart}, transparent 60%)`,
            }}
          />
        </div>
      )}

      {/* High-Quality Sport Cover Image or Video Loop with Framed Persisted Position & Zoom */}
      <div className="h-64 bg-muted relative overflow-hidden group z-10 select-none">
        {customCoverUrl && customCoverType === "video" ? (
          <video
            src={customCoverUrl}
            className="w-full h-full object-cover opacity-90"
            style={{
              transform: `scale(${coverZoom})`,
              objectPosition: `${coverPosX}% ${coverPosY}%`,
            }}
            autoPlay
            loop
            muted
            playsInline
          />
        ) : (
          <img
            src={activeCover}
            alt={`Cover for ${user.sport || "Athlete"}`}
            className="w-full h-full object-cover opacity-90 transition-transform duration-700"
            style={{
              transform: `scale(${coverZoom})`,
              objectPosition: `${coverPosX}% ${coverPosY}%`,
            }}
            onError={(e) => {
              e.currentTarget.src =
                "https://img.usecurling.com/p/800/400?q=abstract%20gradient&color=blue"
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

        {user.sport && (
          <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-white/10 shadow-lg">
            {user.sport}
          </div>
        )}

        {/* Edit Cover Action Button (Owner only) */}
        {isMe && (
          <Button
            size="sm"
            variant="secondary"
            className="absolute top-4 left-4 bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/20 text-xs font-semibold shadow-lg gap-1.5 h-8 transition-transform active:scale-95"
            onClick={() => setIsEditCoverOpen(true)}
          >
            <Camera className="w-3.5 h-3.5 text-gold" />
            <span>{t("profile.editCover")}</span>
          </Button>
        )}
      </div>

      <div className="px-4 relative -mt-16 mb-4 z-10">
        <div className="flex justify-between items-end mb-4">
          <div className="relative">
            <EcoHumanoWaves
              profile={user}
              className="scale-150 opacity-80 -z-10"
            />
            <AthleteAura profile={user} size="xl" showLabel className="-ml-1">
              <Avatar className="h-28 w-28 border-4 border-background shadow-xl relative z-20">
                <AvatarImage src={user.avatar} className="object-cover" />
                <AvatarFallback>{user.name?.[0] || "U"}</AvatarFallback>
              </Avatar>
            </AthleteAura>
          </div>

          <div className="flex gap-2 mb-3 items-center">
            {isMe ? (
              <>
                <ProfileActionButton
                  variant="secondary"
                  size="sm"
                  icon={<Edit2 className="h-3.5 w-3.5 text-primary" />}
                  className="bg-background/80 backdrop-blur-sm shadow-sm hover:bg-background border-primary/20"
                  onClick={() => setIsEditDialogOpen(true)}
                >
                  {t("profile.editProfile")}
                </ProfileActionButton>
                <ProfileMessageButton
                  label="Mensagens"
                  onClick={() => navigate("/messages")}
                />
              </>
            ) : (
              <div className="flex items-center gap-2">
                {isBlockedByMe ? (
                  <ProfileActionButton
                    size="sm"
                    variant="secondary"
                    icon={<UserX className="h-3.5 w-3.5 text-destructive" />}
                    className="border-destructive/40 text-destructive bg-destructive/5 hover:bg-destructive/10"
                    onClick={() => setBlockOpen(true)}
                  >
                    {t("profile.blocked")}
                  </ProfileActionButton>
                ) : isBlockingMe ? (
                  <Badge
                    variant="secondary"
                    className="text-xs text-muted-foreground"
                  >
                    {t("profile.profileUnavailable")}
                  </Badge>
                ) : (
                  <>
                    <ProfileFollowButton
                      isFollowing={isFollowing}
                      followLabel={t("profile.follow")}
                      followingLabel={t("profile.following")}
                      loading={followingLoading}
                      onClick={handleToggleFollow}
                    />
                    <ProfileMessageButton
                      label="Mensagem"
                      onClick={() => {
                        if (!authUser?.id) {
                          toast.info("Faça login para iniciar uma conversa.", {
                            description: "Redirecionando para login...",
                          })
                          navigate(
                            `/login?redirect=${encodeURIComponent(`/messages/user-${user.id}`)}`,
                          )
                          return
                        }
                        navigate(`/messages/user-${user.id}`)
                      }}
                    />
                  </>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={() => setIsShareDialogOpen(true)}
                      className="cursor-pointer"
                    >
                      {t("profile.shareProfile")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setReportOpen(true)}
                      className="text-destructive focus:text-destructive gap-2 cursor-pointer"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      {t("profile.reportAthlete")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setBlockOpen(true)}
                      className="text-destructive focus:text-destructive gap-2 cursor-pointer"
                    >
                      <UserX className="h-4 w-4" />
                      {isBlockedByMe
                        ? t("profile.unblockProfile")
                        : t("profile.blockProfile")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>

        {/* Identity Section */}
        <div className="mb-6">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold flex items-center gap-2 tracking-tight">
              {user.name}
              {user.level && (
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-gold text-black px-1.5 py-0 border-none font-bold uppercase tracking-wider shadow-sm"
                >
                  LVL {user.level}
                </Badge>
              )}
            </h1>
            <button
              onClick={() => setIsAuraLegendOpen(true)}
              className="text-muted-foreground hover:text-primary transition-colors p-1"
              aria-label="Legenda da Aura"
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsEcoLegendOpen(true)}
              className="text-muted-foreground hover:text-emerald-500 transition-colors p-1"
              aria-label="Eco Humano"
            >
              <Waves className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-muted-foreground font-medium mb-1">
            {user.role} • {user.position}
          </p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
            <MapPin className="h-3 w-3" /> {user.location}
          </div>

          <div className="flex items-center justify-between bg-secondary/20 p-3 rounded-xl border border-border/50 mb-5 backdrop-blur-sm">
            <div
              className="flex flex-col items-center flex-1 border-r border-border/50 cursor-pointer hover:bg-secondary/30 py-1 rounded transition-colors"
              onClick={() => {
                if (isSupabaseProfile) {
                  setConnectionsDialog({ open: true, mode: "followers" })
                }
              }}
            >
              <span className="font-bold text-lg leading-none">
                {isSupabaseProfile ? realFollowersCount : user.followers || 0}
              </span>
              <span className="text-muted-foreground text-[10px] uppercase tracking-wider mt-1 flex items-center gap-0.5">
                {t("profile.followersCount")}
              </span>
            </div>
            <div
              className="flex flex-col items-center flex-1 border-r border-border/50 cursor-pointer hover:bg-secondary/30 py-1 rounded transition-colors"
              onClick={() => {
                if (isSupabaseProfile) {
                  setConnectionsDialog({ open: true, mode: "following" })
                }
              }}
            >
              <span className="font-bold text-lg leading-none">
                {isSupabaseProfile ? realFollowingCount : user.following || 0}
              </span>
              <span className="text-muted-foreground text-[10px] uppercase tracking-wider mt-1 flex items-center gap-0.5">
                {t("profile.followingCount")}
              </span>
            </div>
            {/* Real Stats Grid from Supabase - Nunca inventa números */}
            {isSupabaseProfile && realStats && realStats.seasonsCount > 0 ? (
              <>
                <div
                  className="flex flex-col items-center flex-1 border-r border-border/50 cursor-pointer hover:bg-secondary/30 py-1 rounded transition-colors"
                  onClick={() =>
                    navigate(
                      isMe
                        ? "/profile/stats"
                        : `/profile/stats?userId=${user.id}`,
                    )
                  }
                  title="Estatísticas informadas pelo atleta"
                >
                  <span className="font-bold text-lg leading-none text-foreground">
                    {realStats.totalMatches}
                  </span>
                  <span className="text-muted-foreground text-[10px] uppercase tracking-wider mt-1">
                    {t("profile.matchesCount")}
                  </span>
                </div>
                <div
                  className="flex flex-col items-center flex-1 cursor-pointer hover:bg-secondary/30 py-1 rounded transition-colors"
                  onClick={() =>
                    navigate(
                      isMe
                        ? "/profile/stats"
                        : `/profile/stats?userId=${user.id}`,
                    )
                  }
                  title="Estatísticas informadas pelo atleta"
                >
                  <span className="font-bold text-lg leading-none text-gold">
                    {realStats.totalMvp}
                  </span>
                  <span className="text-muted-foreground text-[10px] uppercase tracking-wider mt-1 text-gold/80">
                    {t("profile.mvpsCount")}
                  </span>
                </div>
              </>
            ) : null}
          </div>

          {/* Estado de estatísticas para atletas Supabase */}
          {isSupabaseProfile && (
            <div className="mb-4">
              {statsLoading ? null : realStats && realStats.seasonsCount > 0 ? (
                <div className="flex items-center justify-between text-[11px] text-muted-foreground bg-purple-950/20 px-3 py-1.5 rounded-xl border border-purple-500/20">
                  <span className="font-medium text-purple-200">
                    Estatísticas informadas pelo atleta (
                    {realStats.seasonsCount}{" "}
                    {realStats.seasonsCount === 1 ? "temporada" : "temporadas"})
                  </span>
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-[11px] text-gold hover:underline font-bold"
                    onClick={() =>
                      navigate(
                        isMe
                          ? "/profile/stats"
                          : `/profile/stats?userId=${user.id}`,
                      )
                    }
                  >
                    Ver detalhes
                  </Button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-secondary/15 border border-border/40 text-center space-y-1.5">
                  <p className="text-xs text-muted-foreground">
                    Ainda não há estatísticas cadastradas.
                  </p>
                  {isMe && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-lg h-7 text-xs font-semibold gap-1 border-purple-500/30 text-purple-300 hover:bg-purple-900/20"
                      onClick={() => navigate("/profile/stats")}
                    >
                      <Plus className="w-3 h-3" />
                      <span>Adicionar Estatísticas</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          <p className="text-sm leading-relaxed mb-4 text-foreground/90">
            {user.bio}
          </p>

          {/* Real athlete specific fields: only rendered directly for profile owner (isMe) */}
          {isMe &&
            (user.rawProfile?.previous_clubs ||
              user.rawProfile?.sports_goals ||
              user.rawProfile?.experience) && (
              <div className="space-y-2 mb-4 bg-secondary/10 p-3 rounded-xl border border-border/40 text-xs">
                {user.rawProfile?.previous_clubs && (
                  <div className="flex items-start gap-2">
                    <Award className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                        {t("profile.previousClubs")}
                      </span>
                      <span className="text-foreground">
                        {user.rawProfile.previous_clubs}
                      </span>
                    </div>
                  </div>
                )}
                {user.rawProfile?.sports_goals && (
                  <div className="flex items-start gap-2 pt-1 border-t border-border/30">
                    <Target className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                        {t("profile.sportsGoals")}
                      </span>
                      <span className="text-foreground">
                        {user.rawProfile.sports_goals}
                      </span>
                    </div>
                  </div>
                )}
                {user.rawProfile?.experience && (
                  <div className="flex items-start gap-2 pt-1 border-t border-border/30">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                        {t("profile.experience")}
                      </span>
                      <span className="text-foreground">
                        {user.rawProfile.experience}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* Professional Features Section: for clubs/coaches viewing this athlete */}
          {!isMe && isSupabaseProfile && (
            <ProUnlockSection
              athleteId={String(user.id)}
              athleteName={user.name || "Atleta"}
            />
          )}

          {/* Athlete Settings Section: toggle & authorized accessors (for profile owner only) */}
          {isMe && isSupabaseProfile && (
            <AthleteProSettings
              athleteId={String(user.id)}
              initialProEnabled={Boolean(user.rawProfile?.pro_info_enabled)}
              onToggleChange={(enabled) => {
                setUser((prev: any) => ({
                  ...prev,
                  rawProfile: {
                    ...(prev.rawProfile || {}),
                    pro_info_enabled: enabled,
                  },
                }))
              }}
            />
          )}

          <div className="mb-6">
            {user.favoriteSong ? (
              <div className="bg-secondary/30 rounded-lg p-2 flex items-center gap-3 border border-border/50 hover:bg-secondary/40 transition-colors">
                <div className="h-10 w-10 bg-black rounded-md overflow-hidden relative shrink-0">
                  <img
                    src={user.favoriteSong.cover}
                    alt="Album"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://img.usecurling.com/p/200/200?q=music%20note"
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <Music className="h-4 w-4 text-white" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-0.5 flex items-center gap-1">
                    {t("profile.athleteSong")}
                  </p>
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-semibold truncate">
                      {user.favoriteSong.title}
                    </p>
                    <span className="text-xs text-muted-foreground truncate">
                      • {user.favoriteSong.artist}
                    </span>
                  </div>
                </div>
                {isMe && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => setIsMusicSelectorOpen(true)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ) : (
              isMe && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed text-muted-foreground hover:text-primary"
                  onClick={() => setIsMusicSelectorOpen(true)}
                >
                  <Music className="h-4 w-4 mr-2" />{" "}
                  {t("profile.addAthleteSong")}
                </Button>
              )
            )}
          </div>
        </div>

        {/* Retrospective Banner */}
        {isMe && (
          <div
            onClick={() => navigate("/retrospective")}
            className="mb-6 relative group cursor-pointer overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02] border border-white/10"
            style={currentTheme.customVars as React.CSSProperties}
          >
            <div
              className={cn(
                "absolute inset-0 animate-gradient-xy transition-all duration-500",
                currentTheme.cardGradient,
              )}
            />
            <div
              className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay"
              style={{
                backgroundImage:
                  "url('https://img.usecurling.com/p/600/300?q=stars%20space&color=black')",
              }}
            />
            <div
              className={cn(
                "absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl animate-pulse transition-all duration-500",
                currentTheme.glow,
              )}
            />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-primary/40 rounded-full blur-3xl" />
            <div className="relative p-5 z-10 flex items-center justify-between">
              <div className="flex-1 pr-4">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className={cn(
                      "backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1 transition-all duration-500",
                      "bg-white/10 border-white/20",
                      currentTheme.accentText,
                    )}
                  >
                    <Sparkles className="h-3 w-3 animate-pulse" />
                    Wrapped 2024
                  </div>
                </div>
                <h3 className="text-white font-black text-xl italic tracking-tight drop-shadow-lg leading-none mb-1">
                  SUA{" "}
                  <span
                    className={cn(
                      "transition-colors duration-500",
                      currentTheme.accentText,
                    )}
                  >
                    RETROSPECTIVA
                  </span>
                </h3>
                <p className="text-white/80 text-xs font-medium opacity-90">
                  Assista agora aos seus melhores momentos!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10 transition-colors z-20 hover:scale-105"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsThemeSelectorOpen(true)
                  }}
                >
                  <Palette className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/10 transition-colors z-20 hover:scale-105"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsShareDialogOpen(true)
                  }}
                >
                  <Share2 className="h-4 w-4" />
                </Button>
                <div
                  className={cn(
                    "h-11 w-11 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-all duration-500 border-2 border-white/20",
                    currentTheme.cardGradient,
                  )}
                >
                  <Play className="h-4 w-4 text-white fill-white ml-0.5" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LinkedIn-style "Quem Viu Seu Perfil" Card */}
        {isMe && (
          <div className="mb-8">
            <LinkedInProfileViewsCard />
          </div>
        )}

        {/* Improved Menu Hierarchy */}
        {isMe ? (
          <div className="space-y-6 mb-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Trophy className="h-4 w-4 text-gold" />
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("profile.performanceCareer")}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <ProfileStatButton
                  title={t("profile.stats")}
                  subtitle="Estatísticas informadas pelo atleta"
                  onClick={() => navigate("/profile/stats")}
                />
                <ProfileRankingButton
                  title={t("profile.ranking")}
                  subtitle={t("profile.rankingDesc")}
                  onClick={() => navigate("/ranking")}
                />
                <ProfilePassportButton
                  title={t("profile.passport")}
                  subtitle={t("profile.passportDesc")}
                  onClick={() => navigate(`/passport/${user.id}`)}
                />
                <ProfileEvolutionButton
                  title={t("profile.evolutionMode")}
                  subtitle={t("profile.evolutionDesc")}
                  onClick={() => navigate("/profile/evolution")}
                />
              </div>

              <ProfileTimeCapsuleButton
                title={t("profile.timeCapsule")}
                badgeText="NOVO"
                onClick={() => navigate("/timecapsule")}
              />

              <ProfileTimelineButton
                title={t("profile.timeline")}
                subtitle="Histórico e marcos do atleta"
                onClick={() => navigate("/profile/timeline")}
              />
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Zap className="h-4 w-4 text-purple-500" />
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("profile.aiSection")}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <ProfileBotTruthButton
                  title={t("profile.botTruth")}
                  subtitle={t("profile.botTruthDesc")}
                  onClick={() => navigate("/ai/bot-da-verdade")}
                />
                <ProfileAiAvatarButton
                  title={t("profile.aiAvatar")}
                  subtitle={t("profile.aiAvatarDesc")}
                  onClick={() => navigate("/ai/avatar")}
                />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Store className="h-4 w-4 text-gold" />
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("profile.storeBenefits")}
                </h3>
              </div>

              {/* 1. Banner largo Indicar Amigos — Destaque hero com Roxo Serenity + Dourado Soft e badge '+260 pts' */}
              <ProfileReferralBannerButton
                title={t("profile.referFriends")}
                subtitle="Convide seus amigos para o Goplay"
                badgeText="+260 pts"
                onClick={() => navigate("/profile/referral")}
              />

              {/* 2 & 3. Cartões Loja Goplay e Meus Pedidos lado a lado com identidade orgânica e luz zenital */}
              <div className="grid grid-cols-2 gap-3">
                <ProfileStoreCardButton
                  title={t("profile.goplayStore")}
                  subtitle="Itens e produtos"
                  icon={ShoppingBag}
                  iconVariant="purple"
                  onClick={() => navigate("/marketplace")}
                />
                <ProfileStoreCardButton
                  title={t("profile.myOrders")}
                  subtitle="Histórico e status"
                  icon={Package}
                  iconVariant="gold"
                  onClick={() => navigate("/marketplace/orders")}
                />
              </div>

              {/* 4. Linha Extrato Financeiro com chevron elegante, área de toque generosa e respiração ao toque */}
              <ProfileFinancialStatementRow
                title={t("profile.financialStatement")}
                subtitle="Movimentações e saldo da conta"
                onClick={() => navigate("/profile/financial-statement")}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 mb-6">
            <ProfileStatButton
              title={t("profile.stats")}
              subtitle="Estatísticas informadas pelo atleta"
              onClick={() => navigate(`/profile/stats?userId=${user.id}`)}
            />
            <ProfileRankingButton
              title={t("profile.ranking")}
              subtitle={t("profile.rankingDesc")}
              onClick={() => navigate("/ranking")}
            />
          </div>
        )}

        <Tabs
          defaultValue="gallery"
          className="w-full"
          onValueChange={setActiveTab}
        >
          <TabsList className="w-full flex overflow-x-auto bg-transparent border-b rounded-none h-12 p-0 scrollbar-hide justify-start">
            <TabsTrigger
              value="gallery"
              className="flex-1 min-w-max px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-amber-400 data-[state=active]:text-amber-300 data-[state=active]:bg-transparent font-semibold"
            >
              <Sparkles className="h-4 w-4 mr-2 text-amber-400 animate-pulse" />{" "}
              {t("profile.tabsGallery") || "Galeria"}
            </TabsTrigger>
            <TabsTrigger
              value="posts"
              className="flex-1 min-w-max px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              <Grid className="h-4 w-4 mr-2" /> {t("profile.tabsPosts")}
            </TabsTrigger>
            <TabsTrigger
              value="media"
              className="flex-1 min-w-max px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              <Video className="h-4 w-4 mr-2" /> {t("profile.tabsMedia")}
            </TabsTrigger>
            <TabsTrigger
              value="replays"
              className="flex-1 min-w-max px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              <PlayCircle className="h-4 w-4 mr-2" /> {t("profile.tabsReplays")}
            </TabsTrigger>
            <TabsTrigger
              value="tagged"
              className="flex-1 min-w-max px-4 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent"
            >
              <Users className="h-4 w-4 mr-2" /> {t("profile.tabsTagged")}
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="gallery"
            className="mt-4 animate-in slide-in-from-bottom-2 duration-500"
          >
            <ProfilePostsSection
              userId={user.id}
              isMe={isMe}
              userName={user.name}
              userAvatar={user.avatar}
              userSport={user.sport}
              userPosition={user.position}
              initialViewMode="gallery"
            />
          </TabsContent>

          <TabsContent
            value="posts"
            className="mt-4 animate-in slide-in-from-bottom-2 duration-500"
          >
            <ProfilePostsSection
              userId={user.id}
              isMe={isMe}
              userName={user.name}
              userAvatar={user.avatar}
              userSport={user.sport}
              userPosition={user.position}
              initialViewMode="feed"
            />
          </TabsContent>

          <TabsContent
            value="media"
            className="mt-4 animate-in slide-in-from-bottom-2 duration-500"
          >
            <div className="grid grid-cols-3 gap-1">
              {userPosts
                .filter((p) => p.type === "video")
                .map((post) => (
                  <DepthContainer
                    key={post.id}
                    className="aspect-[4/5] bg-muted relative overflow-hidden cursor-pointer group rounded-sm"
                    maxRotation={5}
                  >
                    <div
                      onClick={() => handlePostClick(post)}
                      className="w-full h-full relative"
                    >
                      <img
                        src={post.media?.[0]}
                        alt="Video Thumbnail"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        onError={(e) => {
                          e.currentTarget.src =
                            "https://img.usecurling.com/p/300/300?q=abstract&color=black"
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />

                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/40 shadow-lg group-hover:scale-110 transition-transform duration-300">
                          <Play className="h-4 w-4 text-white fill-white ml-0.5" />
                        </div>
                      </div>

                      <div className="absolute bottom-2 right-2 text-[10px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-sm">
                        {post.videoDuration}
                      </div>

                      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs font-medium drop-shadow-md">
                        <Play className="h-3 w-3 fill-white" />
                        {(post as any).totalViews || "1.2k"}
                      </div>
                    </div>
                  </DepthContainer>
                ))}
              {userPosts.filter((p) => p.type === "video").length === 0 && (
                <div className="col-span-3 flex flex-col items-center justify-center py-10 text-muted-foreground">
                  <Video className="h-10 w-10 mb-2 opacity-20" />
                  <p>Nenhum vídeo ainda</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent
            value="replays"
            className="mt-4 animate-in slide-in-from-bottom-2 duration-500"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {replays.map((replay) => (
                <DepthContainer
                  key={replay.id}
                  className="aspect-[16/9] bg-muted relative overflow-hidden cursor-pointer group rounded-xl"
                  maxRotation={5}
                >
                  <div
                    onClick={() => navigate(`/explore/replay/${replay.id}`)}
                    className="w-full h-full relative block"
                  >
                    <img
                      src={replay.image}
                      alt={replay.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      <Badge
                        variant="secondary"
                        className="bg-black/60 text-white border-0 text-[10px] px-2 py-0.5 backdrop-blur-sm"
                      >
                        REPLAY
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 flex flex-col">
                      <span className="text-white text-sm font-bold truncate">
                        {replay.title}
                      </span>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-white/70 text-xs flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {replay.date}
                        </span>
                        <span className="text-white/70 text-xs font-mono bg-black/40 px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {replay.duration}
                        </span>
                      </div>
                    </div>
                  </div>
                </DepthContainer>
              ))}
              {replays.length === 0 && (
                <div className="col-span-1 sm:col-span-2 md:col-span-3 flex flex-col items-center justify-center py-12 text-muted-foreground border-2 border-dashed rounded-xl border-border/50 bg-secondary/10">
                  <PlayCircle className="h-12 w-12 mb-3 opacity-20" />
                  <p className="font-medium">Nenhum replay disponível ainda</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    As transmissões ao vivo salvas aparecerão aqui.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent
            value="tagged"
            className="mt-4 animate-in slide-in-from-bottom-2 duration-500"
          >
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Users className="h-10 w-10 mb-2 opacity-20" />
              <p>Nenhuma marcação</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Admin Demo Tools */}
      {isMe && (
        <div className="px-4 mt-8 mb-4">
          <Card className="border-dashed border-primary/30 bg-primary/5 shadow-none">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
                  <Wand2 className="h-4 w-4" /> Admin Demo Tools
                </h3>
              </div>
              <Button
                variant="outline"
                className="w-full bg-background border-purple-500/30 text-purple-600 hover:bg-purple-500/10 hover:text-purple-600 font-medium"
                onClick={simulateMemory}
              >
                <History className="h-4 w-4 mr-2" /> Simular Memória (Viagem no
                Tempo)
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <MusicSelector
        open={isMusicSelectorOpen}
        onOpenChange={setIsMusicSelectorOpen}
        onSelect={handleMusicSelect}
        selectedTrack={user.favoriteSong}
      />

      <RetrospectiveThemeSelector
        open={isThemeSelectorOpen}
        onOpenChange={setIsThemeSelectorOpen}
      />

      <AuraLegend open={isAuraLegendOpen} onOpenChange={setIsAuraLegendOpen} />
      <EcoLegend open={isEcoLegendOpen} onOpenChange={setIsEcoLegendOpen} />

      {/* Moderation dialogs */}
      {!isMe && (
        <>
          <ReportDialog
            open={reportOpen}
            onOpenChange={setReportOpen}
            contentType="profile"
            contentId={String(user.id)}
            reportedUserId={String(user.id)}
            reportedUserName={user.name}
            contentTitle={`Perfil de Atleta: ${user.name}`}
          />
          <BlockDialog
            open={blockOpen}
            onOpenChange={setBlockOpen}
            targetUserId={String(user.id)}
            targetUserName={user.name}
            isCurrentlyBlocked={isBlockedByMe}
            onBlockChanged={(blocked) => setIsBlockedByMe(blocked)}
          />
        </>
      )}

      <ShareDialog
        open={isShareDialogOpen}
        onOpenChange={setIsShareDialogOpen}
        title={`Retrospectiva 2024 de ${user.name}`}
        description="Confira meus melhores momentos, estatísticas e conquistas da temporada no Goplay!"
        url={`${window.location.origin}/#/retrospective`}
        preview={
          <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg border border-white/10 group">
            <div
              className={cn(
                "absolute inset-0 animate-gradient-xy",
                currentTheme.cardGradient,
              )}
              style={currentTheme.customVars as React.CSSProperties}
            />
            <div
              className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay"
              style={{
                backgroundImage:
                  "url('https://img.usecurling.com/p/600/300?q=stars%20space&color=black')",
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-10">
              <div
                className={cn(
                  "backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border flex items-center gap-1.5 mb-3 shadow-sm bg-white/10 border-white/20",
                  currentTheme.accentText,
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Wrapped 2024
              </div>
              <h3 className="text-white font-black text-2xl italic tracking-tight drop-shadow-xl leading-none mb-2">
                RETROSPECTIVA
              </h3>
              <div className="flex items-center gap-2 justify-center">
                <span
                  className={cn("font-bold text-lg", currentTheme.accentText)}
                >
                  {user.name.split(" ")[0]}
                </span>
                <span className="text-white/60 text-sm">•</span>
                <span className="text-white/80 text-sm font-medium">
                  Goplay Super Star
                </span>
              </div>
            </div>
            <div className="absolute bottom-3 right-3 opacity-50">
              <AppIcon className="w-8 h-8 opacity-80" />
            </div>
          </div>
        }
      />

      <PostDetailDialog
        post={selectedPost}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
      />

      <ConnectionsListDialog
        open={connectionsDialog.open}
        onOpenChange={(op) =>
          setConnectionsDialog((prev) => ({ ...prev, open: op }))
        }
        userId={user.id}
        mode={connectionsDialog.mode}
        userName={user.name}
      />

      {isMe && (
        <>
          <EditProfileDialog
            open={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            profile={user.rawProfile || null}
            onSuccess={(updated) => {
              setUser((prev: any) => ({
                ...prev,
                name: updated.full_name || prev.name,
                avatar: updated.avatar_url || prev.avatar,
                sport: updated.sport || prev.sport,
                position: updated.position || prev.position,
                location:
                  [updated.city, updated.state].filter(Boolean).join(", ") ||
                  prev.location,
                bio: updated.bio || prev.bio,
                rawProfile: updated,
              }))
            }}
          />

          <EditCoverDialog
            open={isEditCoverOpen}
            onOpenChange={setIsEditCoverOpen}
            profile={user.rawProfile || null}
            currentCover={customCoverUrl}
            currentType={customCoverType}
            currentPosX={coverPosX}
            currentPosY={coverPosY}
            currentZoom={coverZoom}
            onCoverUpdated={(newCoverUrl, coverType, framing) => {
              setUser((prev: any) => ({
                ...prev,
                rawProfile: {
                  ...(prev.rawProfile || {}),
                  cover_url: newCoverUrl,
                  cover_type: coverType,
                  cover_position_x: framing?.posX ?? 50,
                  cover_position_y: framing?.posY ?? 50,
                  cover_zoom: framing?.zoom ?? 1,
                },
              }))
            }}
          />
        </>
      )}
    </div>
  )
}
