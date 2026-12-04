// Arena Go 3.9 — Fase 1 — Ponto de entrada para o cadastro de organizador.
// Card que aparece no fim da home da Arena (rota /arena), em qualquer aba,
// com visual coerente com cada tema (World escuro Roxo Serenity + Dourado
// Soft; Amateur claro). Aponta para /arena/organizador (rota nova — a antiga
// /organizer permanece intocada).
import { useNavigate } from "react-router-dom"
import { ArrowRight, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ArenaArea } from "./ArenaGo"

const AREA_TONE: Record<ArenaArea, string> = {
  World:
    "border-purple-500/20 bg-gradient-to-br from-[#17102b] via-[#1d1338] to-[#241646] text-purple-50",
  Amateur: "border-emerald-200 bg-white/80 text-emerald-950 shadow-sm",
  Unclassified: "border-zinc-700 bg-zinc-900/60 text-zinc-100",
}

const AREA_MUTED: Record<ArenaArea, string> = {
  World: "text-purple-200/70",
  Amateur: "text-emerald-800/80",
  Unclassified: "text-zinc-400",
}

const AREA_BUTTON: Record<ArenaArea, string> = {
  World: "bg-amber-400 text-purple-950 hover:bg-amber-300",
  Amateur: "bg-emerald-600 text-white hover:bg-emerald-500",
  Unclassified: "bg-purple-600 text-white hover:bg-purple-500",
}

export function OrganizerEntryCard({ area }: { area: ArenaArea }) {
  const navigate = useNavigate()
  return (
    <section
      className={cn(
        "rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center gap-4",
        AREA_TONE[area],
      )}
      aria-label="Cadastro de organizador Arena Go"
    >
      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-bold text-lg">É organizador de eventos?</h2>
        </div>
        <p className={cn("text-sm", AREA_MUTED[area])}>
          Crie seu cadastro institucional na Arena Go — modalidades, cidade e
          contato. Após a validação pela equipe Goplay, sua organização passa a
          gerir competições (próxima fase).
        </p>
      </div>
      <Button
        onClick={() => navigate("/arena/organizador")}
        className={cn("shrink-0 gap-2", AREA_BUTTON[area])}
        aria-label="Abrir cadastro de organizador"
      >
        Cadastro de organizador
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </section>
  )
}
