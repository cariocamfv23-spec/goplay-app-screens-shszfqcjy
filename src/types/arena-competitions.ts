// Arena Go 3.7 — tipos das competições amadoras (espelham public.arena_competitions).
export type ArenaCompetitionSituation = "Em andamento" | "Inscrições abertas" | "Programada" | "Encerrada" | "Suspensa" | "A confirmar"

export type ArenaCompetitionValidationStatus = "pendente" | "validada" | "reprovada"

// 3.7.4 — estados de validação da pesquisa nacional (migration 20261201200000):
// 'Confirmada' = atividade atual comprovada em fonte oficial; 'Encontrada' =
// existência comprovada, temporada vigente ainda não confirmada.
export type ArenaCompetitionValidationState = "Encontrada" | "Em verificação" | "Confirmada" | "Aguardando organizador" | "Desatualizada" | "Encerrada"

/** Uma evidência textual com URL da fonte e data da consulta (pesquisa real). */
export interface ArenaCompetitionEvidence {
  text: string
  url: string
  checked_at?: string
}

export interface ArenaCompetition {
  id: string
  name: string
  name_normalized: string
  sport: string
  organizer: string | null
  country: string
  state: string
  city: string | null
  region: string | null
  category: string | null
  age_group: string | null
  gender: string | null
  level: string | null
  division: string | null
  season: string | null
  start_date: string | null
  end_date: string | null
  situation: ArenaCompetitionSituation
  regulation_url: string | null
  official_url: string | null
  public_page_url: string | null
  disclosure_channel: string | null
  source_name: string | null
  source_url: string | null
  description: string | null
  verified: boolean
  validation_status: ArenaCompetitionValidationStatus
  validation_state: ArenaCompetitionValidationState
  discovery_source: string | null
  evidences: ArenaCompetitionEvidence[] | null
  claim_status: string | null
  claimed_by: string | null
  last_checked_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ArenaCompetitionFilters {
  situation?: string
  sport?: string
  city?: string
  region?: string
  verified?: boolean
}

/** Campos editáveis no painel admin (subset escrevível da tabela). */
export interface ArenaCompetitionInput {
  name: string
  sport: string
  organizer?: string
  country?: string
  state?: string
  city?: string
  region?: string
  district?: string
  category?: string
  gender?: string
  age_group?: string
  level?: string
  division?: string
  season?: string
  start_date?: string
  end_date?: string
  situation: ArenaCompetitionSituation | string
  description?: string
  regulation_url?: string
  official_url?: string
  public_page_url?: string
  disclosure_channel?: string
  source_name?: string
  source_url?: string
  verified?: boolean
  validation_status?: ArenaCompetitionValidationStatus | string
  validation_state?: string
  claim_status?: string
}
