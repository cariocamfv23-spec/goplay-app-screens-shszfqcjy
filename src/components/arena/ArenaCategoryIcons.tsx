// Arena Go 3.6 — Família de ícones SVG exclusiva: categorias/competições.
// Mesma linguagem de traço do ArenaSportIcons (stroke 1.7, viewBox 24, sem emoji
// e sem biblioteca genérica). "A classificar"/"Não informado" NUNCA recebem
// ícone: o consumidor decide (renderTextOnly). Fallback elegante por slug.
import type { IconProps } from "./ArenaSportIcons"
import { iconStrokeClass } from "./ArenaSportIcons"

type Glyph = (props: IconProps) => React.JSX.Element

const S = iconStrokeClass

/* ---------- Áreas ---------- */

export const WorldIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="12" cy="12" r="8.2" />
    <path d="M3.8 12h16.4M12 3.8c2.4 2.3 3.6 5.1 3.6 8.2s-1.2 5.9-3.6 8.2c-2.4-2.3-3.6-5.1-3.6-8.2S9.6 6.1 12 3.8Z" />
  </svg>
)

export const AmateurIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4 20 12 5l8 15" />
    <path d="M7.2 14.5h9.6" />
    <circle cx="12" cy="19.4" r="1" fill="currentColor" stroke="none" />
  </svg>
)

/* ---------- Gênero ---------- */

export const MaleIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="10" cy="14" r="4.6" />
    <path d="M13.6 10.4 19 5m0 0h-4.4M19 5v4.4" />
  </svg>
)

export const FemaleIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="12" cy="9.4" r="4.6" />
    <path d="M12 14v6m-3-2.6h6" />
  </svg>
)

export const MixedGenderIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="9.2" cy="14.6" r="3.9" />
    <path d="M12 11.4 17 6.4m0 0h-3.6M17 6.4V10" />
    <circle cx="15.6" cy="15.2" r="3" />
    <path d="M17.8 12.9 20 10.7m0 0h-2.3M20 10.7v2.3" />
  </svg>
)

export const OpenGenderIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="12" cy="12" r="7.5" />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 4.5v2.2M12 17.3v2.2M4.5 12h2.2M17.3 12h2.2" />
  </svg>
)

/* ---------- Faixa etária / nível ---------- */

export const AgeGroupIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="8" cy="6.4" r="2.1" />
    <path d="M5 20v-4.2c0-1.6 1.3-2.9 3-2.9s3 1.3 3 2.9V20" />
    <circle cx="16.4" cy="8.2" r="2.5" />
    <path d="M12.6 20v-3.6c0-1.9 1.7-3.4 3.8-3.4s3.8 1.5 3.8 3.4V20" />
  </svg>
)

export const BaseCategoryIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4 20V9.5L12 5l8 4.5V20" />
    <path d="M4 20h16M9.5 20v-4.5h5V20" />
  </svg>
)

export const VeteranIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="12" cy="8" r="3.4" />
    <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M4 9.5c.8-3.2 4-5.5 8-5.5s7.2 2.3 8 5.5" strokeDasharray="2 2.4" />
  </svg>
)

export const LevelIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4 20h16" />
    <path d="M7 20v-5m5 5v-9m5 9V6" />
  </svg>
)

/* ---------- Competições ---------- */

export const TrophyIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M8 4.5h8v5a4 4 0 0 1-8 0v-5Z" />
    <path d="M8 6H4.8c0 3 1.4 4.6 3.4 4.9M16 6h3.2c0 3-1.4 4.6-3.4 4.9" />
    <path d="M12 13.5v3.5m-3.5 3h7m-5.5-3h4" />
  </svg>
)

export const MedalIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M8.5 3.5h7L13 9h-2L8.5 3.5Z" />
    <circle cx="12" cy="14.6" r="5" />
    <path d="m12 12.4 1 2h2.1l-1.7 1.3.6 2.1-2-1.3-2 1.3.6-2.1-1.7-1.3H11l1-2Z" />
  </svg>
)

export const ChampionshipIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M12 3.5 21 9l-9 5.5L3 9l9-5.5Z" />
    <path d="M6.5 11.6v4.2c0 1.6 2.5 3.2 5.5 3.2s5.5-1.6 5.5-3.2v-4.2" />
  </svg>
)

export const CupIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M6.5 4.5h11v5.2a5.5 5.5 0 0 1-11 0V4.5Z" />
    <path d="M17.5 6h2.8c0 2.6-1.1 4.2-2.9 4.7M6.5 6H3.7c0 2.6 1.1 4.2 2.9 4.7" />
    <path d="M12 15.2v2.3m-4 2.5h8" />
  </svg>
)

export const LeagueIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4.5 12a7.5 7.5 0 1 1 15 0" />
    <path d="M4.5 12v5.5h4M19.5 12v5.5h-4" />
    <circle cx="12" cy="12" r="2.4" />
  </svg>
)

export const TournamentIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M12 20.5v-5m0 0L7 11V8.5m5 6.5 5-4V8.5" />
    <path d="M5 5.5h4v3H5zM15 5.5h4v3h-4zM10 15.5h4v3h-4z" />
  </svg>
)

export const SeriesIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="4" y="5" width="16" height="5" rx="1.2" />
    <rect x="4" y="13" width="16" height="5" rx="1.2" />
    <path d="M7.2 7.5h1.2M7.2 15.5h1.2" />
  </svg>
)

export const SemifinalIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4 8.5h6v3H4zM4 14.5h6v3H4zM14 11.5h6v3h-6z" />
    <path d="M10 10v3.5m0 0 4-1m-4 1 4 1" strokeDasharray="1.6 1.6" />
  </svg>
)

export const FinalIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M12 3.2l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 15.8l-5.1 2.8 1.1-5.6L3.8 9.1l5.7-.7L12 3.2Z" />
  </svg>
)

export const RankingIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="4" y="13" width="4.4" height="7" rx="1" />
    <rect x="9.8" y="8" width="4.4" height="12" rx="1" />
    <rect x="15.6" y="10.5" width="4.4" height="9.5" rx="1" />
    <path d="m8.6 7.4 2.2-3 2.3 2 2.3-3.4" />
  </svg>
)

export const StandingsIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M4 6.5h16M4 12h11M4 17.5h7" />
    <circle cx="18.6" cy="12" r="1.4" />
    <circle cx="14.6" cy="17.5" r="1.4" />
  </svg>
)

/* ---------- Estrutura / contexto ---------- */

export const CalendarIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
    <path d="M4 10h16M8.5 3.5v3.4m7-3.4v3.4" />
    <rect
      x="7.2"
      y="13"
      width="3"
      height="3"
      rx="0.6"
      fill="currentColor"
      stroke="none"
    />
  </svg>
)

export const LocationIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M12 21s6.5-5.6 6.5-10.3A6.5 6.5 0 0 0 5.5 10.7C5.5 15.4 12 21 12 21Z" />
    <circle cx="12" cy="10.4" r="2.3" />
  </svg>
)

export const TeamIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <circle cx="12" cy="7.4" r="2.7" />
    <path d="M7 19.5v-1.8c0-2 2.2-3.6 5-3.6s5 1.6 5 3.6v1.8" />
    <circle cx="4.8" cy="9.2" r="2" />
    <path d="M2.6 17.5v-1c0-1.5 1-2.7 2.6-3M19.2 9.2a2 2 0 1 0 0-4M21.4 17.5v-1c0-1.5-1-2.7-2.6-3" />
  </svg>
)

export const ClubIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <path d="M5 20V9l7-4.5L19 9v11" />
    <path d="M5 20h14M9.5 20v-5h5v5" />
    <path d="M9.5 9.8h5M9.5 12.4h5" />
  </svg>
)

export const OrganizerIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="5" y="9.5" width="14" height="10" rx="2" />
    <path d="M9 9.5V7.2a3 3 0 0 1 6 0v2.3" />
    <path d="M12 13.6v2" />
  </svg>
)

export const LiveIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="3" y="7" width="12.5" height="10" rx="2" />
    <path d="m15.5 11 5-2.6v7.2l-5-2.6" />
  </svg>
)

export const ProfessionalIcon: Glyph = (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={S(p)}
    aria-hidden="true"
    {...p}
  >
    <rect x="4" y="8.5" width="16" height="11" rx="2" />
    <path d="M9 8.5V6.8A3 3 0 0 1 15 6.8v1.7" />
    <path d="M4 13h16" />
  </svg>
)

/* ---------- Registros por texto (nomes reais vindos da taxonomia) ---------- */

export function normalizeCategoryKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const CATEGORY_REGISTRY: Record<string, Glyph> = {
  world: WorldIcon,
  amateur: AmateurIcon,
  masculino: MaleIcon,
  feminino: FemaleIcon,
  misto: MixedGenderIcon,
  aberto: OpenGenderIcon,
  "nao informado": OpenGenderIcon,
  base: BaseCategoryIcon,
  adulto: MaleIcon,
  veterano: VeteranIcon,
  master: VeteranIcon,
  "super master": VeteranIcon,
  profissional: ProfessionalIcon,
  semiprofissional: ProfessionalIcon,
  amador: AmateurIcon,
  comunitario: AmateurIcon,
  escolar: BaseCategoryIcon,
  universitario: BaseCategoryIcon,
  recreativo: AmateurIcon,
  copa: CupIcon,
  campeonato: ChampionshipIcon,
  torneio: TournamentIcon,
  liga: LeagueIcon,
  final: FinalIcon,
  semifinal: SemifinalIcon,
  classificacao: StandingsIcon,
  ranking: RankingIcon,
  medalha: MedalIcon,
  trofeu: TrophyIcon,
  calendario: CalendarIcon,
  localizacao: LocationIcon,
  equipe: TeamIcon,
  clube: ClubIcon,
  organizador: OrganizerIcon,
  "transmissao ao vivo": LiveIcon,
  "ao vivo": LiveIcon,
  "serie a": SeriesIcon,
  "serie b": SeriesIcon,
  "serie c": SeriesIcon,
  "serie d": SeriesIcon,
}

export function categoryGlyphFor(text?: string | null): Glyph {
  if (!text) return StandingsIcon
  const key = normalizeCategoryKey(text)
  if (CATEGORY_REGISTRY[key]) return CATEGORY_REGISTRY[key]
  const first = key.split(" ")[0]
  return CATEGORY_REGISTRY[first] ?? StandingsIcon
}

/** Componente público: resolve ícone de categoria/competição por texto. */
export function CategoryIcon({
  text,
  ...rest
}: { text?: string | null } & IconProps) {
  const Glyph = categoryGlyphFor(text)
  return <Glyph {...rest} />
}

/** Texto não classificado NUNCA ganha ícone (regra honestidade Arena Go). */
export const UNCLASSIFIED_KEYS = new Set([
  "a classificar",
  "nao informado",
  "nao informada",
])

export function isUnclassifiedLabel(text?: string | null): boolean {
  if (!text) return true
  return UNCLASSIFIED_KEYS.has(normalizeCategoryKey(text))
}
