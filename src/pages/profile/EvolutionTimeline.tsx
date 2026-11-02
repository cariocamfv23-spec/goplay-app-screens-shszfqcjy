import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Trophy,
  Zap,
  Activity,
  Calendar,
  Brain,
  History,
  TrendingUp,
  Target,
  Flag,
  Share2,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { mockTimelineEvents, TimelineEvent } from "@/lib/data"
import { cn } from "@/lib/utils"
import { useGoalStore } from "@/stores/useGoalStore"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useState } from "react"
import { ShareDialog } from "@/components/ShareDialog"

export default function EvolutionTimeline() {
  const navigate = useNavigate()
  const { goals } = useGoalStore()
  const [shareOpen, setShareOpen] = useState(false)
  const [shareContent, setShareContent] = useState({
    title: "",
    description: "",
  })

  // Convert Goals to Timeline Events for seamless integration
  const goalEvents: TimelineEvent[] = goals.map((goal) => ({
    id: `goal-${goal.id}`,
    date: format(new Date(goal.createdAt), "dd MMM", { locale: ptBR }),
    fullDate: format(new Date(goal.createdAt), "dd MMMM, yyyy", {
      locale: ptBR,
    }),
    type: goal.status === "completed" ? "achievement" : "milestone",
    title:
      goal.status === "completed"
        ? `Meta Alcançada: ${goal.title}`
        : `Nova Meta: ${goal.title}`,
    description: `Objetivo: Atingir ${goal.targetValue} ${goal.unit} em ${goal.metric}.`,
    stats: [{ label: "Progresso", value: `${goal.progress}%` }],
  }))

  // Merge and Sort events by date (simple string comparison for demo, ideally Date obj)
  const allEvents = [...mockTimelineEvents, ...goalEvents].sort((a, b) => {
    // Basic sort logic for demo purposes, assuming "Hoje" comes first
    if (a.date === "Hoje") return -1
    if (b.date === "Hoje") return 1
    if (a.date === "Ontem") return -1
    if (b.date === "Ontem") return 1
    return 0 // Keep original order for others roughly
  })

  const getEventIcon = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "match":
        return <Trophy className="h-5 w-5 text-green-500" />
      case "training":
        return <Zap className="h-5 w-5 text-orange-500" />
      case "ai_insight":
        return <Brain className="h-5 w-5 text-purple-500" />
      case "achievement":
        return <Trophy className="h-5 w-5 text-gold" />
      case "milestone":
        return <Flag className="h-5 w-5 text-blue-500" />
      default:
        return <Activity className="h-5 w-5 text-muted-foreground" />
    }
  }

  const getEventColor = (type: TimelineEvent["type"]) => {
    switch (type) {
      case "match":
        return "border-green-500/20 bg-green-500/5"
      case "training":
        return "border-orange-500/20 bg-orange-500/5"
      case "ai_insight":
        return "border-purple-500/20 bg-purple-500/5"
      case "achievement":
        return "border-gold/30 bg-gold/5"
      case "milestone":
        return "border-blue-500/20 bg-blue-500/5"
      default:
        return "border-border bg-card"
    }
  }

  const handleShareEvent = (event: TimelineEvent) => {
    setShareContent({
      title: event.title,
      description: event.description,
    })
    setShareOpen(true)
  }

  const handleShareTimeline = () => {
    setShareContent({
      title: "Minha Jornada no Goplay",
      description: `Confira minha evolução no Goplay! Já completei ${allEvents.length} atividades e conquistas.`,
    })
    setShareOpen(true)
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      {/* Header */}
      <div className="sticky top-0 bg-background/80 backdrop-blur-md z-20 p-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              Linha do Tempo
              <History className="h-4 w-4 text-primary" />
            </h1>
            <p className="text-xs text-muted-foreground">
              Sua jornada esportiva
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleShareTimeline}
            className="text-primary hover:text-primary/80 hover:bg-primary/10"
          >
            <Share2 className="h-5 w-5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate("/goals")}
            className="gap-2"
          >
            <Target className="h-4 w-4" />
            Metas
          </Button>
        </div>
      </div>

      <div className="p-4 max-w-2xl mx-auto space-y-6">
        {/* Progress Chart - Estado transparente em evolução (nunca números fictícios) */}
        <Card className="bg-secondary/20 border-border/50 shadow-sm overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="h-4 w-4 text-primary" /> Curva Histórica de
              Desempenho
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 text-center space-y-1.5">
            <p className="text-xs text-muted-foreground leading-relaxed">
              A curva de evolução será gerada automaticamente quando houver
              temporadas e partidas registradas suficientes.
            </p>
            <Badge
              variant="outline"
              className="text-[10px] uppercase tracking-wider border-purple-500/30 text-purple-300 bg-purple-900/20"
            >
              Disponível quando houver dados suficientes
            </Badge>
          </CardContent>
        </Card>

        {/* Timeline Container */}
        <div className="relative pl-6 space-y-8 before:absolute before:inset-y-0 before:left-2 before:w-[2px] before:bg-gradient-to-b before:from-primary/50 before:via-border before:to-transparent">
          {allEvents.map((event, index) => (
            <div
              key={event.id}
              className="relative animate-in slide-in-from-bottom-4 duration-700"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Timeline Dot */}
              <div className="absolute -left-[25px] top-4 h-4 w-4 rounded-full bg-background border-2 border-primary ring-4 ring-background flex items-center justify-center">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
              </div>

              {/* Date Header */}
              <div className="flex items-center gap-2 mb-2">
                <Badge
                  variant="outline"
                  className="text-[10px] font-normal h-5 border-border bg-background/50 backdrop-blur-sm"
                >
                  <Calendar className="h-3 w-3 mr-1 opacity-70" />
                  {event.fullDate}
                </Badge>
                {event.type === "achievement" && (
                  <Badge
                    variant="default"
                    className="text-[10px] bg-gold text-black hover:bg-gold/90 h-5 border-0"
                  >
                    Conquista
                  </Badge>
                )}
                {event.type === "milestone" && (
                  <Badge variant="secondary" className="text-[10px] h-5">
                    Marco Histórico
                  </Badge>
                )}
              </div>

              {/* Event Card */}
              <Card
                className={cn(
                  "overflow-hidden transition-all duration-300 hover:shadow-md hover:border-primary/30 group relative",
                  getEventColor(event.type),
                )}
              >
                <div className="flex">
                  {/* Left Accent Bar */}
                  <div
                    className={cn(
                      "w-1 shrink-0",
                      event.type === "match" && "bg-green-500",
                      event.type === "training" && "bg-orange-500",
                      event.type === "ai_insight" && "bg-purple-500",
                      event.type === "achievement" && "bg-gold",
                      event.type === "milestone" && "bg-blue-500",
                    )}
                  />

                  <CardContent className="p-4 flex-1">
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-full bg-background/50 hover:bg-background shadow-sm backdrop-blur-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleShareEvent(event)
                        }}
                      >
                        <Share2 className="h-4 w-4 text-muted-foreground hover:text-primary" />
                      </Button>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="mt-1 p-2 rounded-full bg-background shadow-sm shrink-0">
                        {getEventIcon(event.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base leading-tight group-hover:text-primary transition-colors pr-6">
                          {event.title}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                          {event.description}
                        </p>

                        {/* Stats Grid */}
                        {event.stats && (
                          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-border/10">
                            {event.stats.map((stat, i) => (
                              <div
                                key={i}
                                className="flex flex-col px-2 py-1 rounded bg-background/50 border border-border/10"
                              >
                                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                                  {stat.label}
                                </span>
                                <span className="text-xs font-bold font-mono">
                                  {stat.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Optional Image */}
                    {event.image && (
                      <div className="mt-4 rounded-lg overflow-hidden relative aspect-video shadow-sm">
                        <img
                          src={event.image}
                          alt={event.title}
                          className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            </div>
          ))}

          {/* Start Point */}
          <div className="relative pt-8 pb-4">
            <div className="absolute -left-[25px] top-10 h-4 w-4 rounded-full bg-muted border-2 border-muted-foreground flex items-center justify-center"></div>
            <div className="text-sm text-muted-foreground italic ml-1">
              Início da jornada no Goplay
            </div>
          </div>
        </div>
      </div>

      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={shareContent.title}
        description={shareContent.description}
      />
    </div>
  )
}
