// Arena Go 3.7.1 — sanitização de resumo na UI (defesa em profundidade).
// O ingest sanitiza na origem, mas registros antigos ou feeds que escapam HTML
// duas vezes (&lt;div&gt; dentro de CDATA) podem trazer tags literais. A UI nunca
// renderiza: extrai texto legível, decodifica entidades e omite a linha quando
// sobra vazio — o card exibe título/data/fonte normalmente.
import type { NewsArticle } from "@/types/arena"

export interface SanitizedSummary {
  /** Texto limpo (sem tags, sem entidades, sem aspas de "null"). */
  text: string
  /** false quando nada legível sobrou — a linha de resumo NÃO renderiza. */
  hasText: boolean
}

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  ccedil: "ç",
  atilde: "ã",
  otilde: "õ",
  eacute: "é",
  aacute: "á",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  circ: "ê",
  acirc: "â",
  ocirc: "ô",
  agrave: "à",
  uuml: "ü",
}

function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ""
    })
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = parseInt(dec, 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ""
    })
    .replace(/&([A-Za-z][A-Za-z0-9]*);/g, (m, name: string) => {
      return NAMED_ENTITIES[name] ?? m
    })
}

/**
 * Remove TODAS as tags (inclusive as decodificadas depois: <div>, <iframe>,
 * <br />), preserva o texto legível entre elas e colapsa espaços.
 */
function removeTags(input: string): string {
  return decodeEntities(input)
    .replace(/<!\[CDATA\[|\]\]>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function sanitizeSummary(raw?: string | null): SanitizedSummary {
  if (!raw) return { text: "", hasText: false }
  // Strings literais "null"/"undefined" gravadas por ingestões antigas.
  if (/^(null|undefined)$/i.test(raw.trim())) {
    return { text: "", hasText: false }
  }
  let text = removeTags(raw)
  // Segunda passada: tags que só apareceram após a decodificação de entidades.
  if (/<[a-z!/]/i.test(text)) text = removeTags(text)
  if (!text || /^(null|undefined)$/i.test(text)) {
    return { text: "", hasText: false }
  }
  return { text, hasText: true }
}

/** Atalho tipado para cards e detalhe. */
export function cleanSummary(article: {
  summary?: string | null
}): SanitizedSummary {
  return sanitizeSummary(article.summary)
}

/** Texto limpo para busca/filtros (sem alterar o NewsArticle original). */
export function summaryTextOf(article: NewsArticle): string {
  return cleanSummary(article).text
}
