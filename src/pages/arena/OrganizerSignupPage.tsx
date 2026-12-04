// Arena Go 3.9 — Fase 1 — Cadastro e acompanhamento do organizador.
// Fluxo: preencher dados institucionais → informar modalidades e localização →
// enviar para validação → acompanhar situação. A gestão de competições é
// Fase 2 e NÃO é liberada aqui (o painel de operação continua sem acesso).
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  BadgeCheck,
  Building2,
  ChevronLeft,
  Clock,
  Globe,
  Loader2,
  MapPin,
  Send,
  ShieldAlert,
  UserRound,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"
import {
  organizerService,
  ORGANIZER_SPORT_OPTIONS,
  ORGANIZER_STATE_LABELS,
  type OrganizerProfile,
  type OrganizerValidationHistoryEntry,
} from "@/services/organizers"
import { cn } from "@/lib/utils"

// ---- Paleta Arena Go World (Roxo Serenity + Dourado Soft) ----
const TONE_CARD =
  "border-purple-500/20 bg-gradient-to-br from-[#17102b] via-[#1d1338] to-[#241646] text-purple-50"
const TONE_MUTED = "text-purple-200/70"
const TONE_GOLD = "text-amber-300"
const TONE_GOLD_BG = "border-amber-400/40 bg-amber-400/10 text-amber-300"

interface StateBadgeProps {
  state: OrganizerProfile["validation_state"]
}

function StateBadge({ state }: StateBadgeProps) {
  const map: Record<OrganizerProfile["validation_state"], {
    cls: string
    Icon: typeof Clock
  }> = {
    iniciado: {
      cls: "border-purple-400/40 bg-purple-400/10 text-purple-200",
      Icon: Clock,
    },
    aguardando_validacao: {
      cls: TONE_GOLD_BG,
      Icon: Clock,
    },
    validado: {
      cls: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
      Icon: BadgeCheck,
    },
    rejeitado: {
      cls: "border-rose-400/40 bg-rose-400/10 text-rose-300",
      Icon: XCircle,
    },
    suspenso: {
      cls: "border-orange-400/40 bg-orange-400/10 text-orange-300",
      Icon: ShieldAlert,
    },
  }
  const { cls, Icon } = map[state]
  return (
    <Badge variant="outline" className={cn("gap-1.5", cls)}>
      <Icon className="h-3 w-3" />
      {ORGANIZER_STATE_LABELS[state]}
    </Badge>
  )
}

export default function OrganizerSignupPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [profile, setProfile] = useState<OrganizerProfile | null>(null)
  const [history, setHistory] = useState<OrganizerValidationHistoryEntry[]>([])

  // Form
  const [organizerName, setOrganizerName] = useState("")
  const [organizationName, setOrganizationName] = useState("")
  const [description, setDescription] = useState("")
  const [sports, setSports] = useState<string[]>([])
  const [country, setCountry] = useState("Brasil")
  const [stateUf, setStateUf] = useState("")
  const [city, setCity] = useState("")
  const [websiteUrl, setWebsiteUrl] = useState("")
  const [contact, setContact] = useState("")

  const loadProfile = useCallback(async () => {
    setLoading(true)
    const { data, error } = await organizerService.getMine()
    if (error) {
      toast({
        title: "Erro ao carregar cadastro",
        description: error,
        variant: "destructive",
      })
    }
    setProfile(data)
    if (data) {
      setOrganizerName(data.organizer_name)
      setOrganizationName(data.organization_name ?? "")
      setDescription(data.description ?? "")
      setSports(data.sports)
      setCountry(data.country)
      setStateUf(data.state ?? "")
      setCity(data.city ?? "")
      setWebsiteUrl(data.website_url ?? "")
      setContact(data.institutional_contact ?? "")
      const hist = await organizerService.getHistory(data.id)
      setHistory(hist.data)
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const editable =
    !profile ||
    profile.validation_state === "iniciado" ||
    profile.validation_state === "aguardando_validacao"

  const toggleSport = (sport: string) => {
    setSports((prev) =>
      prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport],
    )
  }

  const handleSave = async () => {
    if (!organizerName.trim()) {
      toast({
        title: "Informe seu nome como responsável",
        variant: "destructive",
      })
      return
    }
    if (sports.length === 0) {
      toast({
        title: "Selecione ao menos uma modalidade",
        variant: "destructive",
      })
      return
    }
    setSaving(true)
    const values = {
      organizer_name: organizerName.trim(),
      organization_name: organizationName.trim() || null,
      description: description.trim() || null,
      logo_url: null,
      sports,
      country: country.trim() || "Brasil",
      state: stateUf.trim() || null,
      city: city.trim() || null,
      website_url: websiteUrl.trim() || null,
      institutional_contact: contact.trim() || null,
      social_links: {},
    }
    const res = profile
      ? await organizerService.update(profile.id, values)
      : await organizerService.create(values)
    setSaving(false)
    if (!res.ok || !res.data) {
      toast({
        title: "Erro ao salvar",
        description: res.error,
        variant: "destructive",
      })
      return
    }
    setProfile(res.data)
    toast({
      title: profile ? "Cadastro atualizado" : "Cadastro criado",
      description: "Agora você pode enviar para validação.",
    })
  }

  const handleSubmitForValidation = async () => {
    setSubmitting(true)
    const res = await organizerService.submitForValidation()
    setSubmitting(false)
    if (!res.ok) {
      toast({
        title: "Não foi possível enviar",
        description: res.error,
        variant: "destructive",
      })
      return
    }
    setProfile(res.data)
    toast({
      title: "Solicitação enviada",
      description: "Acompanhe a validação por aqui.",
    })
    void loadProfile()
  }

  if (!user) {
    return (
      <div
        className={cn(
          "min-h-dvh px-5 pt-6 pb-24 bg-gradient-to-b from-zinc-950 via-zinc-950 to-purple-950/60 text-zinc-100",
        )}
      >
        <div className="max-w-2xl mx-auto pt-16">
          <Card className={TONE_CARD}>
            <CardContent className="p-6 text-center space-y-3">
              <UserRound className="h-8 w-8 mx-auto text-purple-200/70" />
              <p className="font-semibold">Faça login para ser organizador</p>
              <p className={cn("text-sm", TONE_MUTED)}>
                O cadastro de organizador fica vinculado ao seu perfil Goplay.
              </p>
              <Button
                onClick={() => navigate("/login")}
                className="bg-amber-400 text-purple-950 hover:bg-amber-300"
              >
                Entrar
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-gradient-to-b from-zinc-950 via-zinc-950 to-purple-950/60 text-purple-100">
        <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh pb-24 bg-gradient-to-b from-zinc-950 via-zinc-950 to-purple-950/60 text-zinc-100">
      <div className="px-5 pt-6 max-w-3xl mx-auto space-y-5">
        {/* Cabeçalho */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Voltar para a Arena"
            onClick={() => navigate("/arena")}
            className="text-purple-200 hover:bg-purple-500/10"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-black uppercase tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-white via-purple-200 to-amber-200">
              Organizador Arena Go
            </h1>
            <p className={cn("text-xs", TONE_MUTED)}>
              Cadastro institucional vinculado ao seu perfil Goplay
            </p>
          </div>
        </div>

        {/* Situação atual (acompanhamento) */}
        {profile && (
          <Card className={TONE_CARD}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">Situação da validação</p>
                <StateBadge state={profile.validation_state} />
              </div>
              {profile.validation_state === "rejeitado" &&
                profile.rejection_reason && (
                  <p className="text-xs text-rose-300">
                    Motivo da recusa: {profile.rejection_reason}
                  </p>
                )}
              {profile.validation_state === "suspenso" &&
                profile.suspension_reason && (
                  <p className="text-xs text-orange-300">
                    Motivo da suspensão: {profile.suspension_reason}
                  </p>
                )}
              {profile.validation_state === "validado" && (
                <p className={cn("text-xs", TONE_GOLD)}>
                  Seu cadastro foi aprovado. A gestão de competições chega na
                  próxima fase.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Formulário */}
        <Card className={TONE_CARD}>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-1">
              <Label htmlFor="org-name" className="text-purple-100">
                Nome do responsável *
              </Label>
              <Input
                id="org-name"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                disabled={!editable}
                autoComplete="name"
                className="bg-purple-950/40 border-purple-500/30 text-purple-50"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="org-organization" className="text-purple-100">
                Nome da organização
              </Label>
              <Input
                id="org-organization"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                disabled={!editable}
                autoComplete="organization"
                className="bg-purple-950/40 border-purple-500/30 text-purple-50"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="org-description" className="text-purple-100">
                Descrição
              </Label>
              <Textarea
                id="org-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!editable}
                rows={3}
                className="bg-purple-950/40 border-purple-500/30 text-purple-50"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-purple-100">Modalidades *</Label>
              <div className="flex flex-wrap gap-2">
                {ORGANIZER_SPORT_OPTIONS.map((sport) => {
                  const selected = sports.includes(sport)
                  return (
                    <button
                      key={sport}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSport(sport)}
                      disabled={!editable}
                      className={cn(
                        "px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300",
                        selected
                          ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                          : "border-purple-500/30 bg-purple-950/40 text-purple-200",
                      )}
                    >
                      {sport}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="org-country" className="text-purple-100">
                  País
                </Label>
                <Input
                  id="org-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  disabled={!editable}
                  autoComplete="country-name"
                  className="bg-purple-950/40 border-purple-500/30 text-purple-50"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-state" className="text-purple-100">
                  Estado
                </Label>
                <Input
                  id="org-state"
                  value={stateUf}
                  onChange={(e) => setStateUf(e.target.value)}
                  disabled={!editable}
                  placeholder="SP"
                  className="bg-purple-950/40 border-purple-500/30 text-purple-50"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-city" className="text-purple-100">
                  Cidade
                </Label>
                <Input
                  id="org-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  disabled={!editable}
                  autoComplete="address-level2"
                  className="bg-purple-950/40 border-purple-500/30 text-purple-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="org-website" className="text-purple-100">
                  Site
                </Label>
                <Input
                  id="org-website"
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  disabled={!editable}
                  placeholder="https://"
                  className="bg-purple-950/40 border-purple-500/30 text-purple-50"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-contact" className="text-purple-100">
                  Contato institucional
                </Label>
                <Input
                  id="org-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  disabled={!editable}
                  autoComplete="email"
                  className="bg-purple-950/40 border-purple-500/30 text-purple-50"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {editable && (
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-purple-600 hover:bg-purple-500 text-white"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Building2 className="h-4 w-4" />
                  )}
                  {profile ? "Salvar alterações" : "Salvar cadastro"}
                </Button>
              )}
              {profile?.validation_state === "iniciado" && (
                <Button
                  onClick={handleSubmitForValidation}
                  disabled={submitting}
                  className="flex-1 bg-amber-400 text-purple-950 hover:bg-amber-300"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Enviar para validação
                </Button>
              )}
            </div>
            {profile?.validation_state === "aguardando_validacao" && (
              <p className={cn("text-xs", TONE_MUTED)}>
                Solicitação enviada — acompanhe a situação acima. Correções
                continuam permitidas enquanto aguarda análise.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Histórico */}
        {history.length > 0 && (
          <Card className={TONE_CARD}>
            <CardContent className="p-4 space-y-3">
              <p className="font-semibold text-sm">Histórico de validação</p>
              <ol className="space-y-2">
                {history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-start gap-2 text-xs border-l-2 border-purple-500/30 pl-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-purple-100">
                        {entry.action}
                        {entry.previous_state && (
                          <span className={TONE_MUTED}>
                            {" "}
                            ({entry.previous_state} → {entry.new_state})
                          </span>
                        )}
                      </p>
                      {entry.justification && (
                        <p className={TONE_MUTED}>{entry.justification}</p>
                      )}
                      <p className={TONE_MUTED}>
                        {new Date(entry.created_at).toLocaleString("pt-BR")}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        )}

        {/* Rodapé informativo (Fase 2) */}
        <p
          className={cn(
            "text-xs text-center pb-4 flex items-center justify-center gap-1.5",
            TONE_MUTED,
          )}
        >
          <MapPin className="h-3 w-3" />
          <Globe className="h-3 w-3" />
          Gestão de competições chega na próxima fase — por aqui você acompanha
          a validação.
        </p>
      </div>
    </div>
  )
}
