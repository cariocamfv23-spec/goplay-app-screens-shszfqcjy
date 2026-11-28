// Família de ícones vetoriais SVG próprios da Arena Go — PROIBIDO emoji como ícone.
// Ícones com stroke currentColor para herdar a cor do tema (Roxo Serenity / Dourado Soft).
import type { SVGProps } from "react"

type IconProps = SVGProps<SVGSVGElement>

function base(props: IconProps, size = 20): IconProps {
  return {
    width: size,
    height: size,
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

/** Globo terrestre — área World (esporte profissional mundial) */
export function WorldIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.9 5.7 3.9 9s-1.4 6.4-3.9 9c-2.5-2.6-3.9-5.7-3.9-9S9.5 5.6 12 3Z" />
    </svg>
  )
}

/** Escudo de clube de bairro — área Amateur (várzea / comunitário) */
export function AmateurIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l7 2.5v5c0 4.5-3 8.6-7 10.5-4-1.9-7-6-7-10.5v-5L12 3Z" />
      <path d="M9 11.5l2 2 4-4" />
    </svg>
  )
}

/** Jornal — notícias */
export function NewsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5h13a1 1 0 0 1 1 1v11a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5Z" />
      <path d="M18 19a2 2 0 0 0 2-2V9h-3" />
      <path d="M7 9h7M7 12.5h7M7 16h4" />
    </svg>
  )
}

/** Bola de futebol — modalidade genérica */
export function BallIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.2l3.9 2.8-1.5 4.6h-4.8L8.1 10 12 7.2Z" />
      <path d="M12 3v4.2M20.6 9.4l-4.7.6M17.8 19l-3.4-4.4M6.2 19l3.4-4.4M3.4 9.4l4.7.6" />
    </svg>
  )
}

/** Troféu — competições/divisões */
export function TrophyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
      <path d="M7 5H4.5v1.5A3.5 3.5 0 0 0 8 10M17 5h2.5v1.5A3.5 3.5 0 0 1 16 10" />
      <path d="M12 13v4M9 20h6M10.5 17h3" />
    </svg>
  )
}

/** Símbolo de gênero masculino */
export function MaleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10" cy="14" r="5" />
      <path d="M14.5 9.5L20 4M15 4h5v5" />
    </svg>
  )
}

/** Símbolo de gênero feminino */
export function FemaleIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="9" r="5" />
      <path d="M12 14v7M9 18h6" />
    </svg>
  )
}

/** Gênero misto — dois símbolos entrelaçados */
export function MixedIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="15" r="4.5" />
      <path d="M12.2 11.8L17 7M13.5 7H17v3.5" />
      <path d="M15.5 7a4.5 4.5 0 1 0-8 4" />
    </svg>
  )
}

/** Veterano — escudo com faixa */
export function VeteranIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 4h12v6a6 6 0 0 1-12 0V4Z" />
      <path d="M9 8h6" />
      <path d="M10 19.5h4M12 16v3.5" />
    </svg>
  )
}

/** Base / categorias de base — broto */
export function YouthBaseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21v-6" />
      <path d="M12 15c0-4 2-7 6-8-1 4-2.5 6.5-6 8Z" />
      <path d="M12 13c0-3.2-1.6-5.4-5-6.2.9 3.2 2 5.1 5 6.2Z" />
    </svg>
  )
}

/** Calendário — agenda / datas */
export function CalendarIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
      <path d="M8 14h3M8 17.5h6" />
    </svg>
  )
}

/** Pino de localização — país/estado/cidade */
export function LocationIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s-6.5-5.4-6.5-10.3A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.7C18.5 15.6 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </svg>
  )
}

/** Transmissão (antena) — Onde Assistir */
export function BroadcastIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="2" />
      <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M5.8 5.8a9 9 0 0 0 0 12.4M18.2 5.8a9 9 0 0 1 0 12.4" />
    </svg>
  )
}

/** Nível — escada de divisão (Profissional/Amador) */
export function LevelIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20h4v-4h4v-4h4V8h4" />
      <path d="M4 20V8" opacity="0" />
    </svg>
  )
}

/** Filtro — combinadores de filtros */
export function FilterIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  )
}

/** Faixa etária — duas figuras de alturas diferentes */
export function AgeGroupIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="6" r="2" />
      <path d="M8 8.5v6M5.5 11h5M6 20l2-5.5L10 20" />
      <circle cx="16.5" cy="5" r="2" />
      <path d="M16.5 7.5v8M14 10.5h5M14.5 20l2-4.5 2 4.5" />
    </svg>
  )
}

/** Limpar filtros — escova com X */
export function ClearFiltersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M7 12h10M10 18h4" />
      <path d="M17 3.5l3 3M20 3.5l-3 3" />
    </svg>
  )
}

/** Divisão / série — medalha de série */
export function DivisionIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="9" r="5" />
      <path d="M12 6.8l.9 1.9 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3.9-1.9Z" />
      <path d="M9 13.2L7 21l5-2.5L17 21l-2-7.8" />
    </svg>
  )
}
