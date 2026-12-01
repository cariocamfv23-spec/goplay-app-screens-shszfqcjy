// Arena Go 3.7 — service de competições amadoras reais (arena_competitions).
// Leitura pública (RLS select public); escrita só para autenticados (admin).
import { supabase } from "@/lib/supabase/client"
import type {
  ArenaCompetition,
  ArenaCompetitionFilters,
  ArenaCompetitionInput,
  ArenaCompetitionSituation,
  ArenaCompetitionValidationState,
} from "@/types/arena-competitions"

/** Parâmetros do upsert — interface nomeada (tipos inline de 1 linha quebram tsc após o formatter). */
export interface ArenaCompetitionUpsertValues {
  name: string
  city?: string | null
  sport?: string
  organizer?: string | null
  description?: string | null
  situation?: string
  source_name?: string | null
  source_url?: string | null
  official_url?: string | null
  verified?: boolean
}

// Lista canônica de situações (usada pelo painel admin e pelos filtros).
export const ARENA_COMPETITION_SITUATIONS: readonly ArenaCompetitionSituation[] =
  [
    "Em andamento",
    "Inscrições abertas",
    "Programada",
    "Encerrada",
    "Suspensa",
  ] as const

function errMessage(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message)
  }
  return "Erro inesperado"
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

/** Situações que indicam competição corrente/futura (não encerrada nem suspensa). */
export const ARENA_COMPETITION_CURRENT_SITUATIONS = [
  "Em andamento",
  "Inscrições abertas",
  "Programada",
] as const

export const arenaCompetitionsService = {
  async list(filters?: ArenaCompetitionFilters): Promise<{
    data: ArenaCompetition[]
    error: string | null
  }> {
    try {
      let query = supabase
        .from("arena_competitions")
        .select("*")
        .order("start_date", { ascending: false, nullsFirst: false })

      if (filters?.situation) query = query.eq("situation", filters.situation)
      if (filters?.sport) query = query.ilike("sport", `%${filters.sport}%`)
      if (filters?.city) query = query.eq("city", filters.city)
      if (filters?.region) query = query.ilike("region", `%${filters.region}%`)
      if (filters?.verified) query = query.eq("verified", true)

      const { data, error } = await query
      if (error) return { data: [], error: errMessage(error) }
      return {
        data: (data || []) as unknown as ArenaCompetition[],
        error: null,
      }
    } catch (err) {
      return { data: [], error: errMessage(err) }
    }
  },

  async get(id: string): Promise<{
    data: ArenaCompetition | null
    error: string | null
  }> {
    try {
      const { data, error } = await supabase
        .from("arena_competitions")
        .select("*")
        .eq("id", id)
        .maybeSingle()
      if (error) return { data: null, error: errMessage(error) }
      return {
        data: data as unknown as ArenaCompetition || null,
        error: null,
      }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  async getFacets(): Promise<{
    cities: string[]
    regions: string[]
    sports: string[]
    situations: string[]
  }> {
    try {
      const { data, error } = await supabase
        .from("arena_competitions")
        .select("city, region, sport, situation")
      if (error) {
        return { cities: [], regions: [], sports: [], situations: [] }
      }
      const cities = new Set<string>()
      const regions = new Set<string>()
      const sports = new Set<string>()
      const situations = new Set<string>()
      for (const row of (data || []) as Record<string, string | null>[]) {
        if (row.city) cities.add(row.city)
        if (row.region) regions.add(row.region)
        if (row.sport) sports.add(row.sport)
        if (row.situation) situations.add(row.situation)
      }
      return {
        cities: [...cities].sort((a, b) => a.localeCompare(b, "pt-BR")),
        regions: [...regions].sort((a, b) => a.localeCompare(b, "pt-BR")),
        sports: [...sports].sort((a, b) => a.localeCompare(b, "pt-BR")),
        situations: [...situations].sort((a, b) => a.localeCompare(b, "pt-BR")),
      }
    } catch {
      return { cities: [], regions: [], sports: [], situations: [] }
    }
  },

  /** Upsert com dedupe por nome normalizado + cidade (variação de nome não cria duplicata). */
  async upsert(values: ArenaCompetitionUpsertValues): Promise<{
    data: ArenaCompetition | null
    error: string | null
  }> {
    try {
      const payload = {
        ...values,
        name_normalized: normalize(values.name),
      }
      const { data, error } = await supabase
        .from("arena_competitions")
        .upsert(payload, { onConflict: "name_normalized,city" })
        .select()
        .maybeSingle()
      if (error) return { data: null, error: errMessage(error) }
      return {
        data: data as unknown as ArenaCompetition || null,
        error: null,
      }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },

  /** Lista plana para facets/indicadores (admin ignora RLS via service role; aqui é público). */
  async listAllValid(): Promise<ArenaCompetition[]> {
    try {
      const { data, error } = await supabase
        .from("arena_competitions")
        .select("*")
        .order("name", { ascending: true })
      if (error) return []
      return (data || []) as unknown as ArenaCompetition[]
    } catch {
      return []
    }
  },

  async update(id: string, values: Partial<ArenaCompetition>): Promise<{
    data: ArenaCompetition | null
    error: string | null
  }> {
    try {
      const payload: Record<string, unknown> = { ...values }
      if (values.name) payload.name_normalized = normalize(values.name)
      const { data, error } = await supabase
        .from("arena_competitions")
        .update(payload)
        .eq("id", id)
        .select()
        .maybeSingle()
      if (error) return { data: null, error: errMessage(error) }
      return {
        data: data as unknown as ArenaCompetition || null,
        error: null,
      }
    } catch (err) {
      return { data: null, error: errMessage(err) }
    }
  },
}

// Painel admin — CRUD completo (RLS autenticado permite insert/update pós-migration).
export const competitionsService = {
  ...arenaCompetitionsService,

  async adminListAll(): Promise<ArenaCompetition[]> {
    try {
      const { data, error } = await supabase
        .from("arena_competitions")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) return []
      return (data || []) as unknown as ArenaCompetition[]
    } catch {
      return []
    }
  },

  /** Indicadores reais calculados do banco (nenhum contador fixo). */
  async adminStats() {
    const items = await this.adminListAll()
    const states = new Set<string>()
    const cities = new Set<string>()
    const sports = new Set<string>()
    const organizers = new Set<string>()
    for (const c of items) {
      if (c.state) states.add(c.state)
      if (c.city) cities.add(c.city)
      if (c.sport) sports.add(c.sport)
      if (c.organizer) organizers.add(c.organizer)
    }
    return {
      total: items.length,
      found: items.filter((c) => c.validation_state === "Encontrada").length,
      confirmed: items.filter((c) => c.validation_state === "Confirmada")
        .length,
      awaitingValidation: items.filter(
        (c) => c.validation_state === "Em verificação" || !c.verified,
      ).length,
      active: items.filter((c) => c.situation === "Em andamento").length,
      upcoming: items.filter(
        (c) =>
          ARENA_COMPETITION_CURRENT_SITUATIONS.includes(
            c.situation as typeof ARENA_COMPETITION_CURRENT_SITUATIONS[number],
          ) && c.situation !== "Em andamento",
      ).length,
      ended: items.filter((c) => c.situation === "Encerrada").length,
      statesCount: states.size,
      citiesCount: cities.size,
      sportsCount: sports.size,
      organizersCount: organizers.size,
      states: [...states].sort(),
      cities: [...cities].sort((a, b) => a.localeCompare(b, "pt-BR")),
      sports: [...sports].sort((a, b) => a.localeCompare(b, "pt-BR")),
    }
  },

  async adminCreate(input: ArenaCompetitionInput): Promise<{
    data: ArenaCompetition | null
    error: { message: string } | null
  }> {
    try {
      const payload = {
        ...input,
        name_normalized: normalize(input.name),
        last_checked_at: new Date().toISOString(),
      }
      const { data, error } = await supabase
        .from("arena_competitions")
        .insert(payload)
        .select()
        .maybeSingle()
      if (error) return { data: null, error }
      return {
        data: data as unknown as ArenaCompetition || null,
        error: null,
      }
    } catch (err) {
      return { data: null, error: { message: errMessage(err) } }
    }
  },

  async adminUpdate(
    id: string,
    input: Partial<ArenaCompetitionInput>,
  ): Promise<{
    data: ArenaCompetition | null
    error: { message: string } | null
  }> {
    try {
      const payload: Record<string, unknown> = { ...input }
      if (input.name) payload.name_normalized = normalize(input.name)
      payload.last_checked_at = new Date().toISOString()
      const { data, error } = await supabase
        .from("arena_competitions")
        .update(payload)
        .eq("id", id)
        .select()
        .maybeSingle()
      if (error) return { data: null, error }
      return {
        data: data as unknown as ArenaCompetition || null,
        error: null,
      }
    } catch (err) {
      return { data: null, error: { message: errMessage(err) } }
    }
  },
}
