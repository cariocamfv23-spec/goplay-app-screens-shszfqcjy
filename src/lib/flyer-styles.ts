// FLYER CREATOR 2.0 — biblioteca de estilos visuais.
//
// Cada estilo combina LAYOUT + PALETA + TIPOGRAFIA + TRATAMENTOS. O objetivo é
// que o resultado de cada geração pareça uma peça gráfica distinta, e não uma
// variação de cor do mesmo template. Estilos são independentes de template:
// qualquer um dos 3 templates (Dia de Jogo, Evento, Fight Night) pode ser
// desenhado com qualquer estilo.
//
// Paletas: nomeadas, curadas, nada de cores aleatórias. Textos legíveis sobre
// foto escura: quase todas têm texto claro; as de texto escuro (papel, areia)
// usam fundo claro alto.

import type { FlyerStyleDef } from "./flyer-types"

export const FLYER_STYLES: FlyerStyleDef[] = [
  // --- Confronto / energia alta -------------------------------------------
  {
    id: "spotlight-bolt",
    name: "Spotlight Bolt",
    layout: "cover-center",
    palette: {
      bg: "#0b0b10",
      text: "#ffffff",
      accent: "#facc15",
      accentSoft: "#f97316",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "condensed",
      titleTracking: -1,
      titleItalic: false,
    },
    treatments: ["energy-lines", "grain"],
    photoOpacity: 0.72,
  },
  {
    id: "midnight-duel",
    name: "Midnight Duel",
    layout: "diagonal-split",
    palette: {
      bg: "#101018",
      text: "#f8fafc",
      accent: "#a855f7",
      accentSoft: "#6d28d9",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "sans",
      titleTracking: 0,
      titleItalic: true,
    },
    treatments: ["duotone", "glow"],
    photoOpacity: 0.6,
  },
  {
    id: "crimson-press",
    name: "Crimson Press",
    layout: "poster-type",
    palette: {
      bg: "#1a0505",
      text: "#ffffff",
      accent: "#ef4444",
      accentSoft: "#b91c1c",
    },
    typography: {
      titleFont: "condensed",
      bodyFont: "mono",
      titleTracking: 2,
      titleItalic: false,
    },
    treatments: ["stripes", "halftone"],
    photoOpacity: 0.5,
  },
  {
    id: "stadium-flash",
    name: "Stadium Flash",
    layout: "cover-center",
    palette: {
      bg: "#040b12",
      text: "#ffffff",
      accent: "#38bdf8",
      accentSoft: "#0284c7",
    },
    typography: {
      titleFont: "sans",
      bodyFont: "sans",
      titleTracking: 4,
      titleItalic: false,
    },
    treatments: ["glow", "grain"],
    photoOpacity: 0.8,
  },
  // --- Premium / elegante --------------------------------------------------
  {
    id: "noir-gold",
    name: "Noir & Gold",
    layout: "framed",
    palette: {
      bg: "#0c0a08",
      text: "#f5f0e6",
      accent: "#d4af37",
      accentSoft: "#8a6d1f",
    },
    typography: {
      titleFont: "serif",
      bodyFont: "sans",
      titleTracking: 6,
      titleItalic: false,
    },
    treatments: ["grain", "glow"],
    photoOpacity: 0.45,
  },
  {
    id: "paper-press",
    name: "Paper Press",
    layout: "minimal-card",
    palette: {
      bg: "#f4efe6",
      text: "#181818",
      accent: "#c2410c",
      accentSoft: "#9a3412",
    },
    typography: {
      titleFont: "serif",
      bodyFont: "mono",
      titleTracking: 1,
      titleItalic: false,
    },
    treatments: ["grain", "halftone"],
    photoOpacity: 0.3,
  },
  {
    id: "ivory-minimal",
    name: "Ivory Minimal",
    layout: "minimal-card",
    palette: {
      bg: "#f8f7f4",
      text: "#111111",
      accent: "#0f766e",
      accentSoft: "#0d9488",
    },
    typography: {
      titleFont: "sans",
      bodyFont: "sans",
      titleTracking: 8,
      titleItalic: false,
    },
    treatments: ["grain"],
    photoOpacity: 0.22,
  },
  {
    id: "sage-sunday",
    name: "Sage Sunday",
    layout: "top-block",
    palette: {
      bg: "#12241c",
      text: "#eef7f0",
      accent: "#6ee7b7",
      accentSoft: "#2f855a",
    },
    typography: {
      titleFont: "serif",
      bodyFont: "condensed",
      titleTracking: 2,
      titleItalic: false,
    },
    treatments: ["grain"],
    photoOpacity: 0.4,
  },
  // --- Brutal / poster ------------------------------------------------------
  {
    id: "slab-shock",
    name: "Slab Shock",
    layout: "poster-type",
    palette: {
      bg: "#0f0714",
      text: "#fdf4ff",
      accent: "#e879f9",
      accentSoft: "#a21caf",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "mono",
      titleTracking: 0,
      titleItalic: true,
    },
    treatments: ["energy-lines", "glow"],
    photoOpacity: 0.45,
  },
  {
    id: "cobalt-split",
    name: "Cobalt Split",
    layout: "side-band",
    palette: {
      bg: "#060a1c",
      text: "#f1f5f9",
      accent: "#3b82f6",
      accentSoft: "#1d4ed8",
    },
    typography: {
      titleFont: "condensed",
      bodyFont: "sans",
      titleTracking: 1,
      titleItalic: false,
    },
    treatments: ["duotone", "stripes"],
    photoOpacity: 0.55,
  },
  {
    id: "arena-sunset",
    name: "Arena Sunset",
    layout: "diagonal-split",
    palette: {
      bg: "#180a14",
      text: "#fff7ed",
      accent: "#fb923c",
      accentSoft: "#c2410c",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "condensed",
      titleTracking: -1,
      titleItalic: false,
    },
    treatments: ["duotone", "grain"],
    photoOpacity: 0.62,
  },
  {
    id: "mono-tape",
    name: "Mono Tape",
    layout: "framed",
    palette: {
      bg: "#111213",
      text: "#fafafa",
      accent: "#e5e5e5",
      accentSoft: "#737373",
    },
    typography: {
      titleFont: "condensed",
      bodyFont: "mono",
      titleTracking: 5,
      titleItalic: false,
    },
    treatments: ["grayscale", "grain", "stripes"],
    photoOpacity: 0.4,
  },
  // --- Neon / noturno -------------------------------------------------------
  {
    id: "neon-court",
    name: "Neon Court",
    layout: "neon-night",
    palette: {
      bg: "#050510",
      text: "#f0fdfa",
      accent: "#22d3ee",
      accentSoft: "#a21caf",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "mono",
      titleTracking: 0,
      titleItalic: true,
    },
    treatments: ["glow", "energy-lines"],
    photoOpacity: 0.5,
  },
  {
    id: "lime-riot",
    name: "Lime Riot",
    layout: "top-block",
    palette: {
      bg: "#0a1206",
      text: "#f7fee7",
      accent: "#a3e635",
      accentSoft: "#4d7c0f",
    },
    typography: {
      titleFont: "impact",
      bodyFont: "condensed",
      titleTracking: -1,
      titleItalic: true,
    },
    treatments: ["energy-lines", "halftone"],
    photoOpacity: 0.5,
  },
  {
    id: "velvet-ring",
    name: "Velvet Ring",
    layout: "neon-night",
    palette: {
      bg: "#12020c",
      text: "#fdf2f8",
      accent: "#f43f5e",
      accentSoft: "#7f1d1d",
    },
    typography: {
      titleFont: "serif",
      bodyFont: "sans",
      titleTracking: 4,
      titleItalic: false,
    },
    treatments: ["glow", "grain"],
    photoOpacity: 0.48,
  },
]

export const FLYER_STYLE_IDS = FLYER_STYLES.map((s) => s.id)

export function styleById(id: string): FlyerStyleDef | undefined {
  return FLYER_STYLES.find((s) => s.id === id)
}

export function styleNameById(id: string): string {
  return styleById(id)?.name ?? "Estilo"
}
