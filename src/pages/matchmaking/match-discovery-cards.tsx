// Goplay Match — Etapa 2: helpers visuais e de compatibilidade da tela
// /matchmaking, sobre os tipos REAIS do matchDiscoveryService
// (sport-match-discovery.ts). Nenhuma precisão estatística inventada:
// compatibilidade vira SELOS explicáveis ("mesma modalidade", "mesma cidade"),
// nunca percentual fabricado. Sem MOCK_*.
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  CalendarDays,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessagesSquare,
  Send,
  Users,
} from "lucide-react"
import type {
  AthleteSeekingPublic,
  TeamSeekingPublic,
} from "@/services/sport-match-discovery"

/** Interface nomeada multilinha — formatter-proof (0.0.1349). */
export interface MatchBadgesProps {
  team: TeamSeekingPublic
  athleteUser: {
    sport: string | null
    city: string | null
    state: string | null
    category: string | null
  } | null
}

/**
 * Selos de compatibilidade EXPLICÁVEIS entre o anúncio da equipe e o contexto
 * do usuário (quando conhecido). Sem base para percentual — só fatos.
 */
export function TeamCompatBadges(props: MatchBadgesProps) {
  const { team, athleteUser } = props
  const badges: string[] = []
  if (athleteUser) {
    if (athleteUser.sport && team.sport && athleteUser.sport === team.sport) {
      badges.push("Mesma modalidade")
    }
    if (
      athleteUser.city &&
      team.city &&
      athleteUser.city.toLowerCase() === team.city.toLowerCase()
    ) {
      badges.push("Mesma cidade")
    } else if (
      athleteUser.state &&
      team.state &&
      athleteUser.state === team.state
    ) {
      badges.push("Mesmo estado")
    }
    if (
      athleteUser.category &&
      team.category &&
      athleteUser.category === team.category
    ) {
      badges.push("Mesma categoria")
    }
  }
  if (badges.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <Badge
          key={badge}
          variant="outline"
          className="border-emerald-400/30 bg-emerald-500/10 text-[10px] font-semibold text-emerald-200"
        >
          <Check className="mr-1 h-3 w-3" aria-hidden="true" />
          {badge}
        </Badge>
      ))}
    </div>
  )
}

/** Interface nomeada multilinha — formatter-proof. */
interface TeamCardProps {
  team: TeamSeekingPublic
  interestState: "none" | "pending" | "accepted"
  busy: boolean
  onInterest: (team: TeamSeekingPublic) => void
  onChat: (team: TeamSeekingPublic) => void
}

export function TeamCard(props: TeamCardProps) {
  const { team } = props
  const expired =
    team.expires_at != null &&
    team.expires_at < new Date().toISOString().slice(0, 10)
  return (
    <Card className="border-purple-400/20 bg-white/5">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold leading-snug">
              {team.team_name}
            </h3>
            <p className="mt-0.5 text-xs text-purple-200/70">
              Procura{" "}
              {team.quantity > 1 ? `${team.quantity} atletas` : "atleta"} —{" "}
              {team.position_sought === "outro" && team.position_other
                ? team.position_other
                : team.position_sought}
            </p>
          </div>
          <Badge className="shrink-0 bg-amber-400/90 text-purple-950 hover:bg-amber-300">
            {team.sport}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {team.category ? (
            <Badge variant="secondary" className="text-[10px]">
              {team.category}
            </Badge>
          ) : null}
          {team.level ? (
            <Badge variant="secondary" className="text-[10px]">
              {team.level}
            </Badge>
          ) : null}
          {team.gender ? (
            <Badge variant="secondary" className="text-[10px]">
              {team.gender}
            </Badge>
          ) : null}
          {team.team_type ? (
            <Badge variant="secondary" className="text-[10px]">
              {team.team_type}
            </Badge>
          ) : null}
        </div>

        <TeamCompatBadges team={team} athleteUser={null} />

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-purple-100/70">
          {team.city || team.state ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {[team.city, team.state].filter(Boolean).join(" - ")}
            </span>
          ) : null}
          {team.training_days ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              {team.training_days}
            </span>
          ) : null}
          {team.training_time ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {team.training_time}
            </span>
          ) : null}
          {team.accepts_beginners ? (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" aria-hidden="true" />
              Aceita iniciantes
            </span>
          ) : null}
        </div>

        {expired ? (
          <Badge
            variant="outline"
            className="border-zinc-500/30 bg-zinc-500/10 text-zinc-300"
          >
            Anúncio expirado
          </Badge>
        ) : null}

        <div className="flex gap-2">
          {props.interestState === "none" ? (
            <button
              type="button"
              disabled={props.busy || expired}
              onClick={() => props.onInterest(team)}
              aria-label={`Demonstrar interesse na equipe ${team.team_name}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-400/90 px-4 py-2 text-xs font-bold text-purple-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
            >
              {props.busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden />
              )}
              Tenho interesse
            </button>
          ) : null}
          {props.interestState === "pending" ? (
            <span
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-2 text-xs font-bold text-sky-300"
              role="status"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Interesse enviado — aguardando resposta
            </span>
          ) : null}
          {props.interestState === "accepted" ? (
            <button
              type="button"
              disabled={props.busy}
              onClick={() => props.onChat(team)}
              aria-label={`Conversar com a equipe ${team.team_name} pelo chat privado`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-400/90 px-4 py-2 text-xs font-bold text-purple-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
            >
              <MessagesSquare className="h-3.5 w-3.5" aria-hidden />
              Conversar
            </button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

/** Interface nomeada multilinha — formatter-proof. */
interface AthleteCardProps {
  athlete: AthleteSeekingPublic
  interestState: "none" | "pending" | "accepted"
  busy: boolean
  onInterest: (athlete: AthleteSeekingPublic) => void
  onChat: (athlete: AthleteSeekingPublic) => void
}

export function AthleteCard(props: AthleteCardProps) {
  const { athlete } = props
  return (
    <Card className="border-purple-400/20 bg-white/5">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold leading-snug">
              Atleta procura equipe
            </h3>
            <p className="mt-0.5 text-xs text-purple-200/70">
              {athlete.position_sought === "outro" && athlete.position_other
                ? athlete.position_other
                : athlete.position_sought}
              {athlete.experience ? ` · ${athlete.experience}` : ""}
            </p>
          </div>
          <Badge className="shrink-0 bg-amber-400/90 text-purple-950 hover:bg-amber-300">
            {athlete.sport}
          </Badge>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px]">
          {athlete.category ? (
            <Badge variant="secondary" className="text-[10px]">
              {athlete.category}
            </Badge>
          ) : null}
          {athlete.level ? (
            <Badge variant="secondary" className="text-[10px]">
              {athlete.level}
            </Badge>
          ) : null}
          {athlete.gender ? (
            <Badge variant="secondary" className="text-[10px]">
              {athlete.gender}
            </Badge>
          ) : null}
          {athlete.passport_linked ? (
            <Badge
              variant="outline"
              className="border-sky-400/30 bg-sky-500/10 text-[10px] text-sky-200"
            >
              Passaporte vinculado
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-purple-100/70">
          {athlete.city || athlete.state ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {[athlete.city, athlete.state].filter(Boolean).join(" - ")}
            </span>
          ) : null}
          {athlete.availability_trainings ? (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3 w-3" aria-hidden="true" />
              Treinos: {athlete.availability_trainings}
            </span>
          ) : null}
          {athlete.availability_games ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Jogos: {athlete.availability_games}
            </span>
          ) : null}
        </div>

        <div className="flex gap-2">
          {props.interestState === "none" ? (
            <button
              type="button"
              disabled={props.busy}
              onClick={() => props.onInterest(athlete)}
              aria-label={`Demonstrar interesse neste atleta de ${athlete.sport}`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-400/90 px-4 py-2 text-xs font-bold text-purple-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
            >
              {props.busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden />
              )}
              Tenho interesse
            </button>
          ) : null}
          {props.interestState === "pending" ? (
            <span
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-2 text-xs font-bold text-sky-300"
              role="status"
            >
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Interesse enviado — aguardando resposta
            </span>
          ) : null}
          {props.interestState === "accepted" ? (
            <button
              type="button"
              disabled={props.busy}
              onClick={() => props.onChat(athlete)}
              aria-label="Conversar pelo chat privado"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-400/90 px-4 py-2 text-xs font-bold text-purple-950 transition hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
            >
              <MessagesSquare className="h-3.5 w-3.5" aria-hidden />
              Conversar
            </button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

/** Skeleton do carregamento no padrão visual das cards. */
export function DiscoverySkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Carregando anúncios">
      {[0, 1, 2].map((i) => (
        <Card key={i} className="border-purple-400/20 bg-white/5">
          <CardContent className="space-y-3 p-4">
            <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
            <div className="h-8 w-full animate-pulse rounded-full bg-white/5" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
