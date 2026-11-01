import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Trophy,
  Calendar,
  MapPin,
  CheckCircle2,
  Plus,
  MoreVertical,
  Trash2,
  Loader2,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { toast } from "sonner"
import { useState } from "react"

interface CompetitionHistoryProps {
  athleteId?: string
  isOwner?: boolean
}

export function CompetitionHistory({
  athleteId,
  isOwner = false,
}: CompetitionHistoryProps) {
  const { competitions, addCompetition, removeCompetition, loading } =
    usePassportStore()
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [name, setName] = useState("")
  const [date, setDate] = useState("")
  const [role, setRole] = useState("Atleta")
  const [result, setResult] = useState("")
  const [location, setLocation] = useState("")
  const [organizer, setOrganizer] = useState("")

  const resetForm = () => {
    setName("")
    setDate("")
    setRole("Atleta")
    setResult("")
    setLocation("")
    setOrganizer("")
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error("Informe o nome da competição.")
      return
    }
    if (!athleteId) {
      toast.error("Usuário não identificado.")
      return
    }

    setSaving(true)
    try {
      await addCompetition(athleteId, {
        name: name.trim(),
        date: date.trim() || new Date().toLocaleDateString("pt-BR"),
        role: role.trim() || "Atleta",
        result: result.trim() || undefined,
        location: location.trim() || undefined,
        organizer: organizer.trim() || undefined,
        verified: false,
      })
      toast.success("Competição adicionada ao passaporte!")
      resetForm()
      setIsAddOpen(false)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao adicionar competição.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await removeCompetition(id)
      toast.success("Competição removida do histórico.")
    } catch (err: any) {
      toast.error(err?.message || "Erro ao remover competição.")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-1">
        <div>
          <h3 className="font-bold text-lg">Histórico de Competições</h3>
          <p className="text-xs text-muted-foreground">
            Registro oficial de campeonatos e partidas.
          </p>
        </div>
        {isOwner && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1 font-semibold"
            onClick={() => setIsAddOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {loading && competitions.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-xs">Carregando histórico...</span>
          </div>
        ) : competitions.length === 0 ? (
          <div className="text-center py-10 px-4 text-muted-foreground text-sm border-2 border-dashed rounded-xl bg-muted/20">
            <Trophy className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="font-medium text-foreground text-sm">
              Nenhuma competição registrada
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isOwner
                ? "Adicione seus campeonatos e torneios para apresentar a scouts e clubes."
                : "Este atleta ainda não cadastrou competições em seu histórico."}
            </p>
            {isOwner && (
              <Button
                size="sm"
                className="mt-4 gap-1.5 font-semibold text-xs"
                onClick={() => setIsAddOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Adicionar Primeira Competição
              </Button>
            )}
          </div>
        ) : (
          competitions.map((comp) => (
            <Card
              key={comp.id}
              className="overflow-hidden border border-border/50 shadow-sm"
            >
              <CardContent className="p-0">
                <div className="flex items-stretch">
                  <div className="w-1.5 bg-primary flex-shrink-0" />
                  <div className="flex-1 p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-bold text-sm text-foreground">
                          {comp.name}
                        </h4>
                        {comp.organizer && (
                          <p className="text-xs text-muted-foreground">
                            {comp.organizer}
                          </p>
                        )}
                      </div>
                      {comp.verified && (
                        <Badge
                          variant="secondary"
                          className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-[10px] h-5 px-1.5 gap-1 font-semibold"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Verificado
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3 flex-wrap">
                      {comp.date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> {comp.date}
                        </span>
                      )}
                      {comp.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {comp.location}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                      <div className="flex items-center gap-2">
                        {comp.role && (
                          <Badge variant="outline" className="text-[10px]">
                            {comp.role}
                          </Badge>
                        )}
                        {comp.result && (
                          <span className="text-xs font-bold text-primary flex items-center gap-1">
                            <Trophy className="h-3 w-3 text-gold" />{" "}
                            {comp.result}
                          </span>
                        )}
                      </div>
                      {isOwner && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 rounded-full"
                              aria-label="Opções da competição"
                            >
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              className="text-red-500 focus:text-red-600"
                              onClick={() => handleDelete(comp.id)}
                            >
                              <Trash2 className="mr-2 h-3.5 w-3.5" />
                              Remover
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal Adicionar Competição */}
      {isOwner && (
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Competição</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-3 mt-2">
              <div className="space-y-1">
                <Label htmlFor="comp-name" className="text-xs">
                  Nome da Competição *
                </Label>
                <Input
                  id="comp-name"
                  placeholder="Ex: Campeonato Paulista Amador"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="comp-date" className="text-xs">
                    Data / Ano
                  </Label>
                  <Input
                    id="comp-date"
                    placeholder="Ex: 15/05/2025 ou 2025"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="comp-role" className="text-xs">
                    Função / Posição
                  </Label>
                  <Input
                    id="comp-role"
                    placeholder="Ex: Atleta, Capitão"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="comp-result" className="text-xs">
                    Resultado / Título
                  </Label>
                  <Input
                    id="comp-result"
                    placeholder="Ex: Campeão, Semifinalista"
                    value={result}
                    onChange={(e) => setResult(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="comp-location" className="text-xs">
                    Cidade / Local
                  </Label>
                  <Input
                    id="comp-location"
                    placeholder="Ex: São Paulo, SP"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="comp-organizer" className="text-xs">
                  Organizador / Federação
                </Label>
                <Input
                  id="comp-organizer"
                  placeholder="Ex: FPF, Liga Municipal"
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                />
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
                  Salvar Competição
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
