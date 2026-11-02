import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  HelpCircle,
  Trophy,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Flame,
  Award,
} from "lucide-react"
import { RANKING_SPORT_RULES, MIN_MATCHES_DEFAULT } from "@/services/ranking"

export function RankingHowWeCalculateDialog({
  currentSport,
}: {
  currentSport: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs font-semibold rounded-full border-border/60 bg-background/60 backdrop-blur-md hover:bg-secondary/60 hover:border-primary/40 shadow-sm"
        >
          <HelpCircle className="w-3.5 h-3.5 text-primary" />
          <span>Como calculamos</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Trophy className="w-5 h-5 text-gold" />
            <span>Metodologia do Ranking GoPlay (V1)</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Classificação 100% esportiva calculada diretamente a partir das
            estatísticas reais informadas pelos atletas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs pt-2">
          {/* Mínimo de Partidas */}
          <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
            <div className="flex items-center gap-2 font-bold text-primary">
              <Award className="w-4 h-4" />
              <span>Critério de Elegibilidade</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Mínimo de{" "}
              <strong className="text-foreground">
                {MIN_MATCHES_DEFAULT} partidas
              </strong>{" "}
              registradas na temporada para que o atleta figure na tabela de
              classificação oficial.
            </p>
          </div>

          {/* Pesos por modalidade V1 */}
          <div className="space-y-2">
            <h4 className="font-bold text-foreground text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-gold" />
              <span>Pesos Oficiais por Modalidade</span>
            </h4>

            <div className="grid gap-2">
              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/40 space-y-1">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>⚽ Futebol & Futsal</span>
                  <span className="text-[10px] text-muted-foreground">
                    Coletivo
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2 pt-0.5">
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    Vitória: <strong className="text-foreground">3 pts</strong>
                  </span>
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    Empate: <strong className="text-foreground">1 pt</strong>
                  </span>
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    MVP: <strong className="text-foreground">+2 pts</strong>
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/40 space-y-1">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>🏀 Basquete</span>
                  <span className="text-[10px] text-muted-foreground">
                    Sem empates
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2 pt-0.5">
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    Vitória: <strong className="text-foreground">2 pts</strong>
                  </span>
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    MVP: <strong className="text-foreground">+2 pts</strong>
                  </span>
                  <span className="text-muted-foreground/80 italic">
                    Não há pontuação por derrota.
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-secondary/50 border border-border/40 space-y-1">
                <div className="flex items-center justify-between font-bold text-foreground">
                  <span>🏐 Vôlei</span>
                  <span className="text-[10px] text-muted-foreground">
                    Sem empates
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2 pt-0.5">
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    Vitória: <strong className="text-foreground">3 pts</strong>
                  </span>
                  <span className="bg-background px-1.5 py-0.5 rounded border border-border/50">
                    MVP: <strong className="text-foreground">+2 pts</strong>
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-muted/40 border border-dashed border-border/60 space-y-1">
                <div className="flex items-center justify-between font-bold text-muted-foreground">
                  <span>🏊 Natação, Judô & Individuais</span>
                  <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded font-bold text-primary">
                    Em breve
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Modalidades individuais não utilizam métricas fictícias. Estão
                  em fase de estruturação com validação de tempos e chaveamento
                  oficial.
                </p>
              </div>
            </div>
          </div>

          {/* Selos de Auditoria */}
          <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 space-y-2">
            <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Transparência e Selos</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-muted-foreground">
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">
                    Informado pelo atleta:
                  </strong>{" "}
                  Estatística declarada diretamente pelo atleta no seu
                  passaporte/perfil esportivo (padrão da V1).
                </span>
              </div>
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground">Confirmado:</strong>{" "}
                  Reservado para futuras súmulas validadas por árbitros e
                  organizadores oficiais.
                </span>
              </div>
            </div>
          </div>

          {/* Separação de pontos de indicação */}
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              Pontos de indicação de amigos pertencem ao sistema social do clube
              e <strong>nunca se misturam</strong> com a pontuação esportiva.
            </span>
          </div>

          <Button
            onClick={() => setOpen(false)}
            className="w-full h-9 rounded-xl font-bold text-xs"
          >
            Entendi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
