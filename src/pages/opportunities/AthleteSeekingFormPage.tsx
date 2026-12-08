// Central de Oportunidades — Onda 2 — "Estou procurando uma equipe".
// Usa os dados do perfil existente como base e complementa com os campos do
// Goplay Match. Envio via RPC SECURITY DEFINER athlete_seeking_submit
// (payload p_payload). SEM dados pessoais sensíveis (telefone, endereço,
// documentos nunca são pedidos nem enviados). Controles de pausar/encerrar
// a procura via athlete_seeking_set_status.
import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase/client"
import { seekingService } from "@/services/sport-match"
import type {
  AthleteSeekingSubmitInput,
  SeekingStatus,
  SportAthleteSeeking,
} from "@/services/sport-match"
import {
  CATEGORY_OPTIONS,
  GENDER_OPTIONS,
  LEVEL_OPTIONS,
  SPORT_OPTIONS,
} from "./match-shared"
import { usePositionOptions } from "./use-position-options"
import {
  GoldGradientText,
  GoldPillButton,
  GoldSoftButton,
  OpportunityHeroButton,
} from "./opportunity-visuals"
import { Loader2, Send } from "lucide-react"

interface AthleteFormState {
  sport: string
  positionSought: string
  positionOther: string
  category: string
  level: string
  gender: string
  state: string
  city: string
  maxDistanceKm: string
  availabilityTrainings: string
  availabilityGames: string
  experience: string
  preferredTeamTypes: string
  additionalInfo: string
  passportLinked: boolean
}

const EMPTY_FORM: AthleteFormState = {
  sport: "",
  positionSought: "",
  positionOther: "",
  category: "",
  level: "",
  gender: "",
  state: "",
  city: "",
  maxDistanceKm: "",
  availabilityTrainings: "",
  availabilityGames: "",
  experience: "",
  preferredTeamTypes: "",
  additionalInfo: "",
  passportLinked: false,
}

const TEAM_TYPE_PREFERENCES = [
  { value: "clube", label: "Clube / liga" },
  { value: "varzea", label: "Time de várzea" },
  { value: "escolar", label: "Escolar / universitário" },
  { value: "recreativo", label: "Recreativo / social" },
] as const

const DISTANCE_OPTIONS = [
  { value: "5", label: "Até 5 km" },
  { value: "10", label: "Até 10 km" },
  { value: "25", label: "Até 25 km" },
  { value: "50", label: "Até 50 km" },
  { value: "100", label: "Até 100 km" },
] as const

function seekingStatusLabel(status: SeekingStatus): string {
  const labels: Record<SeekingStatus, string> = {
    ativa: "Ativa",
    pausada: "Pausada",
    encerrada: "Encerrada",
    expirada: "Expirada",
  }
  return labels[status] ?? status
}

export default function AthleteSeekingFormPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [userId, setUserId] = useState<string | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [existing, setExisting] = useState<SportAthleteSeeking | null>(null)
  const [form, setForm] = useState<AthleteFormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)

  const set = (patch: Partial<AthleteFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }))

  const loadMine = useCallback(async (uid: string) => {
    const mine = await seekingService.listMyAthleteSeekings()
    if (mine.length > 0) {
      setExisting(mine[0])
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      const { data } = await supabase.auth.getSession()
      const uid = data.session?.user?.id ?? null
      if (!active) return
      setUserId(uid)
      if (uid) {
        // Base: dados JÁ EXISTENTES do perfil (nunca dados novos sensíveis).
        const profile = await supabase
          .from("profiles")
          .select("gender, city, state")
          .eq("id", uid)
          .maybeSingle()
        if (active && profile.data) {
          const p = profile.data as Record<string, unknown>
          setForm((prev) => ({
            ...prev,
            gender: typeof p.gender === "string" ? p.gender : prev.gender,
            city: typeof p.city === "string" ? p.city : prev.city,
            state: typeof p.state === "string" ? p.state : prev.state,
          }))
        }
        await loadMine(uid)
      }
      if (active) setCheckingAuth(false)
    })()
    return () => {
      active = false
    }
  }, [loadMine])

  const positionOptions = usePositionOptions(form.sport)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!userId) return
    if (!form.sport || !form.positionSought) {
      toast({
        title: "Campos obrigatórios",
        description: "Escolha a modalidade e a posição/função.",
        variant: "destructive",
      })
      return
    }
    setSubmitting(true)
    const payload: AthleteSeekingSubmitInput = {
      sport: form.sport,
      position_sought: form.positionSought,
      position_other:
        form.positionSought === "outra" && form.positionOther.trim()
          ? form.positionOther.trim()
          : null,
      category: form.category || null,
      level: form.level || null,
      gender: form.gender || null,
      state: form.state ? form.state.toUpperCase() : null,
      city: form.city || null,
      max_distance_km: form.maxDistanceKm ? Number(form.maxDistanceKm) : null,
      availability_trainings: form.availabilityTrainings || null,
      availability_games: form.availabilityGames || null,
      experience: form.experience || null,
      preferred_team_types: form.preferredTeamTypes || null,
      additional_info: form.additionalInfo || null,
      passport_linked: form.passportLinked,
    }
    const result = await seekingService.submitAthleteSeeking(payload)
    setSubmitting(false)
    if (!result.ok) {
      toast({
        title: "Não foi possível enviar",
        description: result.error ?? "Tente novamente em instantes.",
        variant: "destructive",
      })
      return
    }
    if (userId) await loadMine(userId)
    setSubmitted(true)
    toast({
      title: result.duplicado
        ? "Sua procura já estava registrada"
        : result.reativado
          ? "Procura reativada!"
          : "Procura publicada!",
      description:
        "Ela já está valendo no Goplay Match. Você pode pausar ou encerrar quando quiser.",
    })
  }

  const changeStatus = async (status: SeekingStatus) => {
    if (!existing) return
    setActionBusy(true)
    const result = await seekingService.setAthleteSeekingStatus(
      existing.id,
      status,
    )
    setActionBusy(false)
    if (!result.ok) {
      toast({
        title: "Ação não concluída",
        description: result.error ?? "Tente novamente.",
        variant: "destructive",
      })
      return
    }
    setExisting({ ...existing, status })
    toast({
      title:
        status === "pausada"
          ? "Procura pausada"
          : status === "encerrada"
            ? "Procura encerrada"
            : "Procura reativada",
    })
  }

  if (checkingAuth) {
    return (
      <div className="min-h-dvh bg-background px-4 py-10 text-center text-sm text-muted-foreground">
        Carregando...
      </div>
    )
  }

  if (!userId) {
    return (
      <div className="min-h-dvh bg-gradient-to-b from-[#150e28] via-[#1c1338] to-[#120c22]">
        <div className="mx-auto max-w-md px-4 py-16 text-center text-purple-50">
          <h1 className="text-xl font-bold">Entre para se candidatar</h1>
          <p className="mt-2 text-sm text-purple-200/80">
            Para publicar que você está procurando uma equipe, entre na sua
            conta Goplay. É gratuito.
          </p>
          <GoldPillButton
            className="mt-6 w-full justify-center"
            ariaLabel="Entrar na sua conta"
            onClick={() => navigate("/login")}
          >
            Entrar
          </GoldPillButton>
          <div className="mt-2">
            <GoldSoftButton
              className="w-full justify-center"
              onClick={() => navigate("/oportunidades")}
              ariaLabel="Voltar à Central de Oportunidades"
            >
              Voltar à Central
            </GoldSoftButton>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#150e28] via-[#1c1338] to-[#120c22] text-purple-50">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <Link
          to="/oportunidades"
          className="text-sm text-purple-300 hover:text-white"
        >
          ← Central de Oportunidades
        </Link>
        <GoldGradientText
          as="h1"
          className="mt-2 text-2xl font-bold tracking-tight"
        >
          Buscando equipe
        </GoldGradientText>
        <p className="mt-1 text-sm text-purple-200/80">
          Gratuito. Usamos os dados do seu perfil como base — você só completa o
          que falta. Telefone, endereço e documentos nunca são publicados.
        </p>

        {existing && (
          <Card className="mt-5 border-amber-300/30 bg-white/5">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-sm font-semibold">
                  Procura atual: {existing.sport}
                </p>
                <Badge
                  className={
                    existing.status === "ativa"
                      ? "mt-1 bg-emerald-600/90 text-white"
                      : "mt-1 bg-purple-500/80 text-white"
                  }
                >
                  {seekingStatusLabel(existing.status)}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {existing.status === "ativa" && (
                  <>
                    <GoldSoftButton
                      disabled={actionBusy}
                      onClick={() => changeStatus("pausada")}
                      ariaLabel="Pausar minha procura"
                    >
                      Pausar
                    </GoldSoftButton>
                    <GoldSoftButton
                      disabled={actionBusy}
                      onClick={() => changeStatus("encerrada")}
                      ariaLabel="Encerrar minha procura"
                      className="border-rose-400/30 text-rose-100 hover:border-rose-300/60 hover:bg-rose-500/15 hover:text-rose-50"
                    >
                      Encerrar
                    </GoldSoftButton>
                  </>
                )}
                {(existing.status === "pausada" ||
                  existing.status === "encerrada") && (
                  <GoldSoftButton
                    disabled={actionBusy}
                    onClick={() => changeStatus("ativa")}
                    ariaLabel="Reativar minha procura"
                  >
                    Reativar
                  </GoldSoftButton>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {submitted && (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm"
          >
            Procura registrada com sucesso! Veja as sugestões no{" "}
            <Link
              to="/oportunidades/meus-matches"
              className="font-semibold underline"
            >
              Meus Matches
            </Link>
            .
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 space-y-4">
            <h2 className="font-semibold">Modalidade e posição</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ath-sport">Modalidade *</Label>
                <Select
                  value={form.sport}
                  onValueChange={(v) => set({ sport: v, positionSought: "" })}
                >
                  <SelectTrigger id="ath-sport" className="mt-1">
                    <SelectValue placeholder="Escolha" />
                  </SelectTrigger>
                  <SelectContent>
                    {SPORT_OPTIONS.map((sport) => (
                      <SelectItem key={sport} value={sport}>
                        {sport}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ath-position">Posição / função *</Label>
                <Select
                  value={form.positionSought}
                  onValueChange={(v) => set({ positionSought: v })}
                  disabled={!form.sport}
                >
                  <SelectTrigger id="ath-position" className="mt-1">
                    <SelectValue
                      placeholder={
                        form.sport ? "Escolha" : "Escolha a modalidade"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {positionOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                    <SelectItem value="outra">Outra / personalizada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.positionSought === "outra" && (
              <div>
                <Label htmlFor="ath-position-other">Qual função?</Label>
                <Input
                  id="ath-position-other"
                  value={form.positionOther}
                  onChange={(e) => set({ positionOther: e.target.value })}
                  maxLength={60}
                  className="mt-1"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 space-y-4">
            <h2 className="font-semibold">Categoria e nível</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="ath-category">Categoria</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => set({ category: v })}
                >
                  <SelectTrigger id="ath-category" className="mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ath-level">Nível</Label>
                <Select
                  value={form.level}
                  onValueChange={(v) => set({ level: v })}
                >
                  <SelectTrigger id="ath-level" className="mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {LEVEL_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ath-gender">Gênero</Label>
                <Select
                  value={form.gender}
                  onValueChange={(v) => set({ gender: v })}
                >
                  <SelectTrigger id="ath-gender" className="mt-1">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {GENDER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 space-y-4">
            <h2 className="font-semibold">Onde você joga</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="ath-state">Estado (UF)</Label>
                <Input
                  id="ath-state"
                  value={form.state}
                  onChange={(e) => set({ state: e.target.value.toUpperCase() })}
                  maxLength={2}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="ath-city">Cidade / região</Label>
                <Input
                  id="ath-city"
                  value={form.city}
                  onChange={(e) => set({ city: e.target.value })}
                  maxLength={80}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="ath-distance">Distância de deslocamento</Label>
              <Select
                value={form.maxDistanceKm}
                onValueChange={(v) => set({ maxDistanceKm: v })}
              >
                <SelectTrigger id="ath-distance" className="mt-1">
                  <SelectValue placeholder="Quanto você consegue se deslocar" />
                </SelectTrigger>
                <SelectContent>
                  {DISTANCE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 space-y-4">
            <h2 className="font-semibold">Disponibilidade</h2>
            <div>
              <Label htmlFor="ath-avail-train">Treinos</Label>
              <Textarea
                id="ath-avail-train"
                value={form.availabilityTrainings}
                onChange={(e) => set({ availabilityTrainings: e.target.value })}
                placeholder="Ex.: terças e quintas à noite, fins de semana de manhã"
                maxLength={300}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="ath-avail-games">Competições / jogos</Label>
              <Textarea
                id="ath-avail-games"
                value={form.availabilityGames}
                onChange={(e) => set({ availabilityGames: e.target.value })}
                placeholder="Ex.: disponível aos finais de semana para campeonatos"
                maxLength={300}
                className="mt-1"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 space-y-4">
            <h2 className="font-semibold">Experiência e preferências</h2>
            <div>
              <Label htmlFor="ath-exp">Experiência</Label>
              <Textarea
                id="ath-exp"
                value={form.experience}
                onChange={(e) => set({ experience: e.target.value })}
                placeholder="Ex.: 4 anos em liga amadora municipal"
                maxLength={500}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="ath-team-types">Tipo de equipe preferido</Label>
              <Select
                value={form.preferredTeamTypes}
                onValueChange={(v) => set({ preferredTeamTypes: v })}
              >
                <SelectTrigger id="ath-team-types" className="mt-1">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_TYPE_PREFERENCES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="ath-info">Informações adicionais</Label>
              <Textarea
                id="ath-info"
                value={form.additionalInfo}
                onChange={(e) => set({ additionalInfo: e.target.value })}
                maxLength={500}
                className="mt-1"
              />
            </div>
            <div className="flex items-start justify-between gap-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3">
              <div>
                <Label htmlFor="ath-passport" className="text-sm">
                  Vincular Passaporte Esportivo
                </Label>
                <p className="mt-0.5 text-xs text-purple-200/70">
                  Se você já preencheu seu Passaporte, as equipes verão seu
                  histórico verificado.
                </p>
              </div>
              <Switch
                id="ath-passport"
                checked={form.passportLinked}
                onCheckedChange={(checked) => set({ passportLinked: checked })}
              />
            </div>
          </div>

          <OpportunityHeroButton
            type="submit"
            disabled={submitting}
            className="w-full justify-center"
            ariaLabel="Publicar procura de equipe"
          >
            {submitting ? (
              <Loader2
                className="h-4 w-4 animate-spin text-white"
                aria-hidden
              />
            ) : (
              <Send className="h-4 w-4 text-amber-100" aria-hidden />
            )}
            {submitting ? "Publicando…" : "Publicar vaga ✨"}
          </OpportunityHeroButton>
          <p className="text-center text-xs text-purple-200/60">
            Ao publicar, você concorda em receber interesses de equipes
            verificadas. Nunca enviamos seus dados pessoais.
          </p>
        </form>

        <div className="mt-6 text-center">
          <GoldSoftButton
            onClick={() => navigate("/oportunidades/meus-matches")}
            ariaLabel="Ir para Meus Matches"
          >
            Ver Meus Matches
          </GoldSoftButton>
        </div>
      </div>
    </div>
  )
}
