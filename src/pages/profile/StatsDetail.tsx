import { useState, useEffect, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import {
  ArrowLeft,
  Plus,
  Trophy,
  Activity,
  Calendar,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Flame,
  ShieldCheck,
  TrendingUp,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { useAuth } from "@/hooks/use-auth"
import {
  athleteStatsService,
  AthleteStatRecord,
  AthleteStatsSummary,
  UpsertAthleteStatPayload,
} from "@/services/athlete-stats"
import { profileService, ProfileRow } from "@/services/profiles"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export default function StatsDetail() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user: authUser } = useAuth()

  // Target athlete ID: either explicit via ?userId or current authenticated athlete
  const queryUserId = searchParams.get("userId")
  const targetUserId = queryUserId || authUser?.id || null
  const isMe = Boolean(authUser?.id && targetUserId === authUser.id)

  const [loading, setLoading] = useState(true)
  const [records, setRecords] = useState<AthleteStatRecord[]>([])
  const [summary, setSummary] = useState<AthleteStatsSummary>({
    totalMatches: 0,
    totalWins: 0,
    totalDraws: 0,
    totalLosses: 0,
    totalMvp: 0,
    seasonsCount: 0,
    records: [],
  })
  const [targetProfile, setTargetProfile] = useState<ProfileRow | null>(null)

  // Dialog state: add or edit
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingStat, setEditingStat] = useState<AthleteStatRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Form fields
  const [season, setSeason] = useState("")
  const [sport, setSport] = useState("")
  const [matches, setMatches] = useState<string>("")
  const [wins, setWins] = useState<string>("")
  const [draws, setDraws] = useState<string>("")
  const [losses, setLosses] = useState<string>("")
  const [mvp, setMvp] = useState<string>("")
  const [notes, setNotes] = useState("")

  const loadData = useCallback(async () => {
    if (!targetUserId) {
      setLoading(false)
      return
    }
    setLoading(true)

    try {
      // Se for o dono (isMe), pode carregar diretamente com notes e permissão total.
      // Se for visualização de terceiro, consome a RPC pública segura get_public_athlete_stats.
      const statsPromise = isMe
        ? athleteStatsService.getOwnStats(targetUserId)
        : athleteStatsService.getPublicStats(targetUserId)

      const [statsRes, profileRes] = await Promise.all([
        statsPromise,
        profileService.getProfileById(targetUserId),
      ])

      if (statsRes.error) {
        console.error("Erro ao carregar estatísticas:", statsRes.error)
      } else {
        setRecords(statsRes.data)
        setSummary(statsRes.summary)
      }

      if (profileRes.data) {
        setTargetProfile(profileRes.data)
      }
    } finally {
      setLoading(false)
    }
  }, [targetUserId, isMe])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openCreateDialog = () => {
    setEditingStat(null)
    setSeason(new Date().getFullYear().toString())
    setSport(targetProfile?.sport || "Futebol")
    setMatches("")
    setWins("")
    setDraws("")
    setLosses("")
    setMvp("")
    setNotes("")
    setIsDialogOpen(true)
  }

  const openEditDialog = (stat: AthleteStatRecord) => {
    setEditingStat(stat)
    setSeason(stat.season)
    setSport(stat.sport)
    setMatches(stat.matches !== null ? String(stat.matches) : "")
    setWins(stat.wins !== null ? String(stat.wins) : "")
    setDraws(stat.draws !== null ? String(stat.draws) : "")
    setLosses(stat.losses !== null ? String(stat.losses) : "")
    setMvp(stat.mvp !== null ? String(stat.mvp) : "")
    setNotes(stat.notes || "")
    setIsDialogOpen(true)
  }

  const parseNullableInt = (val: string): number | null => {
    const trimmed = val.trim()
    if (trimmed === "" || trimmed === "-") return null
    const parsed = parseInt(trimmed, 10)
    return isNaN(parsed) || parsed < 0 ? null : parsed
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!authUser?.id) {
      toast.error("É necessário estar autenticado para salvar estatísticas.")
      return
    }

    if (!season.trim()) {
      toast.error("Informe a temporada ou período (ex.: 2024 ou 2024.1).")
      return
    }

    if (!sport.trim()) {
      toast.error("Informe a modalidade esportiva.")
      return
    }

    setSaving(true)

    const payload: UpsertAthleteStatPayload = {
      season: season.trim(),
      sport: sport.trim(),
      matches: parseNullableInt(matches),
      wins: parseNullableInt(wins),
      draws: parseNullableInt(draws),
      losses: parseNullableInt(losses),
      mvp: parseNullableInt(mvp),
      notes: notes.trim() || null,
    }

    if (editingStat) {
      const { data, error } = await athleteStatsService.updateStat(
        editingStat.id,
        payload,
      )
      setSaving(false)
      if (error) {
        toast.error("Erro ao atualizar estatísticas: " + error.message)
        return
      }
      toast.success("Estatísticas atualizadas com sucesso!", {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      })
      setIsDialogOpen(false)
      loadData()
    } else {
      const { data, error } = await athleteStatsService.createStat(
        authUser.id,
        payload,
      )
      setSaving(false)
      if (error) {
        toast.error("Erro ao cadastrar estatísticas: " + error.message)
        return
      }
      toast.success("Estatísticas registradas com sucesso!", {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      })
      setIsDialogOpen(false)
      loadData()
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirmId) return
    setDeleting(true)
    const { error } = await athleteStatsService.deleteStat(deleteConfirmId)
    setDeleting(false)
    if (error) {
      toast.error("Erro ao excluir estatística: " + error.message)
      return
    }
    toast.success("Temporada removida com sucesso.")
    setDeleteConfirmId(null)
    loadData()
  }

  const athleteName = targetProfile?.full_name || "Atleta"

  return (
    <div className="min-h-screen bg-background pb-24 animate-fade-in">
      {/* Header com Luz Zenital e Roxo Serenity */}
      <div className="sticky top-0 bg-background/95 backdrop-blur z-20 p-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold leading-tight">
              Estatísticas do Atleta
            </h1>
            <p className="text-xs text-muted-foreground truncate max-w-[220px]">
              {athleteName}
            </p>
          </div>
        </div>

        {isMe && (
          <Button
            size="sm"
            onClick={openCreateDialog}
            className="rounded-xl gap-1.5 bg-gradient-to-r from-purple-600 via-primary to-purple-800 text-white font-semibold shadow-md hover:shadow-purple-900/30 active:scale-95 transition-all text-xs h-9 px-3.5"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar</span>
          </Button>
        )}
      </div>

      <div className="p-4 space-y-5 max-w-2xl mx-auto">
        {/* Banner de Transparência Oficial GoPlay */}
        <div className="relative overflow-hidden rounded-2xl p-4 bg-gradient-to-r from-purple-950/40 via-secondary/70 to-amber-950/30 border border-purple-500/25 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-purple-900/50 border border-purple-400/40 text-purple-300 shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4 text-gold" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-gold">
                  Transparência GoPlay
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold uppercase tracking-wider border-purple-400/40 text-purple-200 bg-purple-900/40 px-2 py-0"
                >
                  Informadas pelo Atleta
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Estes dados representam o histórico e os números esportivos
                informados pelo próprio atleta. Campos numéricos em branco
                indicam métricas não aplicáveis à modalidade.
              </p>
            </div>
          </div>
        </div>

        {/* Resumo consolidado de números reais */}
        {records.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-gold" />
                Totais Acumulados ({summary.seasonsCount}{" "}
                {summary.seasonsCount === 1 ? "temporada" : "temporadas"})
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <Card className="bg-gradient-to-br from-purple-950/20 via-secondary/60 to-secondary/30 border-purple-500/20">
                <CardContent className="p-3.5 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-foreground">
                    {summary.totalMatches}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5">
                    Jogos
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-emerald-950/20 via-secondary/60 to-secondary/30 border-emerald-500/20">
                <CardContent className="p-3.5 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-emerald-400">
                    {summary.totalWins}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5">
                    Vitórias
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-blue-950/20 via-secondary/60 to-secondary/30 border-blue-500/20">
                <CardContent className="p-3.5 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-blue-400">
                    {summary.totalDraws}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5">
                    Empates
                  </span>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-amber-950/25 via-secondary/60 to-secondary/30 border-amber-500/30">
                <CardContent className="p-3.5 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-gold">
                    {summary.totalMvp}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mt-0.5">
                    MVP
                  </span>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : null}

        {/* Lista de Temporadas Cadastradas */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              Histórico por Temporada
            </h2>
            <span className="text-[11px] text-muted-foreground">
              {records.length} {records.length === 1 ? "registro" : "registros"}
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-muted-foreground text-sm space-y-2">
              <Activity className="w-6 h-6 animate-spin mx-auto text-primary" />
              <p>Carregando estatísticas...</p>
            </div>
          ) : records.length === 0 ? (
            <Card className="bg-secondary/20 border-border/50">
              <CardContent className="p-8 text-center flex flex-col items-center justify-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-900/30 border border-purple-400/20 flex items-center justify-center text-purple-300">
                  <Activity className="w-6 h-6 text-primary opacity-60" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h3 className="font-bold text-base text-foreground">
                    Ainda não há estatísticas cadastradas.
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isMe
                      ? "Cadastre suas temporadas esportivas com jogos, vitórias e prêmios de MVP para dar visibilidade real ao seu perfil profissional."
                      : "Este atleta ainda não registrou estatísticas públicas de temporadas."}
                  </p>
                </div>

                {isMe && (
                  <Button
                    onClick={openCreateDialog}
                    className="mt-2 rounded-xl bg-gradient-to-r from-purple-600 via-primary to-purple-800 text-white font-semibold text-xs h-9 px-4 gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Lançar Minha Primeira Temporada</span>
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {records.map((r) => (
                <Card
                  key={r.id}
                  className="bg-secondary/20 border-border/50 hover:border-purple-500/30 transition-all rounded-2xl overflow-hidden"
                >
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-base text-foreground">
                            Temporada {r.season}
                          </span>
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-bold uppercase tracking-wider bg-purple-900/30 text-purple-200 border-purple-500/20"
                          >
                            {r.sport}
                          </Badge>
                        </div>
                        <span className="text-[10px] text-muted-foreground block">
                          Registrado em{" "}
                          {new Date(r.created_at).toLocaleDateString("pt-BR")}
                        </span>
                      </div>

                      {isMe && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg"
                            onClick={() => openEditDialog(r)}
                            aria-label="Editar temporada"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-lg"
                            onClick={() => setDeleteConfirmId(r.id)}
                            aria-label="Excluir temporada"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Métricas da temporada */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1 border-t border-border/30">
                      <div className="p-2 rounded-xl bg-secondary/30 text-center">
                        <span className="text-xs text-muted-foreground block">
                          Jogos
                        </span>
                        <span className="font-bold text-sm text-foreground">
                          {r.matches !== null ? r.matches : "—"}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-secondary/30 text-center">
                        <span className="text-xs text-muted-foreground block">
                          Vitórias
                        </span>
                        <span className="font-bold text-sm text-emerald-400">
                          {r.wins !== null ? r.wins : "—"}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-secondary/30 text-center">
                        <span className="text-xs text-muted-foreground block">
                          Empates
                        </span>
                        <span className="font-bold text-sm text-blue-400">
                          {r.draws !== null ? r.draws : "—"}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-secondary/30 text-center">
                        <span className="text-xs text-muted-foreground block">
                          Derrotas
                        </span>
                        <span className="font-bold text-sm text-rose-400">
                          {r.losses !== null ? r.losses : "—"}
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-secondary/30 text-center col-span-3 sm:col-span-1">
                        <span className="text-xs text-muted-foreground block">
                          MVP
                        </span>
                        <span className="font-bold text-sm text-gold">
                          {r.mvp !== null ? r.mvp : "—"}
                        </span>
                      </div>
                    </div>

                    {r.notes && (
                      <p className="text-xs text-muted-foreground/90 italic pt-1 border-t border-border/20">
                        "{r.notes}"
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Módulos de IA e Análise Avançada — Estado Elegante em Evolução */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 px-1">
            <Activity className="h-4 w-4 text-gold" />
            <h3 className="font-bold text-sm text-foreground">
              Análise Avançada & Inteligência Esportiva
            </h3>
          </div>

          <Card className="bg-secondary/15 border-border/40 rounded-2xl">
            <CardContent className="p-5 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div className="space-y-1">
                <span className="font-bold text-sm text-foreground block">
                  Power Score & Análise de IA
                </span>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Disponível quando houver dados suficientes de partidas
                  oficiais e avaliações registradas. O Goplay nunca inventa
                  estimativas artificiais.
                </p>
              </div>
              <Badge
                variant="outline"
                className="text-[10px] uppercase tracking-wider border-gold/40 text-gold bg-gold/5"
              >
                Funcionalidade em evolução
              </Badge>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog: Lançamento / Edição de Estatísticas */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl bg-background/95 backdrop-blur border-border/60">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-gold" />
              <span>
                {editingStat ? "Editar Estatísticas" : "Lançar Nova Temporada"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Informe os números da sua temporada. Campos que não se aplicam à
              sua modalidade podem ficar em branco.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="season" className="text-xs font-semibold">
                  Temporada / Período *
                </Label>
                <Input
                  id="season"
                  placeholder="Ex: 2024 ou 2024/1"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="rounded-xl h-10 text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sport" className="text-xs font-semibold">
                  Modalidade *
                </Label>
                <Input
                  id="sport"
                  placeholder="Ex: Futebol, Vôlei..."
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  className="rounded-xl h-10 text-sm"
                  required
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-3">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                Números da Temporada (opcionais)
              </span>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label
                    htmlFor="matches"
                    className="text-[11px] text-muted-foreground"
                  >
                    Jogos
                  </Label>
                  <Input
                    id="matches"
                    type="number"
                    min="0"
                    placeholder="—"
                    value={matches}
                    onChange={(e) => setMatches(e.target.value)}
                    className="rounded-lg h-9 text-sm text-center"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="wins"
                    className="text-[11px] text-muted-foreground"
                  >
                    Vitórias
                  </Label>
                  <Input
                    id="wins"
                    type="number"
                    min="0"
                    placeholder="—"
                    value={wins}
                    onChange={(e) => setWins(e.target.value)}
                    className="rounded-lg h-9 text-sm text-center"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="draws"
                    className="text-[11px] text-muted-foreground"
                  >
                    Empates
                  </Label>
                  <Input
                    id="draws"
                    type="number"
                    min="0"
                    placeholder="—"
                    value={draws}
                    onChange={(e) => setDraws(e.target.value)}
                    className="rounded-lg h-9 text-sm text-center"
                  />
                </div>

                <div className="space-y-1">
                  <Label
                    htmlFor="losses"
                    className="text-[11px] text-muted-foreground"
                  >
                    Derrotas
                  </Label>
                  <Input
                    id="losses"
                    type="number"
                    min="0"
                    placeholder="—"
                    value={losses}
                    onChange={(e) => setLosses(e.target.value)}
                    className="rounded-lg h-9 text-sm text-center"
                  />
                </div>

                <div className="space-y-1 col-span-2">
                  <Label
                    htmlFor="mvp"
                    className="text-[11px] text-muted-foreground"
                  >
                    Destaques MVP
                  </Label>
                  <Input
                    id="mvp"
                    type="number"
                    min="0"
                    placeholder="—"
                    value={mvp}
                    onChange={(e) => setMvp(e.target.value)}
                    className="rounded-lg h-9 text-sm text-center font-bold text-gold"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-semibold">
                Observações / Clube / Destaques
              </Label>
              <Textarea
                id="notes"
                placeholder="Ex: Campeão regional pela categoria sub-17, artilheiro da liga..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl text-xs resize-none"
                rows={2}
              />
            </div>

            <div className="text-[11px] text-muted-foreground bg-purple-950/20 p-2.5 rounded-xl border border-purple-500/20 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>
                Seus números serão exibidos no perfil como{" "}
                <strong>Estatísticas informadas pelo atleta</strong>.
              </span>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsDialogOpen(false)}
                disabled={saving}
                className="rounded-xl text-xs h-9"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="rounded-xl text-xs h-9 bg-gradient-to-r from-purple-600 via-primary to-purple-800 text-white font-semibold shadow-md active:scale-95 transition-all"
              >
                {saving
                  ? "Salvando..."
                  : editingStat
                    ? "Salvar Alterações"
                    : "Cadastrar Temporada"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Confirmar Exclusão */}
      <Dialog
        open={Boolean(deleteConfirmId)}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
      >
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Remover Temporada?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Esta ação removerá o registro selecionado das suas estatísticas
              informadas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteConfirmId(null)}
              disabled={deleting}
              className="rounded-xl text-xs h-9"
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-xl text-xs h-9"
            >
              {deleting ? "Removendo..." : "Confirmar Remoção"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
