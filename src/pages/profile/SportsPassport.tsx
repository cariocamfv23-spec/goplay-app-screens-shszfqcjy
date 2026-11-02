import { useEffect, useState, useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import {
  Share2,
  Trophy,
  Award,
  Target,
  Camera,
  ArrowLeft,
  Loader2,
  Calendar,
  Lock,
  Globe,
  UserX,
} from "lucide-react"
import { PassportCard } from "@/components/passport/PassportCard"
import { CompetitionHistory } from "@/components/passport/CompetitionHistory"
import { Certifications } from "@/components/passport/Certifications"
import { GoalsTracker } from "@/components/passport/GoalsTracker"
import { EventLinkDialog } from "@/components/passport/EventLinkDialog"
import { StrategicVisualPassport } from "@/components/passport/StrategicVisualPassport"
import { useAuth } from "@/hooks/use-auth"
import { profileService } from "@/services/profiles"
import { usePassportStore } from "@/stores/usePassportStore"
import { toast } from "sonner"
import { SPORTS_CATALOG } from "@/lib/sports-catalog"
import { analyticsService } from "@/services/analytics"

export default function SportsPassport() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { loadAthleteData } = usePassportStore()

  const [activeTab, setActiveTab] = useState("card")
  const [isEventLinkOpen, setIsEventLinkOpen] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // Resolve target athlete ID:
  // - If URL has :id, that's the athlete
  // - Else if user is logged in, use user.id
  const targetId = id || user?.id || null

  useEffect(() => {
    let isCancelled = false

    async function fetchAthlete() {
      if (!targetId) {
        setLoading(false)
        setNotFound(true)
        setProfile(null)
        return
      }

      setLoading(true)
      setNotFound(false)

      try {
        const { data, error } = await profileService.getProfileById(targetId)
        if (isCancelled) return

        if (error || !data) {
          setProfile(null)
          setNotFound(true)
        } else {
          // Public safe view: strip out private contact info
          const safeProfile = {
            id: data.id,
            full_name: data.full_name || "Atleta",
            name: data.full_name || "Atleta",
            username: (data as any).username,
            avatar_url: data.avatar_url,
            avatar: data.avatar_url,
            bio: data.bio,
            sport: data.sport,
            position: data.position,
            city: data.city,
            state: data.state,
            category:
              (data as any).category || (data as any).categories || "Livre",
            account_type: data.account_type,
            pro_info_enabled: data.pro_info_enabled,
            is_admin: (data as any).is_admin,
          }
          setProfile(safeProfile)
          setNotFound(false)

          // Load real passport items for this athlete from Supabase
          loadAthleteData(data.id)
        }
      } catch {
        if (!isCancelled) {
          setProfile(null)
          setNotFound(true)
        }
      } finally {
        if (!isCancelled) {
          setLoading(false)
        }
      }
    }

    fetchAthlete()

    return () => {
      isCancelled = true
    }
  }, [targetId, loadAthleteData])

  const isOwner = Boolean(user && profile && user.id === profile.id)

  const handleShare = async () => {
    if (!profile) return

    const athleteId = profile.id
    const publicUrl = `${window.location.origin}/passport/${athleteId}`
    const athleteName = profile.full_name || "Atleta"

    analyticsService.trackProfileShare(athleteId, user?.id).catch(() => {})

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Passaporte Esportivo de ${athleteName} - Goplay`,
          text: `Confira a trajetória esportiva oficial, competições e conquistas de ${athleteName} no Goplay!`,
          url: publicUrl,
        })
        toast.success("Passaporte compartilhado!")
        return
      } catch (err: any) {
        if (err.name === "AbortError") return
      }
    }

    try {
      await navigator.clipboard.writeText(publicUrl)
      toast.success("Link do passaporte copiado!")
    } catch {
      toast.error("Erro ao copiar link.")
    }
  }

  const athleteName = profile?.full_name || profile?.name || "Atleta"
  const currentSport = profile?.sport

  const availablePositions = useMemo(() => {
    if (!currentSport) return []
    const sportData = SPORTS_CATALOG.find(
      (s) =>
        s.label.toLowerCase() === currentSport.toLowerCase() ||
        s.id.toLowerCase() === currentSport.toLowerCase(),
    )
    return sportData ? sportData.positions : []
  }, [currentSport])

  // Loading state
  if (loading) {
    return (
      <div className="container max-w-4xl mx-auto p-4 py-16 flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">
          Carregando Passaporte Esportivo...
        </p>
      </div>
    )
  }

  // Not found or invalid profile state (NO MOCKS, professional empty state)
  if (notFound || !profile) {
    return (
      <div className="container max-w-md mx-auto p-4 py-16 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center mb-4 text-muted-foreground">
          <UserX className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground">
          Passaporte Não Encontrado
        </h2>
        <p className="text-xs text-muted-foreground mt-2 max-w-xs">
          O perfil solicitado não existe, foi desativado ou o link é inválido.
          Nenhuma informação pública está disponível.
        </p>
        <div className="flex gap-2 mt-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Button>
          <Button size="sm" onClick={() => navigate("/")} className="gap-1.5">
            Página Inicial
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container max-w-4xl mx-auto p-4 pb-20 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card/60 backdrop-blur-md p-4 rounded-2xl border border-border/50 shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-9 w-9 rounded-full shrink-0"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">
                Passaporte Esportivo
              </h1>
              <span className="text-[10px] bg-primary/10 text-primary font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                <Globe className="w-3 h-3" /> Público
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Ficha oficial e trajetória de {athleteName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {isOwner && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEventLinkOpen(true)}
              className="gap-1.5 h-10 px-4 flex-1 sm:flex-none text-xs font-bold rounded-full"
            >
              <Calendar className="h-4 w-4 text-primary" /> Vincular Evento
            </Button>
          )}

          <Button
            size="sm"
            onClick={handleShare}
            className="gap-1.5 h-10 px-5 flex-1 sm:flex-none text-xs font-black bg-gradient-to-r from-amber-300 via-gold to-yellow-500 text-amber-950 hover:from-yellow-200 hover:via-amber-300 hover:to-amber-400 border border-amber-200/70 hover:border-white/80 shadow-[0_4px_18px_rgba(245,158,11,0.35)] hover:shadow-[0_6px_24px_rgba(245,158,11,0.55)] rounded-full"
          >
            <Share2 className="h-4 w-4" /> Compartilhar
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="grid grid-cols-5 w-full max-w-xl mx-auto h-11 p-1 bg-muted/60 backdrop-blur rounded-xl border border-border/40">
          <TabsTrigger
            value="card"
            className="text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
          >
            Card
          </TabsTrigger>
          <TabsTrigger
            value="visual"
            className="text-xs flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Visual</span>
          </TabsTrigger>
          <TabsTrigger
            value="competitions"
            className="text-xs flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Histórico</span>
          </TabsTrigger>
          <TabsTrigger
            value="certifications"
            className="text-xs flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
          >
            <Award className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Certificados</span>
          </TabsTrigger>
          <TabsTrigger
            value="goals"
            className="text-xs flex items-center gap-1.5 data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-lg"
          >
            <Target className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Metas</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="card" className="space-y-6 outline-none">
          <PassportCard profile={profile} />

          {/* Quick info grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
            <div className="bg-card p-3 rounded-xl border border-border/50 text-center shadow-xs">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                Modalidade
              </span>
              <p className="font-bold text-sm text-foreground truncate mt-0.5">
                {profile?.sport || "Não informada"}
              </p>
            </div>
            <div className="bg-card p-3 rounded-xl border border-border/50 text-center shadow-xs">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                Posição / Função
              </span>
              <p className="font-bold text-sm text-foreground truncate mt-0.5">
                {profile?.position || "Atleta"}
              </p>
            </div>
            <div className="bg-card p-3 rounded-xl border border-border/50 text-center shadow-xs">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                Localização
              </span>
              <p className="font-bold text-sm text-foreground truncate mt-0.5">
                {[profile?.city, profile?.state].filter(Boolean).join(", ") ||
                  "Brasil"}
              </p>
            </div>
            <div className="bg-card p-3 rounded-xl border border-border/50 text-center shadow-xs">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                Categoria
              </span>
              <p className="font-bold text-sm text-foreground truncate mt-0.5">
                {profile?.category || "Livre"}
              </p>
            </div>
          </div>

          {!isOwner && (
            <div className="text-center">
              <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
                <Lock className="w-3 h-3" /> Visualização pública — contatos
                privados não são exibidos.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="visual" className="outline-none">
          <StrategicVisualPassport profile={profile} />
        </TabsContent>

        <TabsContent value="competitions" className="outline-none">
          <CompetitionHistory athleteId={profile.id} isOwner={isOwner} />
        </TabsContent>

        <TabsContent value="certifications" className="outline-none">
          <Certifications athleteId={profile.id} isOwner={isOwner} />
        </TabsContent>

        <TabsContent value="goals" className="outline-none">
          <GoalsTracker athleteId={profile.id} isOwner={isOwner} />
        </TabsContent>
      </Tabs>

      {/* Vincular Evento (Owner only) */}
      {isOwner && (
        <EventLinkDialog
          open={isEventLinkOpen}
          onOpenChange={setIsEventLinkOpen}
        />
      )}
    </div>
  )
}
