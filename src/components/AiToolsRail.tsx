import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import {
  Brain,
  Activity,
  Dumbbell,
  ScanEye,
  Film,
  Ghost,
  Swords,
  UserCircle2,
  Sparkles,
  Zap,
  Clock,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"

interface Tool {
  id: string
  icon: any
  label: string
  color: string
  path: string
  isNew?: boolean
}

const tools: Tool[] = [
  {
    id: "timeshift",
    icon: Clock,
    label: "Time Shift",
    color:
      "text-gold bg-gradient-to-br from-gold/20 via-gold/10 to-transparent border-gold/30 shadow-amber-950/20",
    path: "/timeshift",
    isNew: true,
  },
  {
    id: "coach",
    icon: Brain,
    label: "AI Coach",
    color:
      "text-primary bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border-primary/30 shadow-purple-950/25",
    path: "/ai/coach",
  },
  {
    id: "motion",
    icon: Activity,
    label: "Motion Analysis",
    color:
      "text-foreground bg-gradient-to-br from-secondary/80 via-primary/10 to-transparent border-white/10 dark:border-white/10 shadow-primary/15",
    path: "/ai/motion-analysis",
  },
  {
    id: "editor",
    icon: Film,
    label: "Várzea Editor",
    color:
      "text-gold bg-gradient-to-br from-gold/20 via-primary/10 to-transparent border-gold/30 shadow-amber-950/20",
    path: "/ai/editor",
  },
  {
    id: "ghost",
    icon: Ghost,
    label: "Ghost Play",
    color:
      "text-muted-foreground bg-gradient-to-br from-secondary/80 via-secondary/40 to-transparent border-border/60 shadow-black/10",
    path: "/ai/ghost-play",
  },
  {
    id: "arena",
    icon: Swords,
    label: "Arena Mode",
    color:
      "text-primary bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border-primary/30 shadow-purple-950/25",
    path: "/ai/arena-mode",
  },
  {
    id: "injury",
    icon: ScanEye,
    label: "Injury Scanner",
    color:
      "text-gold bg-gradient-to-br from-gold/20 via-gold/10 to-transparent border-gold/30 shadow-amber-950/20",
    path: "/ai/injury-scanner",
  },
  {
    id: "library",
    icon: Dumbbell,
    label: "Exercise Lib",
    color:
      "text-foreground bg-gradient-to-br from-secondary/80 via-secondary/40 to-transparent border-border/60 shadow-black/10",
    path: "/ai/library",
  },
  {
    id: "avatar",
    icon: UserCircle2,
    label: "AI Avatar",
    color:
      "text-primary bg-gradient-to-br from-primary/25 via-gold/15 to-transparent border-primary/30 shadow-purple-950/30",
    path: "/ai/avatar",
  },
  {
    id: "oracle",
    icon: Sparkles,
    label: "Oráculo",
    color:
      "text-gold bg-gradient-to-br from-gold/25 via-gold/15 to-transparent border-gold/40 shadow-amber-950/30",
    path: "/ai/oracle",
  },
  {
    id: "nft",
    icon: Zap,
    label: "Stickers",
    color:
      "text-primary bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border-primary/30 shadow-purple-950/25",
    path: "/ai/nft-creator",
  },
]

export function AiToolsRail() {
  const navigate = useNavigate()

  return (
    <div className="w-full py-4 space-y-3">
      <div className="px-4 flex items-center justify-between">
        <h2 className="font-bold text-base sm:text-lg flex items-center gap-2 tracking-tight">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-primary to-gold flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span>Estúdio AI</span>
        </h2>
        <button
          type="button"
          onClick={() => navigate("/ai/coach")}
          className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          Ver todos
        </button>
      </div>

      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex w-max space-x-3 p-4 pt-1">
          {tools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => navigate(tool.path)}
              className={cn(
                "flex flex-col items-center justify-center gap-2 min-w-[76px] p-2 rounded-2xl transition-all duration-200 hover:bg-secondary/40 active:scale-95 group relative",
              )}
            >
              <div
                className={cn(
                  "w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border backdrop-blur-md shadow-md transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1 group-active:scale-95 group-hover:scale-105",
                  tool.color,
                )}
              >
                <tool.icon className="w-6 h-6 drop-shadow-sm transition-transform duration-300 group-hover:scale-110" />
                {tool.isNew && (
                  <span className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-purple-600 via-primary to-gold text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full shadow-lg shadow-purple-950/60 border border-gold/40 animate-pulse">
                    NOVO
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors tracking-tight">
                {tool.label}
              </span>
            </button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="hidden" />
      </ScrollArea>
    </div>
  )
}
