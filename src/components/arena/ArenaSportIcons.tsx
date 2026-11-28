// Arena Go 3.6 — Família de ícones SVG exclusivos de MODALIDADES (30 esportes).
// Traço consistente (stroke 1.8, viewBox 24), herda cor via currentColor.
// Arquitetura extensível: novo esporte = nova entrada no REGISTRY (ou cai no
// fallback elegante por slug — nunca emoji, nunca biblioteca genérica).
import type { SVGProps } from "react"

export type IconProps = SVGProps<SVGSVGElement>

export function sportGlyphBase(props: IconProps): IconProps {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  }
}

export type Glyph = (props: IconProps) => React.ReactElement

/**
 * Classe utilitária usada pela família de categorias (ArenaCategoryIcons):
 * repassa o className consumido — o traço (stroke/cor) já é herdado via
 * currentColor no svg base.
 */
export function iconStrokeClass(props: IconProps): string {
  // CORREÇÃO 3.6.5: os svgs desta família declaravam fill="none" sem stroke —
  // o default de stroke é "none" e os paths ficavam INVISÍVEIS (as "caixas
  // vazias" das capturas A54). CSS stroke herda para os filhos do <svg>.
  const base = "stroke-current [stroke-width:1.7]"
  return typeof props.className === "string" && props.className
    ? `${base} ${props.className}`
    : base
}

/** Normaliza nome/slug de modalidade: "Vôlei de praia" -> "volei-de-praia" */
export function normalizeSportSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

// ---------------------------------------------------------------- Ícones 30
export const FutebolIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.4l3.7 2.7-1.4 4.4H9.7L8.3 10.1 12 7.4Z" />
    <path d="M12 3v4.4M20.4 9.5l-4.7.6M17.5 18.9l-3.2-4.4M6.5 18.9l3.2-4.4M3.6 9.5l4.7.6" />
  </svg>
)

export const FutsalIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 9.6l1.5 1.1-.6 1.8h-1.8l-.6-1.8 1.5-1.1Z" />
  </svg>
)

export const SocietyIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <rect x="3" y="5" width="18" height="14" rx="4" />
    <circle cx="12" cy="12" r="3.4" />
    <path d="M6.5 12h2M15.5 12h2" />
    <path d="M12 8.6v-1.6M12 17v-1.6" />
  </svg>
)

export const BasqueteIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3v18" />
    <path d="M5.6 5.6c2 1.9 3.1 4 3.1 6.4s-1.1 4.5-3.1 6.4M18.4 5.6c-2 1.9-3.1 4-3.1 6.4s1.1 4.5 3.1 6.4" />
  </svg>
)

export const VoleiIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3c-2.8 2.6-4.2 5.6-4.2 9s1.4 6.4 4.2 9" />
    <path d="M3.4 9.2c3.2 1 6 3 8 5.8 1.2 1.7 2 3.6 2.4 5.8" />
    <path d="M20.6 9.2c-3.2 1-6 3-8 5.8" />
  </svg>
)

export const VoleiPraiaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="9.5" r="5.5" />
    <path d="M6.5 9.5h11M12 4v11" />
    <path d="M7.6 6.4c2.6 1.5 6.2 1.5 8.8 0M7.6 12.6c2.6-1.5 6.2-1.5 8.8 0" />
    <path d="M2.5 18.5c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0 3.2-1.2 4.8 0 3.2 1.2 4.6 0" />
  </svg>
)

export const TenisIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M4.2 6.8c2.6 1.4 4.3 3.2 5.2 5.2M19.8 17.2c-2.6-1.4-4.3-3.2-5.2-5.2" />
    <path d="M4.2 17.2c2.6-1.4 4.3-3.2 5.2-5.2M19.8 6.8c-2.6 1.4-4.3 3.2-5.2 5.2" />
  </svg>
)

export const TenisMesaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M3 7h18l-7 8v4.5h-4V15L3 7Z" />
    <circle cx="19.6" cy="17.8" r="2.2" />
    <path d="M7.5 10.5h9" />
  </svg>
)

export const NatacaoIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="16.8" cy="7.2" r="1.9" />
    <path d="M3.5 14.5c2.8-2.4 5.6-2.4 8.5 0 2.8 2.3 5.6 2.3 8.5 0" />
    <path d="M3.5 18.5c2.8-2.4 5.6-2.4 8.5 0 2.8 2.3 5.6 2.3 8.5 0" />
    <path d="M6 11.5l5.5-4.2c1.2-.9 2.7-.7 3.6.4" />
  </svg>
)

export const AtletismoIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="14.5" cy="5.5" r="2" />
    <path d="M6 20.5l4-6 2.5-3.5L16 13l3.5-1.5" />
    <path d="M12.5 11L9 9.5 6.5 12" />
    <path d="M10 14.5l1 6" />
    <path d="M3 5.5l4.5 1.2M3 8.5l4.5-1" />
  </svg>
)

export const CorridaRuaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="14.8" cy="4.8" r="1.9" />
    <path d="M7 20.5l3.2-4.8-1.7-3.2 3-3.4 3.2 2.6 3 .8" />
    <path d="M11.5 9.1L8.6 10.8 6.4 9" />
    <path d="M11.5 15.7l1.4 4.8" />
    <path d="M4 12.5h2M18.5 3.5h2" />
  </svg>
)

export const CiclismoIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="6" cy="16.5" r="3.7" />
    <circle cx="18" cy="16.5" r="3.7" />
    <path d="M6 16.5l4-6.5h6l2 6.5" />
    <path d="M10 10l-1.6-3h2.8" />
    <path d="M13 7h3l2 3.4" />
  </svg>
)

export const ArtesMarciaisIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="5" r="2" />
    <path d="M12 7.5v6" />
    <path d="M12 9.5L6.5 12.5 4 16M12 9.5l5.5 3 2.5 3.5" />
    <path d="M12 13.5L8 20M12 13.5l4 6.5" />
  </svg>
)

export const JudoIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="9.5" cy="4.8" r="1.9" />
    <path d="M7 20l2.5-8-2-4.5 4-.9 3.5 3.4 3.5 1" />
    <path d="M9.5 12L7 20M12 8.6l1.5 5.4 3 6" />
  </svg>
)

export const JiuJitsuIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M5 9c0-2.8 3.1-5 7-5s7 2.2 7 5-3.1 5-7 5-7-2.2-7-5Z" />
    <path d="M9 13.5c-1.4 1-2.2 2.3-2.2 3.7 0 1.6 2.3 2.8 5.2 2.8s5.2-1.2 5.2-2.8c0-1.4-.8-2.7-2.2-3.7" />
    <path d="M12 14v5.9" />
  </svg>
)

export const KarateIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="4.8" r="1.9" />
    <path d="M12 7.5v5.5" />
    <path d="M12 9.5l-5 2.5M12 9.5l5 2.5" />
    <path d="M7 12l-2.5 4.5M17 12l2.5 4.5" />
    <path d="M12 13l-3 7.5M12 13l3 7.5" />
  </svg>
)

export const TaekwondoIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="4.8" r="1.9" />
    <path d="M12 7.5v4" />
    <path d="M9.5 11.5h5l-1 5.5 2 4" />
    <path d="M9.5 11.5l-2.5 4-3 1.5M14.5 11.5l4.5 2" />
  </svg>
)

export const BoxeIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M7 9V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V9" />
    <path d="M6.2 9h11.6c.7 0 1.2.5 1.2 1.2v2.3c0 2.4-1.8 4.5-4.2 4.5H9.2C6.8 17 5 14.9 5 12.5v-2.3C5 9.5 5.5 9 6.2 9Z" />
    <path d="M9 17v2.5h6V17" />
    <path d="M8.5 12.5h7" />
  </svg>
)

export const MmaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M8.5 4.5h7A4.5 4.5 0 0 1 20 9v4a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7V9a4.5 4.5 0 0 1 4.5-4.5Z" />
    <path d="M12 4.5V20" />
    <path d="M8.5 4.8V12M15.5 4.8V12" />
  </svg>
)

export const GinasticaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="4.8" r="1.9" />
    <path d="M12 7.5c-2.5 0-4.5 1.6-5.5 4.5M12 7.5c2.5 0 4.5 1.6 5.5 4.5" />
    <path d="M6.5 12c3.5 1.8 7.5 1.8 11 0" />
    <path d="M12 7.5v6.5l-3.5 6M12 14l3.5 6" />
  </svg>
)

export const HandebolIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v18M3.8 9.5c2.7 1.2 5.4 1.2 8.2 0M12 9.5c2.8 1.2 5.5 1.2 8.2 0" />
    <path
      d="M3.8 14.5c2.7 1.2 5.4 1.2 8.2 0M12 14.5c2.8 1.2 5.5 1.2 8.2 0"
      opacity="0.55"
    />
  </svg>
)

export const RugbyIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <ellipse cx="12" cy="12" rx="9.2" ry="5.8" transform="rotate(-45 12 12)" />
    <path d="M9.2 9.2l5.6 5.6M11 7.4l5.6 5.6" opacity="0.8" />
  </svg>
)

export const BeisebolIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.5 5.5c1.8 1.8 2.8 4 2.8 6.5s-1 4.7-2.8 6.5M18.5 5.5c-1.8 1.8-2.8 4-2.8 6.5s1 4.7 2.8 6.5" />
    <path d="M9 8.2l1.4.9M8.2 10.5l1.5.7M9 15.8l1.4-.9M8.2 13.5l1.5-.7M15 8.2l-1.4.9M15.8 10.5l-1.5.7M15 15.8l-1.4-.9M15.8 13.5l-1.5-.7" />
  </svg>
)

export const SkateIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M3.5 12.5h17c0 2-1.6 3.5-3.6 3.5H7.1c-2 0-3.6-1.5-3.6-3.5Z" />
    <circle cx="7.5" cy="18.5" r="1.7" />
    <circle cx="16.5" cy="18.5" r="1.7" />
    <path d="M9.5 9.5c1.6.8 3.4.8 5 0M12 4.5v5" opacity="0.8" />
  </svg>
)

export const SurfeIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M6 20.5C4.5 13 8 5.5 19.5 4c1 8-3.5 14.5-13.5 16.5Z" />
    <path d="M6 20.5C9.5 14 13 9.5 17.5 6" />
    <path d="M3 20.5c1.2-1 2.4-1 3.6 0" />
  </svg>
)

export const TriatloIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="5.5" cy="17.5" r="2.6" />
    <circle cx="18.5" cy="17.5" r="2.6" />
    <path d="M5.5 17.5l2.6-4.5h4l2 4.5" />
    <circle cx="12.2" cy="5.6" r="1.6" />
    <path d="M12.2 7.2l-1.8 3.2h3.4l1.4 4" />
    <path d="M3.5 9h3l2-2.5" />
  </svg>
)

export const ParalimpicosIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 3.8v16.4" />
    <path
      d="M12 12a4.2 4.2 0 1 0 4.2 4.2A4.2 4.2 0 0 0 12 12Zm0-4.2A4.2 4.2 0 1 1 16.2 3.6"
      opacity="0.85"
    />
    <path d="M12 7.8a4.2 4.2 0 1 0-4.2 4.2" opacity="0.85" />
  </svg>
)

export const EsportsIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M7.5 6h9A4.5 4.5 0 0 1 21 10.5v3A4.5 4.5 0 0 1 16.5 18h-9A4.5 4.5 0 0 1 3 13.5v-3A4.5 4.5 0 0 1 7.5 6Z" />
    <path d="M7 10.5h3M8.5 9v3" />
    <circle cx="15.6" cy="10.2" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="17.4" cy="12.6" r="0.9" fill="currentColor" stroke="none" />
    <path d="M9.5 18l-1 2M14.5 18l1 2" />
  </svg>
)

export const GolfeIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M9 3.5l7 3-7 3v-6Z" />
    <path d="M9 9.5V19" />
    <path d="M12 21c-1.8 0-4-.4-6-1.5.6-1.8 3-2.5 6-2.5s5.4.7 6 2.5c-2 1.1-4.2 1.5-6 1.5Z" />
    <path d="M16 6.5v6" opacity="0.7" />
  </svg>
)

export const AventuraIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <path d="M8.5 3.5L3 21l17.5-5.5L8.5 3.5Z" />
    <path d="M3 21l9.5-9.5" />
  </svg>
)

export const MedalhaIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="14.5" r="5" />
    <path d="M12 12.2l.9 1.9 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3.9-1.9Z" />
    <path d="M9.5 10.2L6.5 3.5h4L12 7l1.5-3.5h4l-3 6.7" />
  </svg>
)

// ------------------------------------------------------------- Registro
const REGISTRY: Record<string, Glyph> = {
  futebol: FutebolIcon,
  futsal: FutsalIcon,
  society: SocietyIcon,
  "futebol-society": SocietyIcon,
  basquete: BasqueteIcon,
  volei: VoleiIcon,
  "volei-de-praia": VoleiPraiaIcon,
  "vôlei-de-praia": VoleiPraiaIcon,
  "beach-volley": VoleiPraiaIcon,
  tenis: TenisIcon,
  "tenis-de-mesa": TenisMesaIcon,
  "tênis-de-mesa": TenisMesaIcon,
  "table-tennis": TenisMesaIcon,
  natacao: NatacaoIcon,
  atletismo: AtletismoIcon,
  "corrida-de-rua": CorridaRuaIcon,
  corrida: CorridaRuaIcon,
  ciclismo: CiclismoIcon,
  "artes-marciais": ArtesMarciaisIcon,
  judo: JudoIcon,
  "jiu-jitsu": JiuJitsuIcon,
  "jiu-jítsu": JiuJitsuIcon,
  karate: KarateIcon,
  taekwondo: TaekwondoIcon,
  boxe: BoxeIcon,
  mma: MmaIcon,
  ginastica: GinasticaIcon,
  handebol: HandebolIcon,
  rugby: RugbyIcon,
  beisebol: BeisebolIcon,
  baseball: BeisebolIcon,
  skate: SkateIcon,
  surfe: SurfeIcon,
  surf: SurfeIcon,
  triatlo: TriatloIcon,
  paralimpicos: ParalimpicosIcon,
  paralímpicos: ParalimpicosIcon,
  paralympics: ParalimpicosIcon,
  "e-sports": EsportsIcon,
  esports: EsportsIcon,
  "esports-1": EsportsIcon,
  golfe: GolfeIcon,
  "esportes-de-aventura": AventuraIcon,
  aventura: AventuraIcon,
}

/** Fallback elegante — bola com faixa roxa, coerente com a identidade */
export const SportFallbackIcon: Glyph = (p) => (
  <svg {...sportGlyphBase(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5v17M4.5 8.5l15 7M19.5 8.5l-15 7" opacity="0.5" />
    <path d="M3.5 12h17" opacity="0.5" />
  </svg>
)

function resolveGlyph(sport: string | null | undefined): Glyph {
  if (!sport) return SportFallbackIcon
  const slug = normalizeSportSlug(sport)
  return (
    REGISTRY[slug] ??
    REGISTRY[slug.replace(/^(arena|sport)-/, "")] ??
    SportFallbackIcon
  )
}

/**
 * Ícone de modalidade por nome/slug — com fallback elegante por slug.
 * Estados visuais (normal/selecionado/hover/desabilitado) ficam nos componentes
 * consumidores, via classes utilitárias (herda currentColor).
 */
export function ArenaSportIcon({
  sport,
  className,
  disabled,
}: {
  sport: string | null | undefined
  className?: string
  disabled?: boolean
}) {
  const Glyph = resolveGlyph(sport)
  return (
    <Glyph
      className={cnIcon(
        className,
        disabled && "opacity-40 pointer-events-none",
      )}
    />
  )
}

function cnIcon(...parts: Array<string | false | undefined>): string {
  return parts.filter(Boolean).join(" ")
}

/** Lista dos 30 esportes da família — para busca interna de modalidades */
export const ARENA_SPORT_GLYPH_KEYS: string[] = Object.keys(REGISTRY).sort()
