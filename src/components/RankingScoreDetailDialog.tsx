import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Calculator,
  Trophy,
  Flame,
  Award,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react"
import { RealRankingAthlete, getSportScoringRule } from "@/services/ranking"

interface RankingScoreDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  athlete: RealRankingAthlete | null
  currentSport?: string
}

export function RankingScoreDetailDialog({
  open,
  onOpenChange,
  athlete,
  currentSport,
}: RankingScoreDetailDialogProps) {
  if (!athlete) return null

  const sportName = athlete.sport || currentSport || "Futebol"
  const rule = getSportScoringRule(sportName)

  const winPts = rule?.winPts ?? 3
  const drawPts = rule?.drawPts ?? 1
  const mvpPts = rule?.mvpPts ?? 2
  const hasDraws = rule?.hasDraws ?? true

  const winsScore = athlete.wins * winPts
  const drawsScore = hasDraws ? athlete.draws * drawPts : 0
  const mvpScore = athlete.mvp * mvpPts
  const calculatedTotal = winsScore + drawsScore + mvpScore

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-purple-500/30 bg-background/95 backdrop-blur-xl shadow-2xl p-6">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gradient-to-tr from-amber-500/20 via-gold/20 to-purple-500/20 border border-gold/40 text-gold shadow-sm">
              <Calculator className="w-5 h-5 text-gold" />
            </span>
            <div className="text-left">
              <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2">
                <span>Detalhe da Pontuação</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/30">
                  {sportName}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Cálculo real aplicado com base nas estatísticas do atleta.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Card do Atleta */}
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/30 via-secondary/70 to-secondary/40 border border-purple-500/25">
          <Avatar className="h-12 w-12 border-2 border-gold/40 shadow-sm shrink-0">
            <AvatarImage
              src={athlete.avatarUrl || undefined}
              alt={athlete.fullName}
              className="object-cover"
            />
            <AvatarFallback className="font-bold text-xs">
              {athlete.fullName
                ? athlete.fullName.substring(0, 2).toUpperCase()
                : "GP"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-black text-sm text-foreground truncate">
                {athlete.fullName}
              </p>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                #{athlete.position}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {[athlete.city, athlete.state].filter(Boolean).join(", ") ||
                "Atleta GoPlay"}{" "}
              • {athlete.matches} partidas disputadas
            </p>
          </div>
        </div>

        {/* Linhas de Cálculo Matemático */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-gold" />
              Critério & Fórmula
            </span>
            <span>Subtotal</span>
          </div>

          {/* Vitórias */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border/40 text-xs">
            <div className="flex flex-col">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-emerald-500" />
                Vitórias
              </span>
              <span className="text-[11px] text-muted-foreground font-mono mt-0.5">
                {athlete.wins} {athlete.wins === 1 ? "vitória" : "vitórias"} ×{" "}
                {winPts} {winPts === 1 ? "pt" : "pts"}
              </span>
            </div>
            <div className="text-right">
              <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{winsScore} pts
              </span>
            </div>
          </div>

          {/* Empates (quando a modalidade suporta empates) */}
          {hasDraws ? (
            <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border/40 text-xs">
              <div className="flex flex-col">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-blue-500" />
                  Empates
                </span>
                <span className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  {athlete.draws} {athlete.draws === 1 ? "empate" : "empates"} ×{" "}
                  {drawPts} pt
                </span>
              </div>
              <div className="text-right">
                <span className="font-black text-sm text-blue-500 dark:text-blue-400 tabular-nums">
                  +{drawsScore} pts
                </span>
              </div>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-muted/30 border border-dashed border-border/50 text-[11px] text-muted-foreground">
              <em>{sportName} não possui pontuação por empates.</em>
            </div>
          )}

          {/* MVPs */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border/40 text-xs">
            <div className="flex flex-col">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                Destaques MVP
              </span>
              <span className="text-[11px] text-muted-foreground font-mono mt-0.5">
                {athlete.mvp} {athlete.mvp === 1 ? "MVP" : "MVPs"} × {mvpPts}{" "}
                pts
              </span>
            </div>
            <div className="text-right">
              <span className="font-black text-sm text-gold tabular-nums">
                +{mvpScore} pts
              </span>
            </div>
          </div>

          {/* Derrotas (0 pts) */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/30 text-[11px] text-muted-foreground">
            <span>Derrotas ({athlete.losses})</span>
            <span className="font-medium">0 pts (sem penalidade)</span>
          </div>
        </div>

        {/* Destaque do Total */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-gold/20 to-purple-500/15 border-2 border-gold/40 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
              Pontuação Total
            </span>
            <span className="text-xs font-semibold text-foreground">
              {athlete.wins}×{winPts}{" "}
              {hasDraws ? `+ ${athlete.draws}×${drawPts}` : ""} + {athlete.mvp}×
              {mvpPts}
            </span>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-gold tabular-nums drop-shadow-sm">
              {athlete.totalPoints || calculatedTotal}
            </span>
            <span className="text-xs font-bold text-gold/80 ml-1">pts</span>
          </div>
        </div>

        {/* Transparência e Auditoria */}
        <div className="p-3 rounded-xl bg-secondary/30 border border-border/40 flex items-start gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-amber-500" />
              <span>
                Origem:{" "}
                {athlete.infoStatus === "confirmed"
                  ? "Súmula oficial confirmada"
                  : "Estatística informada pelo atleta"}
              </span>
            </p>
            <p className="leading-relaxed">
              Os pontos esportivos são estritamente matemáticos e nunca se
              misturam com indicações sociais ou pontos da loja.
            </p>
          </div>
        </div>

        <Button
          onClick={() => onOpenChange(false)}
          className="w-full h-10 rounded-xl font-bold text-xs bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
        >
          Fechar
        </Button>
      </DialogContent>
    </Dialog>
  )
}
