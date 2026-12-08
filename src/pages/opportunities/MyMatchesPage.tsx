// Central de Oportunidades — Onda 2 — área "Meus Matches" do Goplay Match.
// Matches sugeridos (motivos EXATOS do RPC match_find — nenhuma precisão
// estatística inventada), interesses enviados/recebidos com ações
// (aceitar/recusar/cancelar), conexões aceitas e ações de encerrar procura.
// Tudo via seekingService (sport-match.ts) — SEM dado fictício: quando o
// banco está vazio, as seções mostram estados vazios convidando à ação.
// Design premium Roxo Serenity (#7C6BAF) + Dourado Soft (#C9A45C),
// mobile-first (Galaxy A54 / PWA). Interfaces nomeadas multilinha —
// formatter-proof (0.0.1349).
import { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  GoldPillButton,
  GoldSoftButton,
  OpportunityActionButton,
} from "./opportunity-visuals"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Separator } from "@/components/ui/separator"
import {
  Check,
  Handshake,
  Inbox,
  Loader2,
  MessagesSquare,
  Send,
  Sparkles,
  Square,
  UserMinus,
  X,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase/client"
import {
  seekingService,
  SEEKING_STATUS_LABELS,
  VERIFICATION_LABELS,
} from "@/services/sport-match"
import type {
  InterestDirection,
  InterestStatus,
  MatchMotivos,
  SeekingStatus,
  SportAthleteSeeking,
  SportInterest,
  SportTeamSeeking,
} from "@/services/sport-match"
import {
  InterestStatusBadge,
  MatchPageShell,
  SeekingStatusBadge,
  VerificationBadge,
} from "./match-shared"

interface MyMatchesLoadState {
  loading: boolean
  userId: string | null
}

interface MatchesState {
  loading: boolean
  teamMatches: MatchMotivos[]
  athleteMatches: MatchMotivos[]
  error: string | null
}

interface InterestsState {
  loading: boolean
  received: SportInterest[]
  sent: SportInterest[]
}

interface MatchActionState {
  busyKey: string | null
  confirmTarget: {
    kind: "team" | "athlete"
    seekingId: string
    label: string
  } | null
}

/** Interface nomeada multilinha — formatter-proof (tipos inline re-achatados). */
interface SeekingRow {
  id: string
  status: SeekingStatus
}

function displayName(match: MatchMotivos): string {
  if (match.full_name) return match.full_name
  if (match.team_name) return match.team_name
  return "Perfil Goplay"
}

function isMyInterest(interest: SportInterest, userId: string | null): boolean {
  return userId !== null && interest.from_user === userId
}

/** Interface nomeada multilinha — formatter-proof. */
interface MatchCardProps {
  match: MatchMotivos
  busy: boolean
  onSend: (match: MatchMotivos) => void
  sentInterestIds: Set<string>
}

function MatchCard(props: MatchCardProps) {
  const { match } = props
  const alreadySent = props.sentInterestIds.has(
    (match.team_seeking_id ?? "") + "|" + (match.athlete_seeking_id ?? ""),
  )
  return (
    <Card className="border-purple-400/20 bg-white/5">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base font-bold leading-snug">
            {displayName(match)}
          </CardTitle>
          {match.sport ? (
            <Badge className="shrink-0 bg-amber-400/90 text-purple-950 hover:bg-amber-300">
              {match.sport}
            </Badge>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="grid grid-cols-1 gap-1 text-xs text-purple-100/80 sm:grid-cols-2">
          {match.position ? (
            <div>
              <dt className="inline font-semibold text-purple-50">Posição: </dt>
              <dd className="inline">{match.position}</dd>
            </div>
          ) : null}
          {match.level ? (
            <div>
              <dt className="inline font-semibold text-purple-50">Nível: </dt>
              <dd className="inline">{match.level}</dd>
            </div>
          ) : null}
          {match.location ? (
            <div>
              <dt className="inline font-semibold text-purple-50">Local: </dt>
              <dd className="inline">{match.location}</dd>
            </div>
          ) : null}
          {match.training ? (
            <div>
              <dt className="inline font-semibold text-purple-50">Treinos: </dt>
              <dd className="inline">{match.training}</dd>
            </div>
          ) : null}
          {typeof match.quantity === "number" && match.quantity > 0 ? (
            <div>
              <dt className="inline font-semibold text-purple-50">Vagas: </dt>
              <dd className="inline">{match.quantity}</dd>
            </div>
          ) : null}
        </dl>

        {match.motivos.length > 0 ? (
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">
              Por que deu match
            </p>
            <ul className="mt-1.5 space-y-1">
              {match.motivos.map((motivo) => (
                <li
                  key={motivo}
                  className="flex items-start gap-1.5 text-xs text-emerald-100/90"
                >
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300"
                    aria-hidden="true"
                  />
                  {motivo}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {match.avisos.length > 0 ? (
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Pontos de atenção
            </p>
            <ul className="mt-1.5 space-y-1">
              {match.avisos.map((aviso) => (
                <li
                  key={aviso}
                  className="flex items-start gap-1.5 text-xs text-amber-100/90"
                >
                  <X
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  {aviso}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-1">
          {alreadySent ? (
            <Badge
              variant="outline"
              className="border-sky-400/40 bg-sky-500/15 text-sky-200 text-xs"
            >
              Interesse enviado ✨
            </Badge>
          ) : (
            <OpportunityActionButton
              disabled={props.busy}
              onClick={() => props.onSend(match)}
              ariaLabel="Enviar interesse para este match"
              tone="gold"
              className="flex-1 min-w-36"
            >
              {props.busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-white"
                  aria-hidden
                />
              ) : (
                <Send className="h-4 w-4 text-amber-100" aria-hidden />
              )}
              Interesse ✨
            </OpportunityActionButton>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/** Interface nomeada multilinha — formatter-proof. */
interface InterestRowProps {
  interest: SportInterest
  mine: boolean
  counterpartLabel: string
  busy: boolean
  onAccept: (interest: SportInterest) => void
  onRecuse: (interest: SportInterest) => void
  onCancel: (interest: SportInterest) => void
  onChat: (interest: SportInterest) => void
}

function InterestRow(props: InterestRowProps) {
  const { interest } = props
  const pending = interest.status === "enviado"
  return (
    <li className="rounded-xl border border-purple-400/15 bg-white/5 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{props.counterpartLabel}</span>
        <InterestStatusBadge status={interest.status} />
      </div>
      {interest.message ? (
        <p className="mt-1 text-xs text-purple-100/80">“{interest.message}”</p>
      ) : null}
      {props.mine && pending ? (
        <GoldSoftButton
          disabled={props.busy}
          onClick={() => props.onCancel(interest)}
          ariaLabel="Retirar interesse enviado"
          className="mt-2"
        >
          <UserMinus className="h-3.5 w-3.5" aria-hidden />
          Retirar
        </GoldSoftButton>
      ) : null}
      {!props.mine && pending ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <OpportunityActionButton
            disabled={props.busy}
            onClick={() => props.onAccept(interest)}
            ariaLabel="Aceitar interesse"
            tone="emerald"
            size="sm"
          >
            <Check className="h-3.5 w-3.5 text-emerald-100" aria-hidden />
            Aceitar
          </OpportunityActionButton>
          <OpportunityActionButton
            disabled={props.busy}
            onClick={() => props.onRecuse(interest)}
            ariaLabel="Recusar interesse"
            tone="rose"
            size="sm"
          >
            <X className="h-3.5 w-3.5 text-rose-100" aria-hidden />
            Recusar
          </OpportunityActionButton>
        </div>
      ) : null}
      {interest.status === "aceito" ? (
        <div className="mt-2 space-y-2">
          <p className="text-xs font-semibold text-emerald-300">
            Conexão aceita — o chat privado entre vocês foi liberado no Goplay.
          </p>
          <OpportunityActionButton
            disabled={props.busy}
            onClick={() => props.onChat(interest)}
            ariaLabel="Conversar pelo chat privado"
            tone="gold"
            size="sm"
          >
            <MessagesSquare
              className="h-3.5 w-3.5 text-amber-100"
              aria-hidden
            />
            Conversar
          </OpportunityActionButton>
        </div>
      ) : null}
    </li>
  )
}

export default function MyMatchesPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [base, setBase] = useState<MyMatchesLoadState>({
    loading: true,
    userId: null,
  })
  const [teamSeekings, setTeamSeekings] = useState<SportTeamSeeking[]>([])
  const [athleteSeekings, setAthleteSeekings] = useState<SportAthleteSeeking[]>(
    [],
  )
  const [matches, setMatches] = useState<MatchesState>({
    loading: true,
    teamMatches: [],
    athleteMatches: [],
    error: null,
  })
  const [interests, setInterests] = useState<InterestsState>({
    loading: true,
    received: [],
    sent: [],
  })
  const [actions, setActions] = useState<MatchActionState>({
    busyKey: null,
    confirmTarget: null,
  })

  const loadMatchesFor = useCallback(
    async (
      kind: "team" | "athlete",
      seekings: SeekingRow[],
      fallbackUser: string | null,
    ) => {
      const collected: MatchMotivos[] = []
      for (const seeking of seekings) {
        if (seeking.status !== "ativa") continue
        const result = await seekingService.findMatches(kind, seeking.id, 20)
        if (!result.ok) {
          setMatches((prev) => ({
            ...prev,
            error: prev.error ?? result.error,
          }))
          continue
        }
        collected.push(...result.matches)
      }
      if (collected.length === 0 && fallbackUser) {
        setMatches((prev) => ({ ...prev, loading: false }))
        return
      }
      setMatches((prev) => ({
        ...prev,
        [kind === "team" ? "teamMatches" : "athleteMatches"]: collected,
      }))
    },
    [],
  )

  const reload = useCallback(async () => {
    setBase({ loading: true, userId: null })
    setMatches({
      loading: true,
      teamMatches: [],
      athleteMatches: [],
      error: null,
    })
    setInterests((prev) => ({ ...prev, loading: true }))
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const uid = session?.user?.id ?? null
    if (!uid) {
      setBase({ loading: false, userId: null })
      setMatches({
        loading: false,
        teamMatches: [],
        athleteMatches: [],
        error: null,
      })
      setInterests({ loading: false, received: [], sent: [] })
      return
    }
    setBase({ loading: false, userId: uid })
    const [teams, athletes, myInterests] = await Promise.all([
      seekingService.listMyTeamSeekings(),
      seekingService.listMyAthleteSeekings(),
      seekingService.listMyInterests(),
    ])
    setTeamSeekings(teams)
    setAthleteSeekings(athletes)
    setInterests({
      loading: false,
      received: myInterests.filter((i) => i.to_user === uid),
      sent: myInterests.filter((i) => i.from_user === uid),
    })
    await loadMatchesFor("team", teams, uid)
    await loadMatchesFor("athlete", athletes, uid)
    setMatches((prev) => ({ ...prev, loading: false }))
  }, [loadMatchesFor])

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!active) return
      await reload()
    }
    void run()
    return () => {
      active = false
    }
  }, [reload])

  const counterpartName = useCallback(
    (interest: SportInterest): string => {
      const matchesAll = [...matches.teamMatches, ...matches.athleteMatches]
      const key =
        interest.direction === "athlete_to_team"
          ? interest.team_seeking_id
          : interest.athlete_seeking_id
      const found = matchesAll.find((m) =>
        interest.direction === "athlete_to_team"
          ? m.team_seeking_id === key
          : m.athlete_seeking_id === key,
      )
      if (found) return displayName(found)
      return interest.direction === "athlete_to_team"
        ? "Equipe do seu match"
        : "Atleta interessado"
    },
    [matches.teamMatches, matches.athleteMatches],
  )

  const sendInterestFor = async (match: MatchMotivos) => {
    if (!base.userId) return
    if (!match.team_seeking_id || !match.athlete_seeking_id) return
    const direction: InterestDirection =
      match.team_seeking_id &&
      teamSeekings.some((t) => t.id === match.team_seeking_id)
        ? "team_to_athlete"
        : "athlete_to_team"
    const key =
      (match.team_seeking_id ?? "") + "|" + (match.athlete_seeking_id ?? "")
    setActions((prev) => ({ ...prev, busyKey: key }))
    const result = await seekingService.sendInterest(
      match.team_seeking_id,
      match.athlete_seeking_id,
      direction,
      null,
    )
    setActions((prev) => ({ ...prev, busyKey: null }))
    if (!result.ok) {
      toast({
        title: "Não foi possível enviar o interesse",
        description: result.error ?? "Tente novamente em instantes.",
        variant: "destructive",
      })
      return
    }
    toast({
      title: "Interesse enviado!",
      description:
        "Se a outra parte também se interessar, o chat privado entre vocês é liberado.",
    })
    void reload()
  }

  const respondTo = async (interest: SportInterest, accept: boolean) => {
    setActions((prev) => ({ ...prev, busyKey: interest.id }))
    const result = await seekingService.respondInterest(interest.id, accept)
    setActions((prev) => ({ ...prev, busyKey: null }))
    if (!result.ok) {
      toast({
        title: "Ação não concluída",
        description: result.error ?? "Tente novamente.",
        variant: "destructive",
      })
      return
    }
    toast({
      title: accept ? "Interesse aceito!" : "Interesse recusado",
      description: accept
        ? "Conexão liberada — continuem pelo chat do Goplay."
        : "A outra parte não é notificada do motivo.",
    })
    void reload()
  }

  /** Rota de chat existente do app: /messages/user-{id} resolve/cria a
   * conversa canônica (idempotente) via chatService — navegação SPA, sem
   * recarregar o app (nunca <a href> nem window.location). */
  const openChat = useCallback(
    (interest: SportInterest) => {
      if (!base.userId) return
      const counterpart =
        interest.from_user === base.userId
          ? interest.to_user
          : interest.from_user
      if (!counterpart) return
      navigate(`/messages/user-${counterpart}`)
    },
    [base.userId, navigate],
  )

  const cancelOne = async (interest: SportInterest) => {
    setActions((prev) => ({ ...prev, busyKey: interest.id }))
    const result = await seekingService.cancelInterest(interest.id)
    setActions((prev) => ({ ...prev, busyKey: null }))
    if (!result.ok) {
      toast({
        title: "Ação não concluída",
        description: result.error ?? "Tente novamente.",
        variant: "destructive",
      })
      return
    }
    toast({ title: "Interesse retirado" })
    void reload()
  }

  const endSeeking = async () => {
    const target = actions.confirmTarget
    if (!target) return
    setActions((prev) => ({ ...prev, busyKey: target.seekingId }))
    const result =
      target.kind === "team"
        ? await seekingService.setTeamSeekingStatus(
            target.seekingId,
            "encerrada",
          )
        : await seekingService.setAthleteSeekingStatus(
            target.seekingId,
            "encerrada",
          )
    setActions((prev) => ({ ...prev, busyKey: null, confirmTarget: null }))
    if (!result.ok) {
      toast({
        title: "Ação não concluída",
        description: result.error ?? "Tente novamente.",
        variant: "destructive",
      })
      return
    }
    toast({
      title: "Procura encerrada",
      description:
        "Ela deixa de gerar matches e de aparecer nas buscas. Você pode reativá-la a qualquer momento no formulário.",
    })
    void reload()
  }

  const activeTeamCount = teamSeekings.filter(
    (t) => t.status === "ativa",
  ).length
  const activeAthleteCount = athleteSeekings.filter(
    (a) => a.status === "ativa",
  ).length
  const acceptedInterests = interests.received.filter(
    (i) => i.status === "aceito",
  )
  const sentAccepted = interests.sent.filter((i) => i.status === "aceito")

  const matchesLoading = base.loading || matches.loading
  const anyTeamSeeking = teamSeekings.length > 0
  const anyAthleteSeeking = athleteSeekings.length > 0

  return (
    <MatchPageShell
      title="Meus Matches"
      subtitle="As sugestões do Goplay Match para as suas procuras ativas, seus interesses e suas conexões — tudo em um lugar."
    >
      {!base.loading && !base.userId ? (
        <Card className="border-amber-300/30 bg-amber-300/5">
          <CardContent className="space-y-3 p-5 text-center">
            <p className="text-sm font-semibold">Entre para ver seus matches</p>
            <p className="text-xs text-purple-100/80">
              O Goplay Match cruza as suas procuras com as do resto da
              comunidade — isso requer sua conta (gratuita).
            </p>
            <GoldPillButton
              className="w-full justify-center"
              ariaLabel="Entrar na sua conta"
              onClick={() => navigate("/login")}
            >
              Entrar
            </GoldPillButton>
          </CardContent>
        </Card>
      ) : null}

      {matchesLoading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 py-10 text-sm text-purple-200/80"
        >
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
          Carregando seus matches…
        </div>
      ) : null}

      {!matchesLoading && base.userId ? (
        <>
          {/* ===== Minhas procuras ativas ===== */}
          <section
            aria-label="Minhas procuras no Goplay Match"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200/90">
                Minhas procuras
              </h2>
              <div className="flex flex-wrap gap-2">
                {!anyTeamSeeking ? (
                  <GoldSoftButton
                    onClick={() => navigate("/oportunidades/meu-time-procura")}
                    ariaLabel="Criar anúncio: meu time procura atletas"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden />
                    Meu time procura
                  </GoldSoftButton>
                ) : null}
                {!anyAthleteSeeking ? (
                  <GoldSoftButton
                    onClick={() => navigate("/oportunidades/procurando-equipe")}
                    ariaLabel="Criar anúncio: estou procurando equipe"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    Buscar equipe
                  </GoldSoftButton>
                ) : null}
              </div>
            </div>

            {!anyTeamSeeking && !anyAthleteSeeking ? (
              <Card className="border-dashed border-purple-400/30 bg-white/5">
                <CardContent className="space-y-2 p-5 text-center">
                  <p className="text-sm font-semibold">
                    Nenhuma procura publicada ainda
                  </p>
                  <p className="text-xs text-purple-100/80">
                    Publique uma das duas procuras (gratuitas) para o motor
                    começar a sugerir matches: o seu time buscando atletas ou
                    você buscando uma equipe.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <GoldSoftButton
                      onClick={() =>
                        navigate("/oportunidades/meu-time-procura")
                      }
                      ariaLabel="Criar anúncio: meu time procura atletas"
                    >
                      Meu time procura
                    </GoldSoftButton>
                    <GoldSoftButton
                      onClick={() =>
                        navigate("/oportunidades/procurando-equipe")
                      }
                      ariaLabel="Criar anúncio: estou procurando equipe"
                    >
                      Buscar equipe
                    </GoldSoftButton>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <ul className="space-y-2">
              {teamSeekings.map((seeking) => (
                <li
                  key={seeking.id}
                  className="rounded-xl border border-purple-400/15 bg-white/5 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      {seeking.team_name} · {seeking.sport}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SeekingStatusBadge status={seeking.status} />
                      <VerificationBadge state={seeking.verification_state} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-purple-100/70">
                    {seeking.position_sought}
                    {seeking.city ? ` · ${seeking.city}` : ""}
                    {seeking.state ? `/${seeking.state}` : ""}
                    {typeof seeking.quantity === "number" &&
                    seeking.quantity > 1
                      ? ` · ${seeking.quantity} vagas`
                      : ""}
                  </p>
                  {seeking.status === "ativa" ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <GoldSoftButton
                        disabled={actions.busyKey === seeking.id}
                        onClick={() =>
                          setActions((prev) => ({
                            ...prev,
                            confirmTarget: {
                              kind: "team",
                              seekingId: seeking.id,
                              label: seeking.team_name,
                            },
                          }))
                        }
                        ariaLabel="Encerrar procura do time"
                        className="border-rose-400/30 text-rose-100 hover:border-rose-300/60 hover:bg-rose-500/15 hover:text-rose-50"
                      >
                        Encerrar procura
                      </GoldSoftButton>
                    </div>
                  ) : null}
                  {seeking.verification_state !== "verificada" &&
                  seeking.status === "ativa" ? (
                    <p className="mt-1.5 text-xs text-amber-200/90">
                      {VERIFICATION_LABELS[seeking.verification_state]} —
                      enquanto isso, o anúncio não aparece nas buscas públicas.
                    </p>
                  ) : null}
                </li>
              ))}
              {athleteSeekings.map((seeking) => (
                <li
                  key={seeking.id}
                  className="rounded-xl border border-purple-400/15 bg-white/5 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold">
                      Você como atleta · {seeking.sport}
                    </span>
                    <SeekingStatusBadge status={seeking.status} />
                  </div>
                  <p className="mt-1 text-xs text-purple-100/70">
                    {seeking.position_sought}
                    {seeking.city ? ` · ${seeking.city}` : ""}
                    {seeking.state ? `/${seeking.state}` : ""}
                  </p>
                  {seeking.status === "ativa" ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <GoldSoftButton
                        disabled={actions.busyKey === seeking.id}
                        onClick={() =>
                          setActions((prev) => ({
                            ...prev,
                            confirmTarget: {
                              kind: "athlete",
                              seekingId: seeking.id,
                              label: seeking.sport,
                            },
                          }))
                        }
                        ariaLabel="Encerrar procura de equipe"
                        className="border-rose-400/30 text-rose-100 hover:border-rose-300/60 hover:bg-rose-500/15 hover:text-rose-50"
                      >
                        Encerrar procura
                      </GoldSoftButton>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          <Separator className="bg-purple-400/15" />

          {/* ===== Matches sugeridos ===== */}
          <section
            aria-label="Matches sugeridos pelo Goplay Match"
            className="space-y-3"
          >
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200/90">
              Matches sugeridos
            </h2>
            {matches.error ? (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                Não foi possível calcular os matches agora: {matches.error}
              </p>
            ) : null}
            {!matches.error &&
            matches.teamMatches.length === 0 &&
            matches.athleteMatches.length === 0 ? (
              <Card className="border-dashed border-purple-400/30 bg-white/5">
                <CardContent className="space-y-2 p-5 text-center">
                  <p className="text-sm font-semibold">
                    Nenhum match sugerido no momento
                  </p>
                  <p className="text-xs text-purple-100/80">
                    Isso muda assim que equipes e atletas publicarem procuras
                    compatíveis com as suas (modalidade, posição, cidade,
                    disponibilidade). Sem pressa: avisamos aqui em Meus Matches.
                  </p>
                </CardContent>
              </Card>
            ) : null}
            {matches.teamMatches.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-amber-200/90">
                  Equipes compatíveis com as suas procuras
                </p>
                {matches.teamMatches.map((match, index) => (
                  <MatchCard
                    key={
                      (match.team_seeking_id ?? "t") +
                      "-" +
                      (match.athlete_seeking_id ?? "a") +
                      "-" +
                      index
                    }
                    match={match}
                    busy={actions.busyKey === keyOf(match)}
                    onSend={sendInterestFor}
                    sentInterestIds={sentKeys(interests.sent, base.userId)}
                  />
                ))}
              </div>
            ) : null}
            {matches.athleteMatches.length > 0 ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-amber-200/90">
                  Atletas compatíveis com as suas equipes
                </p>
                {matches.athleteMatches.map((match, index) => (
                  <MatchCard
                    key={
                      (match.athlete_seeking_id ?? "a") +
                      "-" +
                      (match.team_seeking_id ?? "t") +
                      "-" +
                      index
                    }
                    match={match}
                    busy={actions.busyKey === keyOf(match)}
                    onSend={sendInterestFor}
                    sentInterestIds={sentKeys(interests.sent, base.userId)}
                  />
                ))}
              </div>
            ) : null}
          </section>

          <Separator className="bg-purple-400/15" />

          {/* ===== Interesses recebidos ===== */}
          <section aria-label="Interesses recebidos" className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200/90">
              Interesses recebidos
            </h2>
            {interests.loading ? (
              <p className="py-4 text-center text-xs text-purple-200/70">
                Carregando…
              </p>
            ) : interests.received.length === 0 ? (
              <Card className="border-dashed border-purple-400/30 bg-white/5">
                <CardContent className="space-y-2 p-5 text-center">
                  <Inbox
                    className="mx-auto h-6 w-6 text-purple-300"
                    aria-hidden
                  />
                  <p className="text-sm font-semibold">
                    Nenhum interesse recebido ainda
                  </p>
                  <p className="text-xs text-purple-100/80">
                    Quando uma equipe ou atleta se interessar pelas suas
                    procuras, o convite aparece aqui para você aceitar ou
                    recusar.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-2">
                {interests.received.map((interest) => (
                  <InterestRow
                    key={interest.id}
                    interest={interest}
                    mine={isMyInterest(interest, base.userId)}
                    counterpartLabel={counterpartName(interest)}
                    busy={actions.busyKey === interest.id}
                    onAccept={(i) => respondTo(i, true)}
                    onRecuse={(i) => respondTo(i, false)}
                    onCancel={cancelOne}
                    onChat={openChat}
                  />
                ))}
              </ul>
            )}
          </section>

          <Separator className="bg-purple-400/15" />

          {/* ===== Interesses enviados ===== */}
          <section aria-label="Interesses enviados" className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200/90">
              Interesses enviados
            </h2>
            {interests.loading ? (
              <p className="py-4 text-center text-xs text-purple-200/70">
                Carregando…
              </p>
            ) : interests.sent.length === 0 ? (
              <Card className="border-dashed border-purple-400/30 bg-white/5">
                <CardContent className="space-y-2 p-5 text-center">
                  <Send
                    className="mx-auto h-6 w-6 text-purple-300"
                    aria-hidden
                  />
                  <p className="text-sm font-semibold">
                    Você ainda não enviou interesses
                  </p>
                  <p className="text-xs text-purple-100/80">
                    Ao ver um match acima que faça sentido, toque em “Enviar
                    interesse” — é gratuito e você pode retirar depois.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-2">
                {interests.sent.map((interest) => (
                  <InterestRow
                    key={interest.id}
                    interest={interest}
                    mine={isMyInterest(interest, base.userId)}
                    counterpartLabel={counterpartName(interest)}
                    busy={actions.busyKey === interest.id}
                    onAccept={(i) => respondTo(i, true)}
                    onRecuse={(i) => respondTo(i, false)}
                    onCancel={cancelOne}
                    onChat={openChat}
                  />
                ))}
              </ul>
            )}
          </section>

          <Separator className="bg-purple-400/15" />

          {/* ===== Conexões aceitas ===== */}
          <section aria-label="Conexões aceitas" className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-purple-200/90">
              <Handshake
                className="mr-1.5 inline h-4 w-4 text-amber-300"
                aria-hidden
              />
              Conexões aceitas
            </h2>
            {acceptedInterests.length === 0 && sentAccepted.length === 0 ? (
              <Card className="border-dashed border-purple-400/30 bg-white/5">
                <CardContent className="space-y-2 p-5 text-center">
                  <Handshake
                    className="mx-auto h-6 w-6 text-purple-300"
                    aria-hidden
                  />
                  <p className="text-sm font-semibold">
                    Nenhuma conexão aceita ainda
                  </p>
                  <p className="text-xs text-purple-100/80">
                    Quando um interesse for aceito pelos dois lados, a conexão
                    aparece aqui.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-2">
                {[...acceptedInterests, ...sentAccepted].map((interest) => (
                  <li
                    key={"conn-" + interest.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3"
                  >
                    <span className="text-sm font-semibold">
                      {counterpartName(interest)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-emerald-500/90 text-white hover:bg-emerald-500">
                        Conexão ativa
                      </Badge>
                      <OpportunityActionButton
                        ariaLabel="Conversar pelo chat privado"
                        onClick={() => openChat(interest)}
                        tone="gold"
                        size="sm"
                      >
                        <MessagesSquare
                          className="h-3.5 w-3.5 text-amber-100"
                          aria-hidden
                        />
                        Conversar
                      </OpportunityActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="pt-2 text-center text-xs text-purple-200/60">
            Procuras ativas: {activeTeamCount} de time · {activeAthleteCount} de
            atleta. Nenhuma precisão de compatibilidade é inventada — os motivos
            exibidos vêm direto do motor do Goplay Match.
          </p>
        </>
      ) : null}

      <AlertDialog
        open={actions.confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActions((prev) => ({ ...prev, confirmTarget: null }))
          }
        }}
      >
        <AlertDialogContent className="border-purple-400/30 bg-[#1c1338] text-purple-50">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Encerrar a procura{" "}
              {actions.confirmTarget ? `“${actions.confirmTarget.label}”` : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ela deixa de gerar matches e de aparecer nas buscas. Você pode
              reativá-la a qualquer momento no formulário da procura.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-purple-100">
              Manter ativa
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={actions.busyKey !== null}
              onClick={(event) => {
                event.preventDefault()
                void endSeeking()
              }}
              className="bg-rose-500/90 text-white hover:bg-rose-500"
            >
              {actions.busyKey !== null ? "Encerrando…" : "Encerrar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MatchPageShell>
  )
}

function keyOf(match: MatchMotivos): string {
  return (match.team_seeking_id ?? "") + "|" + (match.athlete_seeking_id ?? "")
}

function sentKeys(sent: SportInterest[], userId: string | null): Set<string> {
  if (!userId) return new Set()
  return new Set(
    sent
      .filter((i) => i.from_user === userId)
      .map(
        (i) => (i.team_seeking_id ?? "") + "|" + (i.athlete_seeking_id ?? ""),
      ),
  )
}
