// Painel admin: gerenciar competições amadoras (criar/editar/validar) + indicadores reais.
// Nenhum dado fictício: situação e datas só são salvas se houver fonte informada.
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Trophy,
  RefreshCw,
  Plus,
  Pencil,
  ShieldCheck,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import {
  competitionsService,
  ARENA_COMPETITION_SITUATIONS,
  type ArenaCompetitionInput,
} from "@/services/arena-competitions"
import type { ArenaCompetition } from "@/types/arena-competitions"

const SITUATION_OPTIONS = [...ARENA_COMPETITION_SITUATIONS, "A confirmar"]

// 3.7.4 — estados de validação da pesquisa nacional (espelham o types.ts).
const VALIDATION_STATES = [
  "Encontrada",
  "Em verificação",
  "Confirmada",
  "Aguardando organizador",
  "Desatualizada",
  "Encerrada",
] as const

/** Espelha o retorno de competitionsService.adminStats (indicadores reais). */
interface Stats {
  total: number
  found: number
  confirmed: number
  awaitingValidation: number
  active: number
  upcoming: number
  ended: number
  statesCount: number
  citiesCount: number
  sportsCount: number
  organizersCount: number
  states: string[]
  cities: string[]
  sports: string[]
}

function emptyInput(): ArenaCompetitionInput {
  return {
    name: "",
    sport: "Várzea/Futebol amador",
    organizer: "",
    country: "Brasil",
    state: "SP",
    city: "",
    category: "",
    gender: "",
    description: "",
    situation: "A confirmar",
    source_name: "",
    source_url: "",
    official_url: "",
    verified: false,
  }
}

export function AdminArenaCompetitions() {
  const { toast } = useToast()
  const [items, setItems] = useState<ArenaCompetition[]>([])
  const [stats, setStats] = useState<Stats>({
    total: 0,
    found: 0,
    confirmed: 0,
    awaitingValidation: 0,
    active: 0,
    upcoming: 0,
    ended: 0,
    statesCount: 0,
    citiesCount: 0,
    sportsCount: 0,
    organizersCount: 0,
    states: [],
    cities: [],
    sports: [],
  })
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ArenaCompetition | null>(null)
  const [form, setForm] = useState<ArenaCompetitionInput>(emptyInput())
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [list, s] = await Promise.all([
      competitionsService.adminListAll(),
      competitionsService.adminStats(),
    ])
    setItems(list)
    setStats(s)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyInput())
    setModalOpen(true)
  }

  const openEdit = (c: ArenaCompetition) => {
    setEditing(c)
    setForm({
      name: c.name,
      sport: c.sport,
      organizer: c.organizer ?? "",
      country: c.country ?? "Brasil",
      state: c.state ?? "SP",
      city: c.city ?? "",
      region: c.region ?? "",
      district: c.district ?? "",
      category: c.category ?? "",
      gender: c.gender ?? "",
      age_group: c.age_group ?? "",
      level: c.level ?? "",
      division: c.division ?? "",
      season: c.season ?? "",
      start_date: c.start_date ?? "",
      end_date: c.end_date ?? "",
      situation: c.situation,
      description: c.description ?? "",
      regulation_url: c.regulation_url ?? "",
      official_url: c.official_url ?? "",
      source_name: c.source_name ?? "",
      source_url: c.source_url ?? "",
      verified: c.verified,
      validation_status: c.validation_status,
      validation_state: c.validation_state,
    })
    setModalOpen(true)
  }

  const save = async () => {
    if (!form.name.trim() || !form.source_url.trim()) {
      toast({
        title: "Dados incompletos",
        description:
          "Nome e URL da fonte pública são obrigatórios — nenhuma competição é cadastrada sem evidência.",
        variant: "destructive",
      })
      return
    }
    setSaving(true)
    const result = editing
      ? await competitionsService.adminUpdate(editing.id, form)
      : await competitionsService.adminCreate(form)
    setSaving(false)
    if (result.error) {
      toast({
        title: editing ? "Erro ao atualizar" : "Erro ao criar",
        description: result.error.message,
        variant: "destructive",
      })
      return
    }
    toast({
      title: editing ? "Competição atualizada" : "Competição criada",
      description: form.name,
    })
    setModalOpen(false)
    void load()
  }

  const toggleValidation = async (c: ArenaCompetition) => {
    const validating = c.validation_status !== "validada"
    const { error } = await competitionsService.adminUpdate(c.id, {
      validation_status: validating ? "validada" : "pendente",
      verified: validating,
      validation_state: validating ? "Confirmada" : "Encontrada",
    })
    if (error) {
      toast({
        title: "Erro ao validar",
        description: error.message,
        variant: "destructive",
      })
      return
    }
    toast({
      title: validating
        ? `Competição marcada como Confirmada`
        : `Competição marcada como pendente (Encontrada)`,
    })
    void load()
  }

  const statCards = useMemo(
    () => [
      { label: "Identificadas", value: stats.total },
      { label: "Encontradas", value: stats.found },
      { label: "Confirmadas", value: stats.confirmed },
      { label: "Aguardando validação", value: stats.awaitingValidation },
      { label: "Ativas / Em andamento", value: stats.active },
      { label: "Futuras / Programadas", value: stats.upcoming },
      { label: "Encerradas", value: stats.ended },
      { label: "Estados contemplados", value: stats.statesCount },
      { label: "Cidades contempladas", value: stats.citiesCount },
      { label: "Modalidades identificadas", value: stats.sportsCount },
      { label: "Organizadores identificados", value: stats.organizersCount },
    ],
    [stats],
  )

  return (
    <div className="space-y-4">
      {/* Indicadores reais (calculados do banco, sem valores fixos) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-primary">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold flex items-center gap-2">
          <Trophy className="w-4 h-4 text-primary" />
          Competições Amadoras ({items.length})
        </h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Nova competição
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-muted-foreground flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-primary" />
          Carregando competições...
        </div>
      ) : items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-10 text-center text-muted-foreground">
            Nenhuma competição cadastrada ainda.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{c.name}</span>
                    <Badge variant="outline">{c.sport}</Badge>
                    {c.city ? (
                      <Badge variant="secondary">{c.city}</Badge>
                    ) : null}
                    <Badge
                      variant={
                        c.validation_state === "Confirmada"
                          ? "default"
                          : c.validation_state === "Encontrada"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {c.validation_state}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {c.organizer ?? "Organizador não informado"} ·{" "}
                    {c.source_name || "sem fonte"} ·{" "}
                    <a
                      className="underline hover:text-foreground"
                      href={c.source_url ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      fonte
                    </a>
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void toggleValidation(c)}
                    aria-label={
                      c.validation_status === "validada"
                        ? `Marcar ${c.name} como pendente`
                        : `Validar ${c.name}`
                    }
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(c)}
                    aria-label={`Editar ${c.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  {c.source_url ? (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={c.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir fonte de ${c.name}`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal criar/editar */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar competição" : "Nova competição amadora"}
            </DialogTitle>
            <DialogDescription>
              Só cadastre com evidência real: a URL da fonte pública é
              obrigatória e preservada.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="comp-name">Nome oficial *</Label>
              <Input
                id="comp-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-sport">Modalidade *</Label>
              <Input
                id="comp-sport"
                value={form.sport}
                onChange={(e) => setForm({ ...form, sport: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="comp-city">Cidade</Label>
                <Input
                  id="comp-city"
                  value={form.city ?? ""}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="comp-region">Região / bairro</Label>
                <Input
                  id="comp-region"
                  value={form.region ?? ""}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-organizer">Organizador</Label>
              <Input
                id="comp-organizer"
                value={form.organizer ?? ""}
                onChange={(e) =>
                  setForm({ ...form, organizer: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="comp-category">Categoria</Label>
                <Input
                  id="comp-category"
                  value={form.category ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="comp-gender">Gênero</Label>
                <Input
                  id="comp-gender"
                  value={form.gender ?? ""}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="comp-start">Início (confirmado)</Label>
                <Input
                  id="comp-start"
                  type="date"
                  value={form.start_date ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, start_date: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="comp-end">Fim (confirmado)</Label>
                <Input
                  id="comp-end"
                  type="date"
                  value={form.end_date ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, end_date: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-situation">Situação</Label>
              <Select
                value={form.situation}
                onValueChange={(v) => setForm({ ...form, situation: v })}
              >
                <SelectTrigger id="comp-situation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SITUATION_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-desc">Descrição (com base na fonte)</Label>
              <Textarea
                id="comp-desc"
                rows={3}
                value={form.description ?? ""}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-source-name">Nome da fonte</Label>
              <Input
                id="comp-source-name"
                value={form.source_name ?? ""}
                onChange={(e) =>
                  setForm({ ...form, source_name: e.target.value })
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-source-url">URL da fonte *</Label>
              <Input
                id="comp-source-url"
                type="url"
                value={form.source_url ?? ""}
                onChange={(e) =>
                  setForm({ ...form, source_url: e.target.value })
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-official-url">
                Página oficial (se houver)
              </Label>
              <Input
                id="comp-official-url"
                type="url"
                value={form.official_url ?? ""}
                onChange={(e) =>
                  setForm({ ...form, official_url: e.target.value })
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="comp-validation-state">Estado de validação</Label>
              <Select
                value={form.validation_state ?? "Encontrada"}
                onValueChange={(v) => setForm({ ...form, validation_state: v })}
              >
                <SelectTrigger id="comp-validation-state">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VALIDATION_STATES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Reivindicação por organizador é um estado (claim_status) — não
                concede acesso automático a ninguém.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? "Salvando..." : editing ? "Salvar" : "Criar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
