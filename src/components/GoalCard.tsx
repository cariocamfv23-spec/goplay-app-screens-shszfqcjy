import { Card, CardContent } from "@/components/ui/card"
import { Target, ChevronRight, Trophy } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { mockGoals } from "@/lib/data"
import { useNavigate } from "react-router-dom"

interface GoalCardProps {
  goal?: {
    id?: string
    title: string
    currentValue?: number
    targetValue: number
    unit: string
    progress: number
  }
}

export function GoalCard({ goal }: GoalCardProps = {}) {
  const navigate = useNavigate()
  // Pick passed goal, or the first active goal, or mock one if none
  const activeGoal = goal ||
    mockGoals.find((g) => g.status === "active") || {
      id: "g-mock",
      title: "Meta Semanal",
      currentValue: 3,
      targetValue: 5,
      unit: "treinos",
      progress: 60,
    }

  return (
    <Card
      className="relative overflow-hidden border border-white/20 dark:border-white/10 bg-gradient-to-br from-card/80 via-card/50 to-gold/5 backdrop-blur-xl rounded-2xl shadow-md group hover:shadow-2xl hover:border-gold/40 transition-all duration-500 cursor-pointer h-full"
      onClick={() => navigate("/goals")}
    >
      {/* Glow discreto de fundo inspirado no MOVE */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-gradient-to-br from-gold/20 to-primary/15 rounded-full blur-[40px] group-hover:scale-125 transition-transform duration-700 pointer-events-none" />

      <CardContent className="p-4 relative z-10 flex flex-col justify-between h-full">
        <div>
          <div className="flex justify-between items-start mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-gold/25 via-gold/15 to-transparent border border-gold/30 text-gold flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105">
                <Target className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold text-foreground/80 uppercase tracking-wider">
                Meu Foco
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
          </div>

          <h4 className="text-sm font-bold mb-3 line-clamp-1 text-foreground tracking-tight">
            {activeGoal.title}
          </h4>
        </div>

        <div className="space-y-2 mt-auto">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-muted-foreground">Progresso</span>
            <span className="text-gold font-bold">{activeGoal.progress}%</span>
          </div>
          <Progress
            value={activeGoal.progress}
            className="h-2 bg-secondary/80 [&>div]:bg-gradient-to-r [&>div]:from-primary [&>div]:via-purple-600 [&>div]:to-gold"
          />
          <div className="flex justify-between text-[10px] font-medium text-muted-foreground pt-0.5">
            <span>0</span>
            <span>
              {activeGoal.targetValue} {activeGoal.unit}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
