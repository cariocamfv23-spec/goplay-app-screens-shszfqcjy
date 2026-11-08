import { useState, useEffect } from "react"
import { useParams, useLocation } from "react-router-dom"
import { mockCurrentUser, mockProfiles } from "@/lib/data"
import AthleteView from "./AthleteView"
import PhotographerView from "./PhotographerView"
import DriverView from "./DriverView"
import ClubView from "./ClubView"
import CoachView from "./CoachView"
import ScoutView from "./ScoutView"
import SponsorView from "./SponsorView"
import { BirthdayCelebration } from "./BirthdayCelebration"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"
import { profileService, type ProfileRow } from "@/services/profiles"
import { analyticsService } from "@/services/analytics"
import { ShareDialog } from "@/components/ShareDialog"
import { Loader2, Share2, LogIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export default function Profile() {
  const { id } = useParams()
  const location = useLocation()
  const { user: authUser, profile: myLiveProfile } = useAuth()
  const { t } = useT()
  const isMe = !id || id === "me" || (authUser?.id && id === authUser.id)

  // Grab initial profile data passed through navigation state (e.g. from TalentsList / TalentPreviewCard)
  const navInitialProfile = (location.state as any)?.initialProfile as {
    id?: string
    name?: string
    avatar?: string
    sport?: string
    position?: string
    location?: string
    bio?: string
    type?: string
    cover_url?: string
  } | undefined

  const [loading, setLoading] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)
  const [remoteProfile, setRemoteProfile] = useState<ProfileRow | null>(null)
  const [isShareOpen, setIsShareOpen] = useState(false)

  // Fetch real profile from Supabase when viewing another user's profile ID
  useEffect(() => {
    let isMounted = true

    if (isMe) {
      setRemoteProfile(myLiveProfile)
      setHasFetched(true)
      return
    }

    if (id && id !== "me") {
      // Check if id looks like a UUID (Supabase profile)
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          id,
        )
      if (isUuid) {
        setLoading(true)
        profileService.getProfileById(id).then(({ data }) => {
          if (isMounted) {
            setRemoteProfile(data)
            setLoading(false)
            setHasFetched(true)
          }
        })
      } else {
        setRemoteProfile(null)
        setHasFetched(true)
      }
    }

    return () => {
      isMounted = false
    }
  }, [id, isMe, myLiveProfile])

  // Determine active profile data, prioritizing real Supabase profile
  const activeProfileRow: ProfileRow | null = isMe
    ? myLiveProfile
    : remoteProfile

  // Fallback to mock profile only if viewing a legacy mock ID and not found in Supabase.
  // CRUCIAL: Nunca usar mockCurrentUser para outro perfil (/profile/:id).
  const isUuid =
    id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const fallbackMock = isMe
    ? mockCurrentUser
    : isUuid
      ? null
      : mockProfiles.find((p) => p.id.toString() === id) || null

  // Check if we have some data available immediately to avoid blocking full-screen loader
  const hasAvailableData =
    Boolean(activeProfileRow) ||
    Boolean(navInitialProfile) ||
    Boolean(fallbackMock)

  // If a specific Supabase ID was requested but not found in the database (only after fetch has finished)
  if (
    !isMe &&
    isUuid &&
    !activeProfileRow &&
    !navInitialProfile &&
    hasFetched &&
    !loading
  ) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="p-4 rounded-full bg-secondary text-muted-foreground">
          <Loader2 className="h-8 w-8 text-muted-foreground opacity-40" />
        </div>
        <h2 className="text-xl font-bold">{t("profile.notFoundTitle")}</h2>
        <p className="text-sm text-muted-foreground max-w-sm">
          {t("profile.notFoundDesc")}
        </p>
      </div>
    )
  }

  // Non-blocking loading: only show lightweight skeleton if absolutely NO initial or cached data is available yet,
  // ou enquanto estiver carregando sem activeProfileRow e sem navInitialProfile
  if (loading && !hasAvailableData) {
    return (
      <div className="min-h-screen bg-background pb-20 p-4 space-y-4 animate-pulse">
        <div className="h-44 w-full rounded-2xl bg-secondary/60" />
        <div className="flex items-center gap-4 px-2">
          <Skeleton className="h-20 w-20 rounded-full border-4 border-background" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div className="space-y-3 pt-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  // Base template para preenchimento de campos não fornecidos:
  // Para perfil próprio (isMe), usa fallbackMock (mockCurrentUser).
  // Para outros perfis, NUNCA usa mockCurrentUser para evitar contaminação de nome/dados de terceiros.
  const baseUserTemplate = isMe
    ? fallbackMock || mockCurrentUser
    : fallbackMock || {
        id: id || "",
        name: "",
        username: "",
        avatar: "",
        cover: "",
        rating: 5.0,
        followers: "0",
        following: "0",
        type: "athlete",
        location: "Brasil",
        bio: "",
        sport: "Esporte",
        position: "Goplay",
      }

  // Se o perfil visitado não tem avatar próprio e nem fallbackMock, utiliza avatar padrão
  const resolvedAvatar =
    activeProfileRow?.avatar_url ||
    navInitialProfile?.avatar ||
    fallbackMock?.avatar ||
    (isMe ? mockCurrentUser.avatar : null)

  // Adapt into display user shape, seamlessly merging navInitialProfile while remoteProfile loads
  const user = activeProfileRow
    ? {
        ...baseUserTemplate,
        id: activeProfileRow.id,
        name:
          activeProfileRow.full_name ||
          navInitialProfile?.name ||
          fallbackMock?.name ||
          "Usuário Goplay",
        avatar: resolvedAvatar,
        avatar_url: activeProfileRow.avatar_url,
        sport:
          activeProfileRow.sport ||
          navInitialProfile?.sport ||
          fallbackMock?.sport ||
          "Esporte",
        position:
          activeProfileRow.position ||
          navInitialProfile?.position ||
          fallbackMock?.position ||
          "Goplay",
        location:
          [activeProfileRow.city, activeProfileRow.state]
            .filter(Boolean)
            .join(", ") ||
          navInitialProfile?.location ||
          fallbackMock?.location ||
          "Brasil",
        bio:
          activeProfileRow.bio ||
          activeProfileRow.institutional_description ||
          navInitialProfile?.bio ||
          fallbackMock?.bio,
        type:
          activeProfileRow.account_type ||
          navInitialProfile?.type ||
          fallbackMock?.type ||
          "athlete",
        cover_url: activeProfileRow.cover_url || navInitialProfile?.cover_url,
        cover_type: activeProfileRow.cover_type,
        // Data de nascimento para comemoração e cálculo de idade do perfil aberto
        birthDate:
          activeProfileRow.birth_date ||
          (isMe ? (fallbackMock as any)?.birthDate : null),
        birth_date: activeProfileRow.birth_date,
        rawProfile: activeProfileRow,
      }
    : navInitialProfile
      ? {
          ...baseUserTemplate,
          id: navInitialProfile.id || id,
          name: navInitialProfile.name || "Usuário Goplay",
          avatar: navInitialProfile.avatar || null,
          sport: navInitialProfile.sport || "Esporte",
          position: navInitialProfile.position || "Goplay",
          location: navInitialProfile.location || "Brasil",
          bio: navInitialProfile.bio,
          type: navInitialProfile.type || "athlete",
          cover_url: navInitialProfile.cover_url,
        }
      : fallbackMock || (isMe ? mockCurrentUser : null)

  // Se user ainda for nulo (ex: id UUID em voo ou não encontrado durante a transição),
  // exibe skeleton elegante para impedir qualquer leitura de propriedade em null.
  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-20 p-4 space-y-4 animate-pulse">
        <div className="h-44 w-full rounded-2xl bg-secondary/60" />
        <div className="flex items-center gap-4 px-2">
          <Skeleton className="h-20 w-20 rounded-full border-4 border-background" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <div className="space-y-3 pt-4">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  const profileType =
    activeProfileRow?.account_type ||
    navInitialProfile?.type ||
    (user as any)?.type ||
    "athlete"

  const shareTargetId = activeProfileRow?.id || id || "me"
  const shareProfileName = user.name || "Usuário Goplay"
  const shareSport = user.sport || "Esporte"
  const shareUrl = activeProfileRow?.id
    ? `${window.location.origin}/passport/${activeProfileRow.id}`
    : window.location.href

  return (
    <div className="min-h-screen bg-background pb-20">
      <BirthdayCelebration user={user} isMe={Boolean(isMe)} />

      {/* Quick Public Action Bar for shared links & visitors */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-md px-4 py-2 border-b border-border/40 flex items-center justify-between">
        <div className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
          <span className="font-semibold text-foreground truncate">
            {shareProfileName}
          </span>
          <span>•</span>
          <span className="capitalize">{shareSport}</span>
        </div>
        <div className="flex items-center gap-2">
          {!authUser && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-semibold gap-1"
              onClick={() => {
                const target = window.location.pathname
                window.location.href = `/login?redirect=${encodeURIComponent(target)}`
              }}
            >
              <LogIn className="w-3.5 h-3.5" />
              {t("profile.loginToView")}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            className="h-8 text-xs font-semibold gap-1 bg-primary/10 text-primary hover:bg-primary/20"
            onClick={() => setIsShareOpen(true)}
          >
            <Share2 className="w-3.5 h-3.5" />
            {t("profile.share")}
          </Button>
        </div>
      </div>

      {profileType === "photographer" ? (
        <PhotographerView profile={user as any} />
      ) : profileType === "driver" ? (
        <DriverView profile={user as any} />
      ) : profileType === "club" ? (
        <ClubView profile={user as any} isMe={Boolean(isMe)} />
      ) : profileType === "coach" ? (
        <CoachView profile={user as any} isMe={Boolean(isMe)} />
      ) : profileType === "scout" ? (
        <ScoutView profile={user as any} />
      ) : profileType === "sponsor" ? (
        <SponsorView profile={user as any} />
      ) : (
        <AthleteView user={user} isMe={Boolean(isMe)} />
      )}

      <ShareDialog
        open={isShareOpen}
        onOpenChange={setIsShareOpen}
        title={t("profile.sharePassportTitle", { name: shareProfileName })}
        description={t("profile.sharePassportDesc", {
          name: shareProfileName,
          sport: shareSport,
        })}
        url={shareUrl}
        onShareAction={(platform) => {
          if (activeProfileRow?.id) {
            analyticsService.trackProfileShare(
              activeProfileRow.id,
              platform || "native",
              authUser?.id,
            )
          }
        }}
      />
    </div>
  )
}
