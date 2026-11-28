// Arena Go 3.5-C: seção "Onde Assistir" — transmissões do dia e próximas 48h.
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import {
  BroadcastIcon,
  CalendarIcon,
  LocationIcon,
  NewsIcon,
} from "@/components/arena/ArenaIcons"
import type { ArenaBroadcast } from "@/types/arena"

interface BroadcastsSectionProps {
  broadcasts: ArenaBroadcast[]
  loading: boolean
  error: string | null
}

function formatWindow(dateStr: string | null | undefined): string {
  if (!dateStr) return "Data a definir"
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return "Data a definir"
  const today = new Date()
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  ).getTime()
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const dayDiff = Math.round((target - startOfToday) / 86400000)
  const time = d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })
  if (dayDiff === 0) return `Hoje · ${time}`
  if (dayDiff === 1) return `Amanhã · ${time}`
  if (dayDiff === -1) return `Ontem · ${time}`
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} · ${time}`
}

export function ArenaBroadcastsSection({
  broadcasts,
  loading,
  error,
}: BroadcastsSectionProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-7 w-56 rounded-xl" />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-64 rounded-2xl shrink-0" />
          ))}
        </div>
      </div>
    )
  }

  // Falha de query (ex.: banco indisponível) NUNCA mostra erro cru de banco:
  // exibe um estado elegante sem expor a mensagem técnica.
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center space-y-3 rounded-2xl border border-dashed border-border/60 bg-secondary/20">
        <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center">
          <BroadcastIcon className="w-7 h-7 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Não foi possível carregar as transmissões
        </p>
        <p className="text-xs text-muted-foreground max-w-sm">
          Tente atualizar a tela em instantes. Quando houver jogos confirmados
          na TV ou streaming, eles aparecem aqui automaticamente.
        </p>
      </div>
    )
  }

  if (broadcasts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center space-y-3 rounded-2xl border border-dashed border-border/60 bg-secondary/20">
        <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center">
          <BroadcastIcon className="w-7 h-7 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Nenhuma transmissão nas próximas 48h
        </p>
        <p className="text-xs text-muted-foreground max-w-sm">
          Quando houver jogos confirmados na TV ou streaming, eles aparecem aqui
          automaticamente.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BroadcastIcon className="w-5 h-5 text-purple-500" />
        <h2 className="text-lg font-bold tracking-tight">
          Onde Assistir nas próximas 48h
        </h2>
      </div>
      <ScrollArea className="w-full whitespace-nowrap -mx-5 px-5">
        <div className="flex w-max gap-3 pb-3 pt-1">
          {broadcasts.map((b) => (
            <div
              key={b.id}
              className="w-64 shrink-0 rounded-2xl border border-border/50 bg-card p-4 shadow-sm flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-foreground/90">
                  <NewsIcon className="w-3.5 h-3.5 text-purple-400" />
                  {b.sport}
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] font-bold border-purple-500/40 text-purple-500"
                >
                  {b.status}
                </Badge>
              </div>
              <p className="text-sm font-semibold leading-snug line-clamp-2 whitespace-normal">
                {b.match_name}
              </p>
              <div className="mt-auto space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-amber-500" />
                  {formatWindow(b.event_date)}
                  {b.event_time ? ` · ${b.event_time}` : ""}
                </div>
                <div className="flex items-center gap-1.5">
                  <LocationIcon className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="truncate">
                    {b.channel || "Canal a definir"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="hidden" />
      </ScrollArea>
    </div>
  )
}
