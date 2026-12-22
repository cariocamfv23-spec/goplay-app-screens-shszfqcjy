// Goplay Match — tela /matchmaking REAL (Etapa 2): descoberta de equipes e
// atletas via matchDiscoveryService (sport-match-discovery.ts) — SEM MOCK_*.
// Estados: carregamento (skeleton), lista com resultados, vazio HONESTO
// (card dashed — as tabelas estão realmente zeradas hoje) e erro de
// rede/permissão DISTINTO de lista vazia (meta.error → role="alert").
// Interesses via RPC interest_send (delegação seekingService): idempotência
// no servidor; resultado duplicado vira aviso informativo, não erro.
// Conversar SOMENTE com interesse aceito, abrindo a conversa canônica já
// existente (rota /messages/user-{id}, navegação SPA).
// Compatibilidade: apenas selos explicáveis de atributos reais (mesma
// modalidade/cidade/categoria) — nenhum percentual inventado.
// Reservas de quadra, agenda, rateios e financeiro: fora da apresentação
// pública (em breve). Roxo Serenity + Dourado Soft, mobile-first.
// Interfaces nomeadas multilinha — formatter-proof (0.0.1349).
import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { GoldPillButton } from "@/pages/opportunities/opportunity-visuals"
import { Card, CardContent } from "@/components/ui/card"
import { Loader2, RefreshCw, Search } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase/client"
import { seekingService } from "@/services/sport-match"
import type {
  SportAthleteSeeking,
  SportInterest,
  SportTeamSeeking,
} from "@/services/sport-match"
import { matchDiscoveryService } from "@/services/sport-match-discovery"
import type {
  AthleteSeekingPublic,
  TeamSeekingPublic,
} from "@/services/sport-match-discovery"
import {
  CATEGORY_OPTIONS,
  GENDER_OPTIONS,
  LEVEL_OPTIONS,
  MatchPageShell,
  SPORT_OPTIONS,
  TEAM_TYPE_OPTIONS,
} from "@/pages/opportunities/match-shared"
import {
  AthleteCard,
  DiscoverySkeleton,
  TeamCard,
} from "./match-discovery-cards"

const PAGE_SIZE = 12

/** Interface nomeada multilinha — formatter-proof. */
interface DiscoveryState<T> {
  items: T[]
  page: number
  total: number
  hasNext: boolean
  loading: boolean
  error: string | null
  loaded: boolean
}

/** Interface nomeada multilinha — formatter-proof. */
interface FiltersState {
  sport: string
  position: string
  category: string
  level: string
  gender: string
  state: string
  city: string
  teamType: string
}

const INITIAL_FILTERS: FiltersState = {
  sport: "Futebol",
  position: "",
  category: "",
  level: "",
  gender: "",
  state: "",
  city: "",
  teamType: "",
}

function emptyDiscovery<T>(): DiscoveryState<T> {
  return {
    items: [],
    page: 1,
    total: 0,
    hasNext: false,
    loading: true,
    error: null,
    loaded: false,
  }
}

function nonEmpty(value: string): string | null {
  return value.trim() ? value.trim() : null
}

/** Interface nomeada multilinha — formatter-proof. */
interface FieldOption {
  value: string
  label: string
}

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: readonly string[] | readonly FieldOption[]
}

function FilterSelect(props: FieldProps) {
  const normalized = props.options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  )
  return (
    <div className="space-y-1">
      <label
        htmlFor={props.id}
        className="text-[11px] font-semibold text-purple-200/90"
      >
        {props.label}
      </label>
      <select
        id={props.id}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="w-full rounded-lg border border-purple-400/25 bg-[#1c1338] px-2.5 py-2 text-sm text-purple-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
      >
        <option value="">Todos</option>
        {normalized.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function FilterText(props: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="space-y-1">
      <label
        htmlFor={props.id}
        className="text-[11px] font-semibold text-purple-200/90"
      >
        {props.label}
      </label>
      <input
        id={props.id}
        type="text"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="w-full rounded-lg border border-purple-400/25 bg-[#1c1338] px-2.5 py-2 text-sm text-purple-50 placeholder:text-purple-300/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
      />
    </div>
  )
}

interface ErrorBlockProps {
  message: string
  onRetry: () => void
}

function ErrorBlock(props: ErrorBlockProps) {
  return (
    <div
      role="alert"
      className="space-y-2 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200"
    >
      <p className="font-semibold">
        Não foi possível carregar as buscas agora.
      </p>
      <p className="text-xs text-rose-200/80">{props.message}</p>
      <GoldPillButton
        ariaLabel="Tentar carregar novamente"
        onClick={props.onRetry}
        size="sm"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        Tentar novamente
      </GoldPillButton>
    </div>
  )
}

interface EmptyBlockProps {
  title: string
  description: string
}

function EmptyBlock(props: EmptyBlockProps) {
  return (
    <Card className="border-dashed border-purple-400/30 bg-white/5">
      <CardContent className="space-y-2 p-6 text-center">
        <Search
          className="mx-auto h-6 w-6 text-purple-300"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold">{props.title}</p>
        <p className="text-xs text-purple-100/80">{props.description}</p>
      </CardContent>
    </Card>
  )
}

export default function Matchmaking() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [authLoading, setAuthLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [myTeamSeekings, setMyTeamSeekings] = useState<SportTeamSeeking[]>([])
  const [myAthleteSeekings, setMyAthleteSeekings] =
    useState<SportAthleteSeeking[]>([])
  const [sentInterests, setSentInterests] = useState<SportInterest[]>([])
  const [tab, setTab] = useState<"teams" | "athletes">("teams")
  const [filters, setFilters] = useState<FiltersState>(INITIAL_FILTERS)
  const [teamsState, setTeamsState] =
    useState<DiscoveryState<TeamSeekingPublic>>(emptyDiscovery())
  const [athletesState, setAthletesState] =
    useState<DiscoveryState<AthleteSeekingPublic>>(emptyDiscovery())
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const filtersKey = JSON.stringify(filters)

  useEffect(() => {
    let active = true
    const run = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!active) return
      const uid = session?.user?.id ?? null
      setUserId(uid)
      setAuthLoading(false)
      if (uid) {
        const [teams, athletes, interests] = await Promise.all([
          seekingService.listMyTeamSeekings(),
          seekingService.listMyAthleteSeekings(),
          seekingService.listMyInterests(),
        ])
        if (!active) return
        setMyTeamSeekings(teams)
        setMyAthleteSeekings(athletes)
        setSentInterests(interests.filter((i) => i.from_user === uid))
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [])

  const loadTeams = useCallback(
    async (page: number, append: boolean) => {
      setTeamsState((prev) => ({ ...prev, loading: true, error: null }))
      const result = await matchDiscoveryService.listActiveTeamSeekings(
        {
          sport: filters.sport,
          position: nonEmpty(filters.position),
          category: nonEmpty(filters.category),
          level: nonEmpty(filters.level),
          teamType: nonEmpty(filters.teamType),
          gender: nonEmpty(filters.gender),
          state: nonEmpty(filters.state),
          city: nonEmpty(filters.city),
        },
        page,
        PAGE_SIZE,
      )
      setTeamsState((prev) => ({
        items: append ? [...prev.items, ...result.items] : result.items,
        page,
        total: result.meta.total,
        hasNext: result.meta.hasNext,
        loading: false,
        error: result.meta.error,
        loaded: true,
      }))
    },
    [filters],
  )

  const loadAthletes = useCallback(
    async (page: number, append: boolean) => {
      setAthletesState((prev) => ({ ...prev, loading: true, error: null }))
      const result = await matchDiscoveryService.listActiveAthleteSeekings(
        {
          sport: filters.sport,
          position: nonEmpty(filters.position),
          category: nonEmpty(filters.category),
          level: nonEmpty(filters.level),
          gender: nonEmpty(filters.gender),
          state: nonEmpty(filters.state),
          city: nonEmpty(filters.city),
        },
        page,
        PAGE_SIZE,
      )
      setAthletesState((prev) => ({
        items: append ? [...prev.items, ...result.items] : result.items,
        page,
        total: result.meta.total,
        hasNext: result.meta.hasNext,
        loading: false,
        error: result.meta.error,
        loaded: true,
      }))
    },
    [filters],
  )

  useEffect(() => {
    setTeamsState(emptyDiscovery())
    setAthletesState(emptyDiscovery())
    void loadTeams(1, false)
    void loadAthletes(1, false)
    // filtersKey cobre todas as dependências de filtro (objeto serializado).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey])

  const activeAthleteSeeking = myAthleteSeekings.find(
    (s) => s.status === "ativa",
  )
  const activeTeamSeeking = myTeamSeekings.find((s) => s.status === "ativa")

  const interestStateFor = useCallback(
    (
      counterpartKind: "team" | "athlete",
      counterpartId: string,
    ): "none" | "pending" | "accepted" => {
      const related = sentInterests.filter((interest) =>
        counterpartKind === "team"
          ? interest.team_seeking_id === counterpartId
          : interest.athlete_seeking_id === counterpartId,
      )
      if (related.some((i) => i.status === "aceito")) return "accepted"
      if (related.some((i) => i.status === "enviado")) return "pending"
      return "none"
    },
    [sentInterests],
  )

  const pendingInterestFor = useCallback(
    (counterpartKind: "team" | "athlete", counterpartId: string) =>
      sentInterests.find(
        (interest) =>
          interest.status === "enviado" &&
          (counterpartKind === "team"
            ? interest.team_seeking_id === counterpartId
            : interest.athlete_seeking_id === counterpartId),
      ) ?? null,
    [sentInterests],
  )

  const acceptedInterestFor = useCallback(
    (counterpartKind: "team" | "athlete", counterpartId: string) =>
      sentInterests.find(
        (interest) =>
          interest.status === "aceito" &&
          (counterpartKind === "team"
            ? interest.team_seeking_id === counterpartId
            : interest.athlete_seeking_id === counterpartId),
      ) ?? null,
    [sentInterests],
  )

  const reloadMine = useCallback(async () => {
    if (!userId) return
    const [teams, athletes, interests] = await Promise.all([
      seekingService.listMyTeamSeekings(),
      seekingService.listMyAthleteSeekings(),
      seekingService.listMyInterests(),
    ])
    setMyTeamSeekings(teams)
    setMyAthleteSeekings(athletes)
    setSentInterests(interests.filter((i) => i.from_user === userId))
  }, [userId])

  const sendTeamInterest = async (team: TeamSeekingPublic) => {
    if (!userId) {
      toast({ title: "Entre para demonstrar interesse" })
      return
    }
    const mine = activeAthleteSeeking
    if (!mine) return
    setBusyKey(team.id + "|" + mine.id)
    const result = await matchDiscoveryService.sendInterest(
      team.id,
      mine.id,
      "athlete_to_team",
      null,
    )
    setBusyKey(null)
    if (!result.ok) {
      toast({
        title: "Não foi possível enviar o interesse",
        description: result.error ?? "Tente novamente em instantes.",
        variant: "destructive",
      })
      return
    }
    toast(
      result.duplicado
        ? { title: "Interesse já enviado" }
        : {
            title: "Interesse enviado!",
            description:
              "Se a equipe também se interessar, o chat privado é liberado.",
          },
    )
    void reloadMine()
  }

  const sendAthleteInterest = async (athlete: AthleteSeekingPublic) => {
    if (!userId) {
      toast({ title: "Entre para demonstrar interesse" })
      return
    }
    const mine = activeTeamSeeking
    if (!mine) return
    setBusyKey(mine.id + "|" + athlete.id)
    const result = await matchDiscoveryService.sendInterest(
      mine.id,
      athlete.id,
      "team_to_athlete",
      null,
    )
    setBusyKey(null)
    if (!result.ok) {
      toast({
        title: "Não foi possível enviar o interesse",
        description: result.error ?? "Tente novamente em instantes.",
        variant: "destructive",
      })
      return
    }
    toast(
      result.duplicado
        ? { title: "Interesse já enviado" }
        : {
            title: "Interesse enviado!",
            description:
              "Se o atleta também se interessar, o chat privado é liberado.",
          },
    )
    void reloadMine()
  }

  const cancelOne = async (interest: SportInterest) => {
    setBusyKey(interest.id)
    const result = await matchDiscoveryService.cancelInterest(interest.id)
    setBusyKey(null)
    if (!result.ok) {
      toast({
        title: "Ação não concluída",
        description: result.error ?? "Tente novamente.",
        variant: "destructive",
      })
      return
    }
    toast({ title: "Interesse retirado" })
    void reloadMine()
  }

  const openChat = (interest: SportInterest) => {
    if (!userId) return
    const counterpart =
      interest.from_user === userId ? interest.to_user : interest.from_user
    if (!counterpart) return
    navigate(`/messages/user-${counterpart}`)
  }

  const setFilter = (key: keyof FiltersState) => (value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  const canShowInterestActions = Boolean(userId)
  const hasOwnAthleteSeeking = Boolean(activeAthleteSeeking)
  const hasOwnTeamSeeking = Boolean(activeTeamSeeking)

  const renderTeams = () => {
    if (teamsState.loading && teamsState.items.length === 0) {
      return <DiscoverySkeleton />
    }
    if (teamsState.error) {
      return (
        <ErrorBlock
          message={teamsState.error}
          onRetry={() => void loadTeams(1, false)}
        />
      )
    }
    if (teamsState.loaded && teamsState.items.length === 0) {
      return (
        <EmptyBlock
          title="Nenhuma equipe anunciando vaga nesta modalidade"
          description={`Não há buscas ativas de equipes de ${filters.sport} com esses filtros agora — sem dado fictício aqui. Ajuste os filtros ou volte mais tarde: novas procuras aparecem automaticamente.`}
        />
      )
    }
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {teamsState.items.map((team) => {
            const state = interestStateFor("team", team.id)
            const pending = pendingInterestFor("team", team.id)
            return (
              <div key={team.id} className="space-y-1.5">
                <TeamCard
                  team={team}
                  interestState={state}
                  busy={busyKey !== null}
                  onInterest={sendTeamInterest}
                  onChat={(t) => {
                    const interest = acceptedInterestFor("team", t.id)
                    if (interest) openChat(interest)
                  }}
                />
                {state === "pending" && pending && canShowInterestActions ? (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void cancelOne(pending)}
                    aria-label={`Retirar interesse enviado para a equipe ${team.team_name}`}
                    className="text-[11px] font-semibold text-purple-200/70 underline-offset-2 hover:text-purple-50 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
                  >
                    Retirar interesse
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
        {teamsState.hasNext ? (
          <div className="flex justify-center pt-1">
            <GoldPillButton
              ariaLabel="Carregar mais equipes"
              disabled={teamsState.loading}
              onClick={() => void loadTeams(teamsState.page + 1, true)}
            >
              {teamsState.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : null}
              Carregar mais
            </GoldPillButton>
          </div>
        ) : null}
      </div>
    )
  }

  const renderAthletes = () => {
    if (athletesState.loading && athletesState.items.length === 0) {
      return <DiscoverySkeleton />
    }
    if (athletesState.error) {
      return (
        <ErrorBlock
          message={athletesState.error}
          onRetry={() => void loadAthletes(1, false)}
        />
      )
    }
    if (athletesState.loaded && athletesState.items.length === 0) {
      return (
        <EmptyBlock
          title="Nenhum atleta procurando equipe nesta modalidade"
          description={`Não há buscas ativas de atletas de ${filters.sport} com esses filtros agora — sem dado fictício aqui. Ajuste os filtros ou volte mais tarde.`}
        />
      )
    }
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {athletesState.items.map((athlete) => {
            const state = interestStateFor("athlete", athlete.id)
            const pending = pendingInterestFor("athlete", athlete.id)
            return (
              <div key={athlete.id} className="space-y-1.5">
                <AthleteCard
                  athlete={athlete}
                  interestState={state}
                  busy={busyKey !== null}
                  onInterest={sendAthleteInterest}
                  onChat={(a) => {
                    const interest = acceptedInterestFor("athlete", a.id)
                    if (interest) openChat(interest)
                  }}
                />
                {state === "pending" && pending && canShowInterestActions ? (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => void cancelOne(pending)}
                    aria-label="Retirar interesse enviado para este atleta"
                    className="text-[11px] font-semibold text-purple-200/70 underline-offset-2 hover:text-purple-50 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
                  >
                    Retirar interesse
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
        {athletesState.hasNext ? (
          <div className="flex justify-center pt-1">
            <GoldPillButton
              ariaLabel="Carregar mais atletas"
              disabled={athletesState.loading}
              onClick={() => void loadAthletes(athletesState.page + 1, true)}
            >
              {athletesState.loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : null}
              Carregar mais
            </GoldPillButton>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <MatchPageShell
      title="Goplay Match"
      subtitle="Buscas reais de equipes e atletas da comunidade. Demonstrou interesse dos dois lados? O chat privado abre para vocês."
    >
      {authLoading ? <DiscoverySkeleton /> : null}

      {!authLoading && !userId ? (
        <Card className="border-amber-300/30 bg-amber-300/5">
          <CardContent className="space-y-3 p-5 text-center">
            <p className="text-sm font-semibold">
              Entre para demonstrar interesse
            </p>
            <p className="text-xs text-purple-100/80">
              As buscas abaixo são públicas; para enviar interesse você precisa
              de uma conta (gratuita) e de uma procura publicada.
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

      {!authLoading && userId && !hasOwnAthleteSeeking && !hasOwnTeamSeeking ? (
        <Card className="border-dashed border-purple-400/30 bg-white/5">
          <CardContent className="space-y-2 p-5 text-center">
            <p className="text-sm font-semibold">
              Publique uma procura para demonstrar interesse
            </p>
            <p className="text-xs text-purple-100/80">
              O interesse conecta a sua procura com a de quem você viu — é
              gratuito. Publique a sua (time buscando atletas ou você buscando
              equipe) para habilitar o botão.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <GoldPillButton
                ariaLabel="Criar anúncio: meu time procura atletas"
                onClick={() => navigate("/oportunidades/meu-time-procura")}
              >
                Meu time procura
              </GoldPillButton>
              <GoldPillButton
                ariaLabel="Criar anúncio: estou procurando equipe"
                onClick={() => navigate("/oportunidades/procurando-equipe")}
              >
                Buscar equipe
              </GoldPillButton>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* ===== Filtros (compatíveis com o serviço de descoberta) ===== */}
      <section
        aria-label="Filtros de busca"
        className="space-y-3 rounded-xl border border-purple-400/20 bg-white/5 p-4"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <FilterSelect
            id="filtro-sport"
            label="Modalidade"
            value={filters.sport}
            onChange={setFilter("sport")}
            options={SPORT_OPTIONS}
          />
          <FilterText
            id="filtro-position"
            label="Posição"
            value={filters.position}
            onChange={setFilter("position")}
          />
          <FilterSelect
            id="filtro-category"
            label="Categoria"
            value={filters.category}
            onChange={setFilter("category")}
            options={CATEGORY_OPTIONS}
          />
          <FilterSelect
            id="filtro-level"
            label="Nível"
            value={filters.level}
            onChange={setFilter("level")}
            options={LEVEL_OPTIONS}
          />
          {tab === "teams" ? (
            <FilterSelect
              id="filtro-team-type"
              label="Tipo de equipe"
              value={filters.teamType}
              onChange={setFilter("teamType")}
              options={TEAM_TYPE_OPTIONS}
            />
          ) : (
            <FilterSelect
              id="filtro-gender"
              label="Gênero"
              value={filters.gender}
              onChange={setFilter("gender")}
              options={GENDER_OPTIONS}
            />
          )}
          <FilterText
            id="filtro-state"
            label="Estado (UF)"
            value={filters.state}
            onChange={setFilter("state")}
          />
          <FilterText
            id="filtro-city"
            label="Cidade"
            value={filters.city}
            onChange={setFilter("city")}
          />
        </div>
      </section>

      {/* ===== Abas: equipes / atletas ===== */}
      <div role="tablist" aria-label="Tipo de busca" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "teams"}
          onClick={() => setTab("teams")}
          className="flex-1 rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-60"
          style={
            tab === "teams"
              ? { background: "#C9A45C", color: "#2a1f4d" }
              : {
                  border: "1px solid rgba(147,130,196,0.35)",
                  color: "rgba(233,226,255,0.85)",
                }
          }
        >
          Equipes buscando atletas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "athletes"}
          onClick={() => setTab("athletes")}
          className="flex-1 rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-60"
          style={
            tab === "athletes"
              ? { background: "#C9A45C", color: "#2a1f4d" }
              : {
                  border: "1px solid rgba(147,130,196,0.35)",
                  color: "rgba(233,226,255,0.85)",
                }
          }
        >
          Atletas buscando equipe
        </button>
      </div>

      {tab === "teams" ? renderTeams() : renderAthletes()}

      <p className="pt-2 text-center text-xs text-purple-200/60">
        Compatibilidade exibida apenas como selos explicáveis (modalidade,
        cidade, categoria) — nenhuma porcentagem é inventada. Reservas de
        quadra, agenda e rateios: em breve. Interesses enviados e conexões
        aceitas ficam em{" "}
        <Link
          to="/oportunidades/meus-matches"
          className="font-semibold text-amber-200 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          Meus Matches
        </Link>
        .
      </p>
    </MatchPageShell>
  )
}
