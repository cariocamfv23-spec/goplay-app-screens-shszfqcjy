// Arena Go 3.9 — Fase 1 — Painel administrativo de organizadores.
// Aba do AdminArenaManager: totais por estado, lista completa, visualização
// do cadastro, aprovar/rejeitar/suspender/reativar (via RPC SECURITY DEFINER
// server-side) e histórico de validação. Tudo persistido no Supabase.
import { useState, useEffect, useCallback } from "react"
import {
  BadgeCheck,
  Building2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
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
import { useToast } from "@/hooks/use-toast"
import {
  organizerService,
  ORGANIZER_STATE_LABELS,
  type OrganizerAdminAction,
  type OrganizerProfile,
  type OrganizerValidationHistoryEntry,
  type OrganizerValidationState,
} from "@/services/organizers"
import { cn } from "@/lib/utils"

interface StateBadgeProps {
  state: OrganizerValidationState
}

function StateBadge({ state }: StateBadgeProps) {
  const map: Record<OrganizerValidationState, {
    cls: string
    Icon: typeof Clock
  }> = {
    iniciado: {
      cls: "border-purple-400/40 bg-purple-400/10 text-purple-200",
      Icon: Clock,
    },
    aguardando_validacao: {
      cls: "border-amber-400/40 bg-amber-400/10 text-amber-300",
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

interface OrganizerAdminTabProps {
  onCountChange?: (count: number) => void
}

export function OrganizerAdminTab({ onCountChange }: OrganizerAdminTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState<OrganizerProfile[]>([])
  const [detail, setDetail] = useState<OrganizerProfile | null>(null)
  const [history, setHistory] = useState<OrganizerValidationHistoryEntry[]>([])
  const [justification, setJustification] = useState("")
  const [busyAction, setBusyAction] = useState<OrganizerAdminAction | null>(
    null,
  )
  const [stats, setStats] = useState<Record<OrganizerValidationState, number>>({
    iniciado: 0,
    aguardando_validacao: 0,
    validado: 0,
    rejeitado: 0,
    suspenso: 0,
  })

  const load = useCallback(async () => {
    setLoading(true)
    const list = await organizerService.adminListAll()
    setItems(list)
    const s: Record<OrganizerValidationState, number> = {
      iniciado: 0,
      aguardando_validacao: 0,
      validado: 0,
      rejeitado: 0,
      suspenso: 0,
    }
    for (const item of list) s[item.validation_state]++
    setStats(s)
    onCountChange?.(list.length)
    setLoading(false)
  }, [onCountChange])

  useEffect(() => {
    void load()
  }, [load])

  const openDetail = async (item: OrganizerProfile) => {
    setDetail(item)
    setJustification("")
    const hist = await organizerService.getHistory(item.id)
    setHistory(hist.data)
  }

  const runAction = async (
    action: OrganizerAdminAction,
    needsJustification: boolean,
  ) => {
    if (!detail) return
    if (needsJustification && !justification.trim()) {
      toast({
        title: "Justificativa obrigatória",
        description: "Informe o motivo antes de confirmar.",
        variant: "destructive",
      })
      return
    }
    setBusyAction(action)
    const res = await organizerService.adminDecide(
      detail.id,
      action,
      justification.trim() || undefined,
    )
    setBusyAction(null)
    if (!res.ok) {
      toast({
        title: "Ação não permitida",
        description: res.error,
        variant: "destructive",
      })
      return
    }
    setDetail(res.data)
    setJustification("")
    toast({ title: "Ação registrada com sucesso" })
    const hist = await organizerService.getHistory(detail.id)
    setHistory(hist.data)
    void load()
  }

  if (loading) {
    return (
      <div className="p-12 text-center text-muted-foreground flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-primary" />
        Carregando organizadores...
      </div>
    )
  }

  return (
    <div className="space-y-4 mt-4">
      {/* Totais por estado */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {([
          "iniciado",
          "aguardando_validacao",
          "validado",
          "rejeitado",
          "suspenso",
        ] as OrganizerValidationState[]).map((state) => (
          <Card key={state} className="p-3">
            <CardContent className="p-0 space-y-1">
              <StateBadge state={state} />
              <p className="text-2xl font-black">{stats[state]}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Lista */}
      {items.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-10 text-center space-y-3">
            <Building2 className="w-12 h-12 mx-auto text-muted-foreground/40" />
            <h3 className="font-semibold text-lg">Nenhum organizador ainda</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Quando alguém concluir o cadastro em Arena Go → Organizador, ele
              aparece aqui para conferência e validação.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className="hover:border-primary/50 transition-colors"
            >
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold truncate">
                      {item.organizer_name}
                    </p>
                    <StateBadge state={item.validation_state} />
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {item.organization_name ?? "Organização não informada"}
                    {item.city || item.state
                      ? ` · ${item.city ?? ""}${
                          item.state ? `/${item.state}` : ""
                        }`
                      : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Modalidades: {item.sports.join(", ") || "—"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void openDetail(item)}
                  className="gap-2 shrink-0"
                >
                  <Eye className="w-4 h-4" />
                  Visualizar
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog de detalhe/decisão */}
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {detail?.organizer_name}
              {detail && <StateBadge state={detail.validation_state} />}
            </DialogTitle>
            <DialogDescription>
              Conferência e validação do cadastro — ações registradas no
              histórico com sua autoria.
            </DialogDescription>
          </DialogHeader>

          {detail && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Organização
                  </Label>
                  <p>{detail.organization_name ?? "—"}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Localização
                  </Label>
                  <p>
                    {[detail.city, detail.state, detail.country]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Site</Label>
                  <p>{detail.website_url ?? "—"}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Contato institucional
                  </Label>
                  <p>{detail.institutional_contact ?? "—"}</p>
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs text-muted-foreground">
                    Modalidades
                  </Label>
                  <p>{detail.sports.join(", ") || "—"}</p>
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs text-muted-foreground">
                    Descrição
                  </Label>
                  <p>{detail.description ?? "—"}</p>
                </div>
              </div>

              {/* Justificativa */}
              <div className="space-y-1">
                <Label htmlFor="justif">
                  Justificativa (obrigatória para rejeitar/suspender)
                </Label>
                <Textarea
                  id="justif"
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  rows={2}
                  placeholder="Ex: Documentos institucionais incompletos..."
                />
              </div>

              <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:justify-between w-full">
                <div className="flex flex-wrap gap-2">
                  {detail.validation_state === "aguardando_validacao" && (
                    <Button
                      onClick={() => void runAction("aprovar", false)}
                      disabled={busyAction !== null}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
                    >
                      {busyAction === "aprovar" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <BadgeCheck className="w-4 h-4" />
                      )}
                      Aprovar
                    </Button>
                  )}
                  {(detail.validation_state === "aguardando_validacao" ||
                    detail.validation_state === "iniciado") && (
                    <Button
                      onClick={() => void runAction("rejeitar", true)}
                      disabled={busyAction !== null}
                      variant="destructive"
                      className="gap-2"
                    >
                      {busyAction === "rejeitar" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      Rejeitar
                    </Button>
                  )}
                  {detail.validation_state === "validado" && (
                    <Button
                      onClick={() => void runAction("suspender", true)}
                      disabled={busyAction !== null}
                      variant="outline"
                      className="gap-2"
                    >
                      {busyAction === "suspender" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ShieldAlert className="w-4 h-4" />
                      )}
                      Suspender
                    </Button>
                  )}
                  {detail.validation_state === "suspenso" && (
                    <Button
                      onClick={() => void runAction("reativar", false)}
                      disabled={busyAction !== null}
                      className="gap-2 bg-amber-400 text-purple-950 hover:bg-amber-300"
                    >
                      {busyAction === "reativar" ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                      Reativar
                    </Button>
                  )}
                </div>
              </DialogFooter>

              {/* Histórico */}
              {history.length > 0 && (
                <div className="space-y-2 border-t pt-3">
                  <p className="text-sm font-semibold">
                    Histórico de validação
                  </p>
                  <ol className="space-y-2">
                    {history.map((entry) => (
                      <li
                        key={entry.id}
                        className="text-xs border-l-2 border-primary/30 pl-3"
                      >
                        <p className="font-semibold">
                          {entry.action}
                          {entry.previous_state && (
                            <span className="text-muted-foreground">
                              {" "}
                              ({entry.previous_state} → {entry.new_state})
                            </span>
                          )}
                        </p>
                        {entry.justification && (
                          <p className="text-muted-foreground">
                            {entry.justification}
                          </p>
                        )}
                        <p className="text-muted-foreground">
                          {new Date(entry.created_at).toLocaleString("pt-BR")}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
