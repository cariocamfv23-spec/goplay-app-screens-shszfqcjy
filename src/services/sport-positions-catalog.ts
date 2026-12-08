// Central de Oportunidades — Onda 2 — catálogo de posições/funções POR
// MODALIDADE (pedido do usuário: "NUNCA posições de futebol em outros
// esportes"). Estrutura DINÂMICA e extensível: novas modalidades entram
// como novas chaves de POSITIONS_BY_SPORT sem tocar nas telas. O servidor
// (tabela sport_positions da Onda 1) permanece a fonte canônica; este
// catálogo é a base de fallback quando a tabela não tem a modalidade.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

export interface SportPositionOption {
  value: string
  label: string
}

export interface SportModalityConfig {
  sport: string
  positions: SportPositionOption[]
  /** Posições só fazem sentido nesta modalidade (ex.: modalidades individuais). */
  usesPositions: boolean
}

const FUTEBOL: SportPositionOption[] = [
  { value: "goleiro", label: "Goleiro" },
  { value: "zagueiro", label: "Zagueiro" },
  { value: "lateral", label: "Lateral" },
  { value: "volante", label: "Volante" },
  { value: "meia", label: "Meia" },
  { value: "ponta", label: "Ponta" },
  { value: "atacante", label: "Atacante" },
]

const FUTSAL: SportPositionOption[] = [
  { value: "goleiro", label: "Goleiro" },
  { value: "fixo", label: "Fixo" },
  { value: "ala", label: "Ala" },
  { value: "pivo", label: "Pivô" },
]

const BASQUETE: SportPositionOption[] = [
  { value: "armador", label: "Armador" },
  { value: "ala-armador", label: "Ala-armador" },
  { value: "ala", label: "Ala" },
  { value: "ala-pivo", label: "Ala-pivô" },
  { value: "pivo", label: "Pivô" },
]

const VOLEI: SportPositionOption[] = [
  { value: "levantador", label: "Levantador" },
  { value: "libero", label: "Líbero" },
  { value: "ponteiro", label: "Ponteiro" },
  { value: "central", label: "Central" },
  { value: "oposto", label: "Oposto" },
]

const HANDEBOL: SportPositionOption[] = [
  { value: "goleiro", label: "Goleiro" },
  { value: "ponta", label: "Ponta" },
  { value: "armador", label: "Armador" },
  { value: "central", label: "Central" },
  { value: "pivo", label: "Pivô" },
]

const RUGBY: SportPositionOption[] = [
  { value: "pilarete", label: "Pilarete" },
  { value: "hooker", label: "Hooker" },
  { value: "segunda-linha", label: "Segunda linha" },
  { value: "asa", label: "Asa" },
  { value: "oitavo", label: "Oitavo" },
  { value: "half-entrada", label: "Half de entrada" },
  { value: "half-abertura", label: "Half de abertura" },
  { value: "centro", label: "Centro" },
  { value: "ponta", label: "Ponta" },
  { value: "zagueiro-fullback", label: "Zagueiro (fullback)" },
]

const BEACH_TENNIS: SportPositionOption[] = [
  { value: "direita", label: "Direita" },
  { value: "esquerda", label: "Esquerda" },
]

const TEATRO_ESPORTIVO = [
  { value: "frente", label: "Frente" },
  { value: "fundo", label: "Fundo" },
] as const

const PADEL: SportPositionOption[] = [
  { value: "direita", label: "Direita" },
  { value: "esquerda", label: "Esquerda" },
]

const DUPLAS_VOLEI: SportPositionOption[] = [
  { value: "rede", label: "Rede" },
  { value: "fundo", label: "Fundo" },
]

/** Interface nomeada multilinha — formatter-proof (0.0.1349). */
interface SportCatalogEntry {
  sport: string
  sportLabel: string
  positions: string[]
}

/** Catálogo local — fallback e base para novas modalidades. */
export const POSITIONS_BY_SPORT: Record<string, SportPositionOption[]> = {
  Futebol: FUTEBOL,
  Futsal: FUTSAL,
  Basquete: BASQUETE,
  Vôlei: VOLEI,
  "Vôlei de praia": DUPLAS_VOLEI,
  Handebol: HANDEBOL,
  Rugby: RUGBY,
  "Beach tênis": BEACH_TENNIS,
  Padel: PADEL,
}

export const SPORT_CATALOG_ORDER = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei",
  "Vôlei de praia",
  "Handebol",
  "Rugby",
  "Beach tênis",
  "Padel",
  "Natação",
  "Atletismo",
  "Tênis",
  "Judô",
  "Jiu-Jitsu",
  "Artes marciais",
  "Ciclismo",
  "Ginástica",
  "Esportes paralímpicos",
] as const

/** Modalidades individuais — posição/função livre, sem lista fixa. */
export const INDIVIDUAL_SPORTS = new Set([
  "Natação",
  "Atletismo",
  "Tênis",
  "Judô",
  "Jiu-Jitsu",
  "Artes marciais",
  "Ciclismo",
  "Ginástica",
  "Esportes paralímpicos",
])

/**
 * Catálogo por modalidade na forma consumida pela Central de Oportunidades:
 * uma ENTRADA por modalidade (sport/sportLabel/positions) — as posições
 * individuais (sem lista fixa) entram com array vazio.
 * INDIVIDUAL_SPORTS vem ANTES deste inicializador: ele chama positionsForSport(),
 * que lê INDIVIDUAL_SPORTS — ordem invertida causava TDZ em runtime
 * ("Cannot access 'INDIVIDUAL_SPORTS' before initialization", v0.0.1520).
 */
export const SPORT_POSITIONS_CATALOG: SportCatalogEntry[] =
  SPORT_CATALOG_ORDER.map((sport) => ({
    sport,
    sportLabel: sport,
    positions: positionsForSport(sport).map((option) => option.value),
  }))

/** Config da modalidade: posições do catálogo local ou lista vazia (individual). */
export function positionsForSport(sport: string): SportPositionOption[] {
  if (INDIVIDUAL_SPORTS.has(sport)) return []
  return POSITIONS_BY_SPORT[sport] ?? []
}

export function usesPositions(sport: string): boolean {
  return !INDIVIDUAL_SPORTS.has(sport)
}

/** Interface nomeada multilinha — formatter-proof (inline types re-achatados). */
interface SportPositionDbRow {
  position: string
  position_label: string
}

/** Mescla as posições do banco (fonte canônica) com o fallback local. */
export function mergePositions(
  sport: string,
  dbRows: SportPositionDbRow[],
): SportPositionOption[] {
  if (!usesPositions(sport)) return []
  if (!dbRows.length) return positionsForSport(sport)
  const seen = new Set<string>()
  const merged: SportPositionOption[] = []
  for (const row of dbRows) {
    if (!row.position || seen.has(row.position)) continue
    seen.add(row.position)
    merged.push({
      value: row.position,
      label: row.position_label || row.position,
    })
  }
  for (const opt of positionsForSport(sport)) {
    if (!seen.has(opt.value)) {
      seen.add(opt.value)
      merged.push(opt)
    }
  }
  return merged
}
