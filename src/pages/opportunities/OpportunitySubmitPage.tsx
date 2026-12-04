// Central de Oportunidades — Fase C1 — envio pelo organizador/parceiro
// autenticado (organizer_profiles validado). A oportunidade nasce como
// rascunho/aguardando verificação — NUNCA publicada automaticamente
// (garantido server-side pelo RPC opportunity_submit_for_verification).
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { organizerService } from "@/services/organizers"
import {
  OPPORTUNITY_GENDER_OPTIONS,
  OPPORTUNITY_LEVEL_LABELS,
  OPPORTUNITY_LEVEL_OPTIONS,
  OPPORTUNITY_SPORT_OPTIONS,
  OPPORTUNITY_TYPE_LABELS,
  OPPORTUNITY_TYPE_OPTIONS,
  opportunityService,
  type OpportunityStatus,
  type SportOpportunity,
} from "@/services/opportunities"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

const STATUS_BADGE_STYLES: Record<OpportunityStatus, string> = {
  rascunho: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  aguardando_verificacao: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  em_analise: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  verificada: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  publicada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejeitada: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  expirada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  suspensa: "bg-orange-500/15 text-orange-300 border-orange-500/30",
}

interface FormState {
  title: string
  description: string
  opportunityType: string
  opportunityTypeOther: string
  sport: string
  level: string
  ageMin: string
  ageMax: string
  gender: string
  country: string
  state: string
  city: string
  organizationName: string
  requirements: string
  applicationInstructions: string
  applicationUrl: string
  applicationDeadline: string
  source: string
  legitimacyEvidence: string
  imageUrls: string
  documentUrls: string
}

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  opportunityType: "",
  opportunityTypeOther: "",
  sport: "",
  level: "",
  ageMin: "",
  ageMax: "",
  gender: "qualquer",
  country: "Brasil",
  state: "",
  city: "",
  organizationName: "",
  requirements: "",
  applicationInstructions: "",
  applicationUrl: "",
  applicationDeadline: "",
  source: "",
  legitimacyEvidence: "",
  imageUrls: "",
  documentUrls: "",
}

export default function OpportunitySubmitPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [mine, setMine] = useState<SportOpportunity[]>([])
  const [eligibility, setEligibility] = useState<{
    eligible: boolean
    reason: string
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [loadingMine, setLoadingMine] = useState(true)
  const [organizerProfileId, setOrganizerProfileId] = useState<string | null>(
    null,
  )

  const update = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const loadMine = useCallback(async () => {
    setLoadingMine(true)
    const [list, allowed, profile] = await Promise.all([
      opportunityService.mySubmissions(),
      opportunityService.canSubmit(),
      organizerService.getMine(),
    ])
    setMine(list)
    setEligibility(allowed)
    setOrganizerProfileId(profile.data?.id ?? null)
    setLoadingMine(false)
  }, [])

  useEffect(() => {
    void loadMine()
  }, [loadMine])

  const submit = useCallback(async () => {
    if (form.title.trim().length < 8) {
      toast({
        title: "Título muito curto",
        description: "Escreva um título com ao menos 8 caracteres.",
        variant: "destructive",
      })
      return
    }
    if (form.description.trim().length < 40) {
      toast({
        title: "Descrição muito curta",
        description: "Descreva a oportunidade com ao menos 40 caracteres.",
        variant: "destructive",
      })
      return
    }
    if (!form.opportunityType) {
      toast({
        title: "Tipo obrigatório",
        description: "Selecione o tipo de oportunidade.",
        variant: "destructive",
      })
      return
    }
    if (
      form.opportunityType === "outra" &&
      form.opportunityTypeOther.trim().length < 3
    ) {
      toast({
        title: "Categoria obrigatória",
        description: "Descreva a outra categoria de oportunidade.",
        variant: "destructive",
      })
      return
    }
    if (!form.sport) {
      toast({
        title: "Modalidade obrigatória",
        description: "Selecione a modalidade esportiva.",
        variant: "destructive",
      })
      return
    }
    if (!form.organizationName.trim()) {
      toast({
        title: "Organização obrigatória",
        description: "Informe o clube, instituição ou organização responsável.",
        variant: "destructive",
      })
      return
    }
    if (!form.legitimacyEvidence.trim()) {
      toast({
        title: "Evidências obrigatórias",
        description:
          "A verificação exige evidências de legitimidade (site oficial, CNPJ, contato institucional…).",
        variant: "destructive",
      })
      return
    }
    if (
      form.applicationUrl &&
      !/^https?:\/\//i.test(form.applicationUrl.trim())
    ) {
      toast({
        title: "Link inválido",
        description:
          "O link de inscrição deve começar com http:// ou https://.",
        variant: "destructive",
      })
      return
    }

    setSubmitting(true)
    const result = await opportunityService.submit({
      title: form.title.trim(),
      description: form.description.trim(),
      opportunity_type: form.opportunityType,
      opportunity_type_other:
        form.opportunityType === "outra"
          ? form.opportunityTypeOther.trim()
          : null,
      sport: form.sport,
      category: null,
      level: (form.level ||
        "amador") as typeof OPPORTUNITY_LEVEL_OPTIONS[number],
      organizer_profile_id: organizerProfileId ?? null,
      age_min: form.ageMin ? Number(form.ageMin) : null,
      age_max: form.ageMax ? Number(form.ageMax) : null,
      gender: form.gender && form.gender !== "qualquer" ? form.gender : null,
      country: form.country.trim() || "Brasil",
      state: form.state.trim() || null,
      city: form.city.trim() || null,
      organization_name: form.organizationName.trim(),
      requirements: form.requirements.trim() || null,
      application_instructions: form.applicationInstructions.trim() || null,
      application_url: form.applicationUrl.trim() || null,
      application_deadline: form.applicationDeadline || null,
      source: form.source.trim() || null,
      legitimacy_evidence: form.legitimacyEvidence.trim(),
      image_urls: form.imageUrls
        .split(/[\n,]/)
        .map((url) => url.trim())
        .filter(Boolean),
      document_urls: form.documentUrls
        .split(/[\n,]/)
        .map((url) => url.trim())
        .filter(Boolean),
    })
    setSubmitting(false)
    if (result.ok) {
      toast({
        title: "Oportunidade enviada",
        description:
          "Ela nasce como AGUARDANDO VERIFICAÇÃO — nada é publicado automaticamente.",
      })
      setForm(EMPTY_FORM)
      await loadMine()
    } else {
      toast({
        title: "Não foi possível enviar",
        description: result.error ?? "Erro inesperado",
        variant: "destructive",
      })
    }
  }, [form, loadMine, organizerProfileId, toast])

  const canSubmitNow = eligibility?.eligible ?? false

  const mineBadge = (status: OpportunityStatus): string =>
    STATUS_BADGE_STYLES[status]

  const typeLabel = (item: SportOpportunity): string =>
    item.opportunity_type === "outra" && item.opportunity_type_other
      ? item.opportunity_type_other
      : OPPORTUNITY_TYPE_LABELS[item.opportunity_type]

  const selectedTypeLabel = useMemo(
    () =>
      form.opportunityType === "outra" && form.opportunityTypeOther
        ? form.opportunityTypeOther
        : form.opportunityType
          ? OPPORTUNITY_TYPE_LABELS[
              (form.opportunityType as keyof typeof OPPORTUNITY_TYPE_LABELS)
            ]
          : "",
    [form.opportunityType, form.opportunityTypeOther],
  )

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold">Enviar oportunidade</h1>
            <p className="text-sm text-muted-foreground">
              Central de Oportunidades — envio para organizadores e parceiros
              verificados.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>

        {loadingMine ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Verificando seu cadastro de organizador…
            </CardContent>
          </Card>
        ) : !canSubmitNow ? (
          <Card className="border-amber-500/30">
            <CardContent className="py-6 space-y-2 text-sm">
              <Badge
                variant="outline"
                className="border-amber-500/40 text-amber-400"
              >
                Envio indisponível
              </Badge>
              <p>{eligibility?.reason}</p>
              <p className="text-muted-foreground">
                Somente organizadores/parceiros com cadastro validado podem
                enviar oportunidades. Comece pelo cadastro em{" "}
                <strong>Arena Go → Organizador</strong>.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/arena/organizador")}
              >
                Ir para o cadastro de organizador
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="opp-title">Título *</Label>
                  <Input
                    id="opp-title"
                    value={form.title}
                    onChange={(e) => update("title", e.target.value)}
                    placeholder="Ex: Peneira de futebol sub-17 — Grêmio Novo Horizonte"
                    maxLength={160}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-description">Descrição *</Label>
                  <Textarea
                    id="opp-description"
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    rows={5}
                    placeholder="Descreva a oportunidade, o que é oferecido e como funciona…"
                    maxLength={4000}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Tipo de oportunidade *</Label>
                    <Select
                      value={form.opportunityType}
                      onValueChange={(v) => update("opportunityType", v)}
                    >
                      <SelectTrigger aria-label="Tipo de oportunidade">
                        <SelectValue placeholder="Selecione…" />
                      </SelectTrigger>
                      <SelectContent>
                        {OPPORTUNITY_TYPE_OPTIONS.map((type) => (
                          <SelectItem key={type} value={type}>
                            {OPPORTUNITY_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {form.opportunityType === "outra" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="opp-type-other">Outra categoria *</Label>
                      <Input
                        id="opp-type-other"
                        value={form.opportunityTypeOther}
                        onChange={(e) =>
                          update("opportunityTypeOther", e.target.value)
                        }
                        placeholder="Descreva a categoria…"
                        maxLength={80}
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label>Modalidade esportiva *</Label>
                    <Select
                      value={form.sport}
                      onValueChange={(v) => update("sport", v)}
                    >
                      <SelectTrigger aria-label="Modalidade esportiva">
                        <SelectValue placeholder="Selecione…" />
                      </SelectTrigger>
                      <SelectContent>
                        {OPPORTUNITY_SPORT_OPTIONS.map((sport) => (
                          <SelectItem key={sport} value={sport}>
                            {sport}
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
                        {OPPORTUNITY_LEVEL_OPTIONS.map((level) => (
                          <SelectItem key={level} value={level}>
                            {OPPORTUNITY_LEVEL_LABELS[level]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {selectedTypeLabel && (
                  <p className="text-xs text-muted-foreground">
                    Tipo selecionado: {selectedTypeLabel}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 space-y-4">
                <h2 className="text-sm font-semibold">Participantes</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-age-min">Idade mínima</Label>
                    <Input
                      id="opp-age-min"
                      inputMode="numeric"
                      value={form.ageMin}
                      onChange={(e) => update("ageMin", e.target.value)}
                      placeholder="Ex: 14"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-age-max">Idade máxima</Label>
                    <Input
                      id="opp-age-max"
                      inputMode="numeric"
                      value={form.ageMax}
                      onChange={(e) => update("ageMax", e.target.value)}
                      placeholder="Ex: 17"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Gênero</Label>
                    <Select
                      value={form.gender}
                      onValueChange={(v) => update("gender", v)}
                    >
                      <SelectTrigger aria-label="Gênero">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {OPPORTUNITY_GENDER_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 space-y-4">
                <h2 className="text-sm font-semibold">Local e organização</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-country">País</Label>
                    <Input
                      id="opp-country"
                      value={form.country}
                      onChange={(e) => update("country", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-state">Estado</Label>
                    <Input
                      id="opp-state"
                      value={form.state}
                      onChange={(e) => update("state", e.target.value)}
                      placeholder="Ex: SP"
                      maxLength={2}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-city">Cidade</Label>
                    <Input
                      id="opp-city"
                      value={form.city}
                      onChange={(e) => update("city", e.target.value)}
                      placeholder="Ex: São Paulo"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-org">
                    Clube / instituição / organização *
                  </Label>
                  <Input
                    id="opp-org"
                    value={form.organizationName}
                    onChange={(e) => update("organizationName", e.target.value)}
                    placeholder="Nome oficial da organização responsável"
                    maxLength={160}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-4 space-y-4">
                <h2 className="text-sm font-semibold">
                  Requisitos, inscrição e evidências
                </h2>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-req">
                    Requisitos e critérios de participação
                  </Label>
                  <Textarea
                    id="opp-req"
                    value={form.requirements}
                    onChange={(e) => update("requirements", e.target.value)}
                    rows={3}
                    placeholder="Ex: atletas nascidos a partir de 2008; documentação em dia…"
                    maxLength={2000}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-instructions">
                    Instruções de inscrição
                  </Label>
                  <Textarea
                    id="opp-instructions"
                    value={form.applicationInstructions}
                    onChange={(e) =>
                      update("applicationInstructions", e.target.value)
                    }
                    rows={3}
                    placeholder="Como o candidato deve se inscrever…"
                    maxLength={2000}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-url">Link de inscrição</Label>
                    <Input
                      id="opp-url"
                      type="url"
                      value={form.applicationUrl}
                      onChange={(e) => update("applicationUrl", e.target.value)}
                      placeholder="https://…"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="opp-deadline">Prazo de inscrição</Label>
                    <Input
                      id="opp-deadline"
                      type="date"
                      value={form.applicationDeadline}
                      onChange={(e) =>
                        update("applicationDeadline", e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-source">Fonte da oportunidade</Label>
                  <Input
                    id="opp-source"
                    value={form.source}
                    onChange={(e) => update("source", e.target.value)}
                    placeholder="Ex: site oficial do clube"
                    maxLength={160}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-evidence">
                    Evidências de legitimidade *
                  </Label>
                  <Textarea
                    id="opp-evidence"
                    value={form.legitimacyEvidence}
                    onChange={(e) =>
                      update("legitimacyEvidence", e.target.value)
                    }
                    rows={3}
                    placeholder="Site oficial, CNPJ, redes verificadas, contato institucional… A verificação depende disso."
                    maxLength={2000}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-images">
                    Imagens (URLs, uma por linha)
                  </Label>
                  <Textarea
                    id="opp-images"
                    value={form.imageUrls}
                    onChange={(e) => update("imageUrls", e.target.value)}
                    rows={2}
                    placeholder={"https://…\nhttps://…"}
                    maxLength={2000}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="opp-docs">
                    Documentos (URLs, uma por linha)
                  </Label>
                  <Textarea
                    id="opp-docs"
                    value={form.documentUrls}
                    onChange={(e) => update("documentUrls", e.target.value)}
                    rows={2}
                    placeholder="https://…"
                    maxLength={2000}
                  />
                </div>
              </CardContent>
            </Card>

            <Button
              className="w-full"
              size="lg"
              onClick={() => void submit()}
              disabled={submitting}
            >
              {submitting ? "Enviando…" : "Enviar para verificação"}
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              Ao enviar, a oportunidade entra como{" "}
              <strong>aguardando verificação</strong>. A publicação depende de
              aprovação administrativa — nada é publicado automaticamente.
            </p>

            {mine.length > 0 && (
              <Card>
                <CardContent className="pt-4 space-y-3">
                  <h2 className="text-sm font-semibold">
                    Minhas oportunidades ({mine.length})
                  </h2>
                  {mine.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 space-y-1"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium truncate">
                          {item.title}
                        </span>
                        <Badge
                          variant="outline"
                          className={mineBadge(item.status)}
                        >
                          {item.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {typeLabel(item)} · {item.sport} · enviada em{" "}
                        {dateFormatter.format(new Date(item.created_at))}
                      </div>
                      {item.correction_requested && (
                        <div className="text-xs text-amber-400">
                          Correção solicitada: {item.correction_requested}
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}
