import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Plus,
  CheckCircle,
  Circle,
  TrendingUp,
  Clock,
  Trash2,
  Target,
  Loader2,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePassportStore } from "@/stores/usePassportStore"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { useState } from "react"

interface GoalsTrackerProps {
  athleteId?: string
  isOwner?: boolean
}

export function GoalsTracker({
  athleteId,
  isOwner = false,
}: GoalsTrackerProps) {
  const { goals, updateGoalStatus, removeGoal, addGoal, loading } =
    usePassportStore()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [title, setTitle] = useState("")
  const [targetDate, setTargetDate] = useState("")
  const [category, setCategory] = useState("Carreira")

  const resetForm = () => {
    setTitle("")
    setTargetDate("")
    setCategory("Carreira")
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error("Informe o título da meta.")
      return
    }
    if (!athleteId) {
      toast.error("Usuário não identificado.")
      return
    }

    setSaving(true)
    try {
      await addGoal(athleteId, {
        title: title.trim(),
        targetDate: targetDate.trim() || "31/12/2026",
        status: "pending",
        category: category.trim() || "Carreira",
      })
      toast.success("Meta adicionada ao passaporte!")
      resetForm()
      setIsAddOpen(false)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao adicionar meta.")
    } finally {
      setSaving(false)
    }
  }

  const handleStatusToggle = async (
    id: string,
    currentStatus: "pending" | "in_progress" | "achieved",
  ) => {
    if (!isOwner) return
    const nextStatus =
      currentStatus === "pending"
        ? "in_progress"
        : currentStatus === "in_progress"
          ? "achieved"
          : "pending"

    try {
      await updateGoalStatus(id, nextStatus)
      const label =
        nextStatus === "achieved"
          ? "Meta concluída! Parabéns!"
          : nextStatus === "in_progress"
            ? "Meta marcada em andamento."
            : "Meta retornada para pendente."
      toast.success(label)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao atualizar status da meta.")
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await removeGoal(id)
      toast.success("Objetivo removido.")
    } catch (err: any) {
      toast.error(err?.message || "Erro ao remover objetivo.")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-1">
        <div>
          <h3 className="font-bold text-lg">Objetivos Futuros</h3>
          <p className="text-xs text-muted-foreground">
            Metas esportivas e de carreira do atleta.
          </p>
        </div>
        {isOwner && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1 font-semibold"
            onClick={() => setIsAddOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Nova Meta
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {loading && goals.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-xs">Carregando objetivos...</span>
          </div>
        ) : goals.length === 0 ? (
          <div className="text-center py-10 px-4 text-muted-foreground text-sm border-2 border-dashed rounded-xl bg-muted/20">
            <Target className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="font-medium text-foreground text-sm">
              Nenhuma meta definida
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isOwner
                ? "Defina suas metas para manter foco nos seus treinos e campeonatos."
                : "Este atleta ainda não cadastrou objetivos públicos."}
            </p>
            {isOwner && (
              <Button
                size="sm"
                className="mt-4 gap-1.5 font-semibold text-xs"
                onClick={() => setIsAddOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar Primeira Meta
              </Button>
            )}
          </div>
        ) : (
          goals.map((goal) => (
            <Card
              key={goal.id}
              className={cn(
                "border-l-4 border-border/50 shadow-sm transition-all group",
                goal.status === "achieved"
                  ? "border-l-green-500 bg-green-500/5"
                  : goal.status === "in_progress"
                    ? "border-l-blue-500 bg-blue-500/5"
                    : "border-l-zinc-300 dark:border-l-zinc-700",
              )}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <button
                  onClick={() => handleStatusToggle(goal.id, goal.status)}
                  disabled={!isOwner}
                  className={cn(
                    "transition-transform",
                    isOwner && "hover:scale-110 cursor-pointer",
                    !isOwner && "cursor-default",
                  )}
                  title={
                    isOwner ? "Toque para alterar o status da meta" : undefined
                  }
                  aria-label="Status da meta"
                >
                  {goal.status === "achieved" ? (
                    <CheckCircle className="h-6 w-6 text-green-500" />
                  ) : goal.status === "in_progress" ? (
                    <TrendingUp className="h-6 w-6 text-blue-500" />
                  ) : (
                    <Circle className="h-6 w-6 text-muted-foreground" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h4
                      className={cn(
                        "font-bold text-sm",
                        goal.status === "achieved" &&
                          "line-through text-muted-foreground",
                      )}
                    >
                      {goal.title}
                    </h4>
                    {isOwner && (
                      <button
                        onClick={() => handleDelete(goal.id)}
                        className="text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                        aria-label="Excluir meta"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="secondary"
                      className="text-[10px] h-5 px-1.5"
                    >
                      {goal.category}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Meta: {goal.targetDate}
                    </span>
                    {goal.status === "achieved" && (
                      <span className="text-[10px] text-green-600 font-semibold ml-auto">
                        Alcançada
                      </span>
                    )}
                    {goal.status === "in_progress" && (
                      <span className="text-[10px] text-blue-600 font-semibold ml-auto">
                        Em andamento
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal Adicionar Meta */}
      {isOwner && (
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Meta Esportiva</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 mt-2">
              <div className="space-y-1">
                <Label htmlFor="goal-title" className="text-xs">
                  Título da Meta *
                </Label>
                <Input
                  id="goal-title"
                  placeholder="Ex: Disputar campeonato paulista sub-20"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="goal-date" className="text-xs">
                    Prazo / Previsão
                  </Label>
                  <Input
                    id="goal-date"
                    placeholder="Ex: 31/12/2026"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="goal-category" className="text-xs">
                    Categoria
                  </Label>
                  <Input
                    id="goal-category"
                    placeholder="Ex: Carreira, Estatísticas, Conquistas"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Meta
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
