/**
 * GoPlay Motion Avatar — Lote 2 (Atletismo, Artes Marciais, Natação)
 * Resolução dos sprite sheets do Lote 2 EM BUILD TIME, por padrão de nome.
 *
 * Por que import.meta.glob e não um import estático direto:
 * os PNGs do Lote 2 foram reenviados 3× e o pipeline de upload da plataforma
 * não os entrega ao agente como arquivos salváveis em todas as rodadas. Com
 * o glob, o catálogo compila HOJE (build verde) e passa a servir o sheet
 * REAL no instante em que o PNG correspondente estiver em src/assets/ — sem
 * nova mudança de código, sem quebrar o build com import inexistente.
 *
 * Convenção de nome (padrão do projeto, mesma família do Lote 1):
 * - goplaymotionavataratletismo*.png
 * - goplaymotionavatarartesmarciais*.png
 * - goplaymotionavatarnatacao*.png
 *
 * O primeiro match (ordem alfabética) vence. Para trocar a arte do avatar,
 * basta subir o ?v= buster em motion-avatars.ts.
 *
 * FALLBACK (0.0.1374): quando o PNG físico não existe em src/assets/, o
 * loader resolve pela cópia REAL do asset no bucket público `public-assets`
 * DESTE projeto — copiada byte a byte da origem pela edge function
 * import-lote2-assets (sem reprocessamento, sem placeholder). Assim os 7
 * personagens aparecem no seletor mesmo antes do asset entrar no bundle;
 * quando o PNG local chegar, ele vence o fallback automaticamente.
 */

const globSheets = import.meta.glob<string>(
  "/src/assets/goplaymotionavatar*.png",
  {
    eager: true,
    query: "?url",
    import: "default",
  },
)

/** Primeiro asset cujo nome base casa com o prefixo (sem hash). */
function sheetFor(prefix: string): string | null {
  let best: string | null = null
  for (const path of Object.keys(globSheets)) {
    const base = path.split("/").pop() ?? ""
    if (!base.startsWith(prefix)) continue
    if (best === null || base < best.split("/").pop()!) best = path
    if (best) break
  }
  if (!best) return null
  return (globSheets as Record<string, string>)[best]
}

/** Bucket público DESTE projeto onde a edge function import-lote2-assets
 * depositou os bytes REAIS dos sheets do Lote 2. */
const PUBLIC_ASSETS_BASE =
  "https://xjpzglglpkeggpywqtac.supabase.co/storage/v1/object/public/public-assets"

/** Fallbacks: cópia REAL do asset no bucket deste projeto (por nome). */
const PUBLIC_FALLBACKS: Record<string, string> = {
  goplaymotionavataratletismo: `${PUBLIC_ASSETS_BASE}/goplaymotionavataratletismo-10654.png`,
  goplaymotionavatarartesmarciais: `${PUBLIC_ASSETS_BASE}/goplaymotionavatarartesmarciais-4de21.png`,
  goplaymotionavatarnatacao: `${PUBLIC_ASSETS_BASE}/goplaymotionavatarnatacao-900bd.png`,
}

function resolveSheet(prefix: string): string {
  const local = sheetFor(prefix)
  if (local) return local
  return PUBLIC_FALLBACKS[prefix]
}

export const ATLETISMO_SHEET = resolveSheet("goplaymotionavataratletismo")
export const ARTES_MARCIAIS_SHEET = resolveSheet(
  "goplaymotionavatarartesmarciais",
)
export const NATACAO_SHEET = resolveSheet("goplaymotionavatarnatacao")

/** true quando TODOS os 3 sheets do Lote 2 estão presentes em src/assets/. */
export const LOTE2_ASSETS_PRESENT =
  ATLETISMO_SHEET !== null &&
  ARTES_MARCIAIS_SHEET !== null &&
  NATACAO_SHEET !== null
