// Central de Oportunidades — Onda 2 — "Meu time está procurando atletas".
// Formulário GRATUITO (sem cobrança alguma) que envia via RPC SECURITY
// DEFINER team_seeking_submit (payload p_payload). O anúncio nasce
// 'aguardando_verificacao' — NADA é publicado automaticamente (server-side).
// Somente o catálogo local de posições é usado (sport-positions-catalog),
// mesclando com a tabela sport_positions quando existir.
import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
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
import { seekingService } from "@/services/sport-match"
import type { TeamSeekingSubmitInput } from "@/services/sport-match"
import { SportPositionAutocomplete } from "./match-form-controls"
import {
  CATEGORY_OPTIONS,
  COMPENSATION_OPTIONS,
  GENDER_OPTIONS,
  TEAM_TYPE_OPTIONS,
  MatchPageShell,
} from "./match-shared"
import { usePositionOptions } from "./use-position-options"

interface TeamFormState {
  teamName: string
  teamIdentification: string
  teamType: string
  sport: string
  positionSought: string
  positionOther: string
  quantity: string
  category: string
  ageMin: string
  ageMax: string
  gender: string
  level: string
  state: string
  city: string
  trainingLocation: string
  trainingDays: string
  trainingTime: string
  gameAvailability: string
  requirements: string
  desiredExperience: string
  acceptsBeginners: boolean
  compensationType: string
  compensationNotes: string
  additionalInfo: string
  validUntil: string
  responsibleName: string
  responsibleRole: string
  responsibleContact: string
  activityEvidence: string
}

const EMPTY_FORM: TeamFormState = {
  teamName: "",
  teamIdentification: "",
  teamType: "",
  sport: "",
  positionSought: "",
  positionOther: "",
  quantity: "1",
  category: "",
  ageMin: "",
  ageMax: "",
  gender: "",
  level: "",
  state: "",
  city: "",
  trainingLocation: "",
  trainingDays: "",
  trainingTime: "",
  gameAvailability: "",
  requirements: "",
  desiredExperience: "",
  acceptsBeginners: false,
  compensationType: "voluntario",
  compensationNotes: "",
  additionalInfo: "",
  validUntil: "",
  responsibleName: "",
  responsibleRole: "",
  responsibleContact: "",
  activityEvidence: "",
}

const LEVEL_OPTIONS = [
  { value: "profissional", label: "Profissional" },
  { value: "semiprofissional", label: "Semiprofissional" },
  { value: "amador", label: "Amador" },
  { value: "recreativo", label: "Recreativo" },
  { value: "escolar", label: "Escolar" },
  { value: "universitario", label: "Universitário" },
] as const

const SPORT_OPTIONS = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei",
  "Vôlei de praia",
  "Handebol",
  "Rugby",
  "Beach tênis",
  "Padel",
  "Natação",
  "Atletismo",
  "Tênis",
  "Judô",
  "Jiu-Jitsu",
  "Artes marciais",
  "Ciclismo",
  "Ginástica",
  "Esportes paralímpicos",
] as const

/** Modalidade da outra etapa (catálogo OPPORTUNITY_SPORT_OPTIONS). */
const OPPORTUNITY_SPORTS: readonly string[] = SPORT_OPTIONS

export default function TeamSeekingFormPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [form, setForm] = useState<TeamFormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const update = useCallback(
    <K extends keyof TeamFormState>(key: K, value: TeamFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const positionOptions = usePositionOptions(form.sport)

  const submit = useCallback(async () => {
    if (form.teamName.trim().length < 2) {
      toast({
        title: "Nome da equipe obrigatório",
        description: "Informe o nome do time como é conhecido.",
        variant: "destructive",
      })
      return
    }
    if (!form.sport) {
      toast({
        title: "Modalidade obrigatória",
        description: "Selecione a modalidade em que o time procura atletas.",
        variant: "destructive",
      })
      return
    }
    if (!form.positionSought && !form.positionOther.trim()) {
      toast({
        title: "Posição/função obrigatória",
        description:
          "Escolha uma posição da modalidade ou descreva uma função personalizada.",
        variant: "destructive",
      })
      return
    }
    if (!form.city.trim() || !form.state.trim()) {
      toast({
        title: "Cidade e estado obrigatórios",
        description:
          "Informe onde o time treina — sem isso não é possível calcular matches.",
        variant: "destructive",
      })
      return
    }
    if (!form.responsibleName.trim() || !form.responsibleContact.trim()) {
      toast({
        title: "Responsável obrigatório",
        description:
          "Informe o nome e o contato do responsável (usados só para verificação — nunca publicados).",
        variant: "destructive",
      })
      return
    }
    if (!form.activityEvidence.trim()) {
      toast({
        title: "Evidências de atividade obrigatórias",
        description:
          "Descreva como o time comprova atividade (rede oficial, liga, resultados recentes…). A verificação depende disso.",
        variant: "destructive",
      })
      return
    }
    if (form.validUntil) {
      const chosen = new Date(`${form.validUntil}T23:59:59`)
      if (Number.isNaN(chosen.getTime()) || chosen.getTime() < Date.now()) {
        toast({
          title: "Prazo inválido",
          description: "Escolha uma data futura para o prazo do anúncio.",
          variant: "destructive",
        })
        return
      }
    }

    const payload: TeamSeekingSubmitInput = {
      team_name: form.teamName.trim(),
      team_identification: form.teamIdentification.trim() || null,
      team_type: form.teamType || "amadora",
      sport: form.sport,
      position_sought: form.positionSought || "personalizada",
      position_other: form.positionOther.trim() || null,
      quantity: Math.max(1, Number(form.quantity) || 1),
      category: form.category || null,
      age_min: form.ageMin ? Number(form.ageMin) : null,
      age_max: form.ageMax ? Number(form.ageMax) : null,
      gender: form.gender || null,
      level: form.level || null,
      state: form.state.trim().toUpperCase(),
      city: form.city.trim(),
      training_location: form.trainingLocation.trim() || null,
      training_days: form.trainingDays.trim() || null,
      training_time: form.trainingTime.trim() || null,
      game_availability: form.gameAvailability.trim() || null,
      requirements: form.requirements.trim() || null,
      desired_experience: form.desiredExperience.trim() || null,
      accepts_beginners: form.acceptsBeginners,
      compensation_type: form.compensationType,
      compensation_notes: form.compensationNotes.trim() || null,
      additional_info: form.additionalInfo.trim() || null,
      valid_until: form.validUntil || null,
      responsible_name: form.responsibleName.trim(),
      responsible_role: form.responsibleRole.trim() || "responsável",
      responsible_contact: form.responsibleContact.trim(),
      activity_evidence: form.activityEvidence.trim(),
    }

    setSubmitting(true)
    const result = await seekingService.submitTeamSeeking(payload)
    setSubmitting(false)
    if (result.ok) {
      toast({
        title: result.reativado
          ? "Anúncio reativado"
          : result.duplicado
            ? "Você já tem um anúncio igual ativo"
            : "Anúncio enviado",
        description: result.duplicado
          ? "Ele segue em verificação — nada é publicado automaticamente."
          : "Ele nasce como AGUARDANDO VERIFICAÇÃO — nada é publicado automaticamente. Acompanhe em Meus Matches.",
      })
      if (result.duplicado) return
      navigate("/oportunidades/meus-matches")
    } else {
      toast({
        title: "Não foi possível enviar",
        description: result.error ?? "Erro inesperado",
        variant: "destructive",
      })
    }
  }, [form, navigate, toast])

  return (
    <MatchPageShell
      title="Meu time está procurando atletas"
      subtitle="Publicação gratuita — sem cobrança alguma. O anúncio passa por verificação antes de aparecer nas buscas."
    >
      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-4">
          <h2 className="text-sm font-semibold">Equipe</h2>
          <div className="space-y-1.5">
            <Label htmlFor="ts-team-name">Nome da equipe *</Label>
            <Input
              id="ts-team-name"
              value={form.teamName}
              onChange={(e) => update("teamName", e.target.value)}
              placeholder="Como o time é conhecido"
              maxLength={120}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ts-team-ident">
                Como identificar o time (opcional)
              </Label>
              <Input
                id="ts-team-ident"
                value={form.teamIdentification}
                onChange={(e) => update("teamIdentification", e.target.value)}
                placeholder="Ex: sigla, apelido, cidade-sede"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo de equipe</Label>
              <Select
                value={form.teamType}
                onValueChange={(v) => update("teamType", v)}
              >
                <SelectTrigger aria-label="Tipo de equipe">
                  <SelectValue placeholder="Selecione…" />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-4">
          <h2 className="text-sm font-semibold">Vaga esportiva</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Modalidade *</Label>
              <Select
                value={form.sport}
                onValueChange={(v) =>
                  setForm((prev) => ({
                    ...prev,
                    sport: v,
                    positionSought: "",
                    positionOther: "",
                  }))
                }
              >
                <SelectTrigger aria-label="Modalidade">
                  <SelectValue placeholder="Selecione…" />
                </SelectTrigger>
                <SelectContent>
                  {OPPORTUNITY_SPORTS.map((sport) => (
                    <SelectItem key={sport} value={sport}>
                      {sport}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <SportPositionAutocomplete
              id="ts-position"
              label="Posição / especialidade procurada"
              modalidade={form.sport}
              options={positionOptions}
              value={form.positionSought}
              otherValue={form.positionOther}
              onValueChange={(value) => update("positionSought", value)}
              onOtherChange={(value) => update("positionOther", value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="ts-quantity">Quantidade de atletas</Label>
              <Input
                id="ts-quantity"
                inputMode="numeric"
                value={form.quantity}
                onChange={(e) => update("quantity", e.target.value)}
                placeholder="Ex: 2"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria / faixa etária</Label>
              <Select
                value={form.category}
                onValueChange={(v) => update("category", v)}
              >
                <SelectTrigger aria-label="Categoria">
                  <SelectValue placeholder="Selecione…" />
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
            <div className="space-y-1.5">
              <Label htmlFor="ts-age-min">Idade mínima</Label>
              <Input
                id="ts-age-min"
                inputMode="numeric"
                value={form.ageMin}
                onChange={(e) => update("ageMin", e.target.value)}
                placeholder="Ex: 16"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-age-max">Idade máxima</Label>
              <Input
                id="ts-age-max"
                inputMode="numeric"
                value={form.ageMax}
                onChange={(e) => update("ageMax", e.target.value)}
                placeholder="Ex: 19"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Gênero (quando aplicável)</Label>
              <Select
                value={form.gender}
                onValueChange={(v) => update("gender", v)}
              >
                <SelectTrigger aria-label="Gênero">
                  <SelectValue placeholder="Selecione…" />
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
            <div className="space-y-1.5">
              <Label>Nível</Label>
              <Select
                value={form.level}
                onValueChange={(v) => update("level", v)}
              >
                <SelectTrigger aria-label="Nível">
                  <SelectValue placeholder="Selecione…" />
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
          </div>
          <div className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="space-y-0.5">
              <Label htmlFor="ts-beginners">Aceita atletas iniciantes</Label>
              <p className="text-xs text-muted-foreground">
                Marque se o time aceita quem está começando na modalidade.
              </p>
            </div>
            <Switch
              id="ts-beginners"
              checked={form.acceptsBeginners}
              onCheckedChange={(checked) => update("acceptsBeginners", checked)}
              aria-label="Aceita atletas iniciantes"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ts-requirements">Requisitos</Label>
              <Textarea
                id="ts-requirements"
                value={form.requirements}
                onChange={(e) => update("requirements", e.target.value)}
                rows={3}
                placeholder="Ex: disponibilidade para 3 treinos/semana; documentação em dia…"
                maxLength={2000}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-experience">Experiência desejada</Label>
              <Textarea
                id="ts-experience"
                value={form.desiredExperience}
                onChange={(e) => update("desiredExperience", e.target.value)}
                rows={3}
                placeholder="Ex: já ter jogado liga municipal…"
                maxLength={1000}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-4">
          <h2 className="text-sm font-semibold">Local e rotina de treinos</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ts-state">Estado (UF) *</Label>
              <Input
                id="ts-state"
                value={form.state}
                onChange={(e) => update("state", e.target.value.toUpperCase())}
                placeholder="Ex: SP"
                maxLength={2}
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-city">Cidade *</Label>
              <Input
                id="ts-city"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
                placeholder="Ex: São Paulo"
                autoComplete="off"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-local">Local de treino</Label>
              <Input
                id="ts-local"
                value={form.trainingLocation}
                onChange={(e) => update("trainingLocation", e.target.value)}
                placeholder="Ex: quadra do clube X (endereço completo NUNCA é publicado)"
                maxLength={160}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ts-days">Dias de treino</Label>
              <Input
                id="ts-days"
                value={form.trainingDays}
                onChange={(e) => update("trainingDays", e.target.value)}
                placeholder="Ex: terças e quintas"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-time">Horário</Label>
              <Input
                id="ts-time"
                value={form.trainingTime}
                onChange={(e) => update("trainingTime", e.target.value)}
                placeholder="Ex: 19h30"
                maxLength={40}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-games">Disponibilidade p/ jogos</Label>
              <Input
                id="ts-games"
                value={form.gameAvailability}
                onChange={(e) => update("gameAvailability", e.target.value)}
                placeholder="Ex: fins de semana"
                maxLength={80}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-4">
          <h2 className="text-sm font-semibold">O que o time oferece</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Ajuda de custo / voluntariado</Label>
              <Select
                value={form.compensationType}
                onValueChange={(v) => update("compensationType", v)}
              >
                <SelectTrigger aria-label="Ajuda de custo ou voluntariado">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COMPENSATION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-comp-notes">Detalhes do apoio</Label>
              <Input
                id="ts-comp-notes"
                value={form.compensationNotes}
                onChange={(e) => update("compensationNotes", e.target.value)}
                placeholder="Ex: transporte nos jogos, material…"
                maxLength={200}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ts-additional">Informações adicionais</Label>
            <Textarea
              id="ts-additional"
              value={form.additionalInfo}
              onChange={(e) => update("additionalInfo", e.target.value)}
              rows={3}
              placeholder="Algo mais que atletas devam saber…"
              maxLength={2000}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ts-valid-until">
                Prazo de validade do anúncio
              </Label>
              <Input
                id="ts-valid-until"
                type="date"
                value={form.validUntil}
                onChange={(e) => update("validUntil", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/10 bg-white/5">
        <CardContent className="pt-4 space-y-4">
          <h2 className="text-sm font-semibold">Responsável e verificação</h2>
          <p className="text-xs text-muted-foreground">
            Estes dados NUNCA são publicados — servem apenas para a equipe
            Goplay verificar a legitimidade do anúncio.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ts-resp-name">Nome do responsável *</Label>
              <Input
                id="ts-resp-name"
                value={form.responsibleName}
                onChange={(e) => update("responsibleName", e.target.value)}
                autoComplete="name"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-resp-role">Papel no time</Label>
              <Input
                id="ts-resp-role"
                value={form.responsibleRole}
                onChange={(e) => update("responsibleRole", e.target.value)}
                placeholder="Ex: técnico, dirigente"
                maxLength={60}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ts-resp-contact">Contato do responsável *</Label>
              <Input
                id="ts-resp-contact"
                type="tel"
                value={form.responsibleContact}
                onChange={(e) => update("responsibleContact", e.target.value)}
                autoComplete="tel"
                placeholder="Telefone ou e-mail institucional"
                maxLength={120}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ts-evidence">Evidências de atividade *</Label>
            <Textarea
              id="ts-evidence"
              value={form.activityEvidence}
              onChange={(e) => update("activityEvidence", e.target.value)}
              rows={3}
              placeholder="Rede oficial, liga/federação, resultados recentes, link do clube… A verificação depende disso."
              maxLength={2000}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-purple-600/90 text-white hover:bg-purple-600">
          100% gratuito
        </Badge>
        <Badge variant="outline" className="border-amber-300/40 text-amber-200">
          Publicação após verificação
        </Badge>
      </div>

      <Button
        className="w-full"
        size="lg"
        onClick={() => void submit()}
        disabled={submitting}
      >
        {submitting ? "Enviando…" : "Enviar anúncio para verificação"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Ao enviar, o anúncio entra como <strong>aguardando verificação</strong>.
        Nada é publicado automaticamente e você pode pausar ou encerrar a
        procura a qualquer momento em Meus Matches.
      </p>
    </MatchPageShell>
  )
}
