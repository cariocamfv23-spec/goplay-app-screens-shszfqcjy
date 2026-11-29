import { supabase } from "@/lib/supabase/client"
import type { NewsSource, IngestionRunReport } from "@/types/arena"

export interface RssRawItem {
  title: string
  link: string
  summary: string
  content?: string
  pubDate?: string
  author?: string
  imageUrl?: string
  guid?: string
}

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

export function classifySportAndCategory(
  title: string,
  summary: string,
  sourceCategories?: string[] | null,
): {
  sport: string
  category: string
  isRegional: boolean
  regionalScope?: string
} {
  const combined = normalizeText(`${title} ${summary}`)

  const isRegional =
    /\b(varzea|amador|comunitari[oa]|campeonato municipal|liga amadora|copa de bairro|torneio regional|escolar|universitari[oa]|intercolegial|atleta independente)\b/.test(
      combined,
    )

  let regionalScope: string | undefined
  if (isRegional) {
    if (combined.includes("varzea")) regionalScope = "Várzea"
    else if (combined.includes("municipal") || combined.includes("bairro"))
      regionalScope = "Municipal"
    else if (combined.includes("escolar") || combined.includes("universitari"))
      regionalScope = "Escolar/Universitário"
    else regionalScope = "Regional"
  }

  let sport = "Geral"
  let category = isRegional ? "Esporte Amador" : "Geral"

  if (
    /\b(futebol|brasileirao|libertadores|champions|gol|santos|palmeiras|flamengo|corinthians|sao paulo|gremio|inter|vasco|atletico|cruzeiro|selecao|fifa|cbf|varzea)\b/.test(
      combined,
    )
  ) {
    sport = "Futebol"
    category = isRegional ? "Esporte Amador" : "Futebol Nacional"
  } else if (
    /\b(basquete|nba|nbb|cbb|cesta|ala|pivo|lebron|curry|golden state|lakers)\b/.test(
      combined,
    )
  ) {
    sport = "Basquete"
    category = "Basquete"
  } else if (
    /\b(volei|superliga|cbv|saque|bloqueio|ponteiro|levantador|praia clube|minas tenis)\b/.test(
      combined,
    )
  ) {
    sport = "Vôlei"
    category = "Vôlei"
  } else if (
    /\b(tenis|atp|wta|roland garros|wimbledon|us open|australian open|grand slam|alcaraz|djokovic|bia haddad)\b/.test(
      combined,
    )
  ) {
    sport = "Tênis"
    category = "Tênis"
  } else if (
    /\b(natacao|piscina|nado|borboleta|crawl|cbda|medley)\b/.test(combined)
  ) {
    sport = "Natação"
    category = "Esportes Aquáticos"
  } else if (
    /\b(atletismo|maratona|corrida de rua|100m|salto|arremesso|cbat)\b/.test(
      combined,
    )
  ) {
    sport = "Atletismo"
    category = "Atletismo"
  } else if (/\b(judo|cbj|ippon|tatame|judoca)\b/.test(combined)) {
    sport = "Judô"
    category = "Lutas e Artes Marciais"
  } else if (
    /\b(mma|ufc|octogono|nocaute|finalizacao|bellator|poatan|charles do bronx)\b/.test(
      combined,
    )
  ) {
    sport = "MMA/Lutas"
    category = "Lutas e Artes Marciais"
  } else if (
    /\b(f1|formula 1|automobilismo|stock car|gp|grid|pole position|verstappen|hamilton|ferrari)\b/.test(
      combined,
    )
  ) {
    sport = "Automobilismo"
    category = "Velocidade"
  } else if (
    /\b(ciclismo|bicicleta|tour de france|giro|mountain bike|velodromo)\b/.test(
      combined,
    )
  ) {
    sport = "Ciclismo"
    category = "Ciclismo"
  } else if (
    /\b(skate|street league|park|rayssa leal|skatista|pista)\b/.test(combined)
  ) {
    sport = "Skate"
    category = "Esportes Urbanos"
  } else if (
    /\b(surfe|surf|wsl|onda|tubo|medina|italo ferreira|filipe toledo|prancha)\b/.test(
      combined,
    )
  ) {
    sport = "Surfe"
    category = "Esportes Radicais"
  } else if (
    /\b(paralimpic[oa]|paradesporto|cpb|bocha adaptada|atleta guia)\b/.test(
      combined,
    )
  ) {
    sport = "Paralímpico"
    category = "Paradesporto"
  } else if (
    sourceCategories &&
    sourceCategories.length > 0 &&
    sourceCategories[0] !== "Geral"
  ) {
    sport = sourceCategories[0]
  }

  return { sport, category, isRegional, regionalScope }
}

function cleanHtmlTags(html: string): string {
  if (!html) return ""
  return html
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

function extractTag(xml: string, tagName: string): string {
  const cdataRegex = new RegExp(
    `<${tagName}[^>]*><!\\[CDATA\\[(.*?)\\]\\]><\\/${tagName}>`,
    "is",
  )
  const cdataMatch = xml.match(cdataRegex)
  if (cdataMatch && cdataMatch[1]) return cdataMatch[1].trim()

  const standardRegex = new RegExp(
    `<${tagName}[^>]*>(.*?)<\\/${tagName}>`,
    "is",
  )
  const standardMatch = xml.match(standardRegex)
  if (standardMatch && standardMatch[1]) return standardMatch[1].trim()

  return ""
}

function extractLink(itemXml: string): string {
  const directLink = extractTag(itemXml, "link")
  if (directLink) return cleanHtmlTags(directLink)

  const hrefMatch = itemXml.match(/<link[^>]+href=["']([^"']+)["']/i)
  if (hrefMatch && hrefMatch[1]) return hrefMatch[1].trim()

  const guid = extractTag(itemXml, "guid")
  if (guid && (guid.startsWith("http://") || guid.startsWith("https://"))) {
    return cleanHtmlTags(guid)
  }

  return ""
}

function extractImage(itemXml: string): string | undefined {
  const mediaContent = itemXml.match(/<media:content[^>]+url=["']([^"']+)["']/i)
  if (mediaContent && mediaContent[1]) return mediaContent[1].trim()

  const enclosure = itemXml.match(
    /<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image\/[^"']+["']/i,
  )
  if (enclosure && enclosure[1]) return enclosure[1].trim()

  const imgMatch = itemXml.match(/<img[^>]+src=["']([^"']+)["']/i)
  if (imgMatch && imgMatch[1]) return imgMatch[1].trim()

  return undefined
}

export function parseXmlFeed(xml: string): RssRawItem[] {
  const items: RssRawItem[] = []

  let itemBlocks = xml.split(/<item[\s>]/i).slice(1)
  let isAtom = false

  if (itemBlocks.length === 0) {
    itemBlocks = xml.split(/<entry[\s>]/i).slice(1)
    isAtom = true
  }

  for (const rawBlock of itemBlocks) {
    const endTag = isAtom ? "</entry>" : "</item>"
    const blockEndIndex = rawBlock.indexOf(endTag)
    const block =
      blockEndIndex !== -1 ? rawBlock.substring(0, blockEndIndex) : rawBlock

    const rawTitle = extractTag(block, "title")
    const title = cleanHtmlTags(rawTitle)
    const link = extractLink(block)

    if (!title || !link) continue

    const rawSummary =
      extractTag(block, "description") ||
      extractTag(block, "summary") ||
      extractTag(block, "content:encoded") ||
      extractTag(block, "content")

    const summary = cleanHtmlTags(rawSummary).substring(0, 480)
    const pubDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated")
    const author = cleanHtmlTags(
      extractTag(block, "dc:creator") || extractTag(block, "author"),
    )
    const imageUrl = extractImage(block)
    const guid = extractTag(block, "guid") || extractTag(block, "id") || link

    items.push({
      title,
      link,
      summary: summary || title,
      pubDate,
      author,
      imageUrl,
      guid,
    })
  }

  return items
}

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url)
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
      "cmpid",
    ]
    trackingParams.forEach((p) => u.searchParams.delete(p))
    u.hash = ""
    return u.toString().replace(/\/$/, "")
  } catch {
    return url.trim().replace(/\/$/, "")
  }
}

async function simpleHash(str: string): Promise<string> {
  const enc = new TextEncoder().encode(str)
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", enc)
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .substring(0, 32)
  }
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0
  }
  return Math.abs(h).toString(16).padStart(8, "0")
}

export async function executeNewsIngestion(
  triggeredBy = "manual",
): Promise<IngestionRunReport> {
  const startedAt = new Date().toISOString()
  const errorsSummary: Array<{
    source: string
    error: string
    time: string
  }> = []

  let runId: string | null = null
  try {
    const { data } = await supabase.rpc("record_ingestion_run_start", {
      p_triggered_by: triggeredBy,
    })
    runId = (data as string)
  } catch (err) {
    console.warn("Não foi possível registrar início via RPC:", err)
  }

  const { data: sources, error: sourcesErr } = await supabase
    .from("news_sources")
    .select("*")
    .eq("is_active", true)

  if (sourcesErr || !sources || sources.length === 0) {
    const report: IngestionRunReport = {
      runId: runId || "run-empty",
      startedAt,
      completedAt: new Date().toISOString(),
      durationMs: 0,
      status: "completed",
      totalSources: 0,
      successfulSources: 0,
      failedSources: 0,
      itemsCollected: 0,
      itemsPublished: 0,
      itemsDrafted: 0,
      itemsDuplicated: 0,
      errorsSummary: sourcesErr
        ? [
            {
              source: "database",
              error: sourcesErr.message,
              time: new Date().toISOString(),
            },
          ]
        : [],
    }
    return report
  }

  let totalCollected = 0
  let totalPublished = 0
  let totalDrafted = 0
  let totalDuplicated = 0
  let successfulSources = 0
  let failedSources = 0

  for (const src of sources as NewsSource[]) {
    if (!src.feed_url) continue

    try {
      const resp = await fetch(src.feed_url, {
        headers: {
          "User-Agent": "Goplay-ArenaGo/1.0 (+https://goplay.app; aggregator)",
          Accept: "application/rss+xml, application/xml, text/xml, */*",
        },
      })

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ${resp.statusText}`)
      }

      const xmlText = await resp.text()
      const items = parseXmlFeed(xmlText)

      let sourceInserted = 0
      let sourceDuplicated = 0

      for (const item of items) {
        totalCollected++
        const canonicalUrl = normalizeUrl(item.link)
        const dedupeHash = await simpleHash(
          `${normalizeText(item.title)}|${normalizeText(src.name)}`,
        )
        const classification = classifySportAndCategory(
          item.title,
          item.summary,
          src.sport_categories,
        )
        const targetStatus = src.auto_publish ? "published" : "draft"

        let pubDate: string = new Date().toISOString()
        if (item.pubDate) {
          const parsed = new Date(item.pubDate)
          if (!isNaN(parsed.getTime())) pubDate = parsed.toISOString()
        }

        // Arena Go 3.6.1: janela de idade POR FONTE (max_age_days, default 7).
        // CBDE (desporto escolar) usa 90 dias e LINFA (futebol amador) 180 —
        // publicam com pouca frequência e a janela global de 7 dias descartava
        // tudo. Itens sem data confiável continuam sendo importados com a data
        // de coleta, como já era; dedupe e classificação intactos.
        const maxAgeDays =
          typeof src.max_age_days === "number" && src.max_age_days > 0
            ? src.max_age_days
            : 7
        const parsedItemDate = item.pubDate ? new Date(item.pubDate) : null
        const itemDateValid = parsedItemDate && !isNaN(parsedItemDate.getTime())
        const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000
        if (itemDateValid && parsedItemDate!.getTime() < cutoff) {
          continue
        }

        const { data: ingestResult, error: ingestErr } = await supabase.rpc(
          "ingest_news_item",
          {
            p_title: item.title,
            p_summary: item.summary,
            p_content: item.content || item.summary,
            p_source_name: src.name,
            p_source_url: item.link,
            p_canonical_url: canonicalUrl,
            p_dedupe_hash: dedupeHash,
            p_raw_guid: item.guid || item.link,
            p_source_id: src.id,
            p_sport: classification.sport,
            p_category: classification.category,
            p_author: item.author || src.name,
            p_image_url: item.imageUrl || null,
            p_status: targetStatus,
            p_is_regional: classification.isRegional,
            p_regional_scope: classification.regionalScope || null,
            p_published_at: pubDate,
          },
        )

        if (ingestErr) {
          console.warn(
            "Erro ao inserir notícia via ingest_news_item:",
            ingestErr.message,
          )
          continue
        }

        const resObj = ingestResult as {
          inserted?: boolean
          status?: string
          article_status?: string
        }
        if (resObj?.inserted) {
          sourceInserted++
          if (targetStatus === "published") {
            totalPublished++
          } else {
            totalDrafted++
          }
        } else {
          sourceDuplicated++
          totalDuplicated++
        }
      }

      successfulSources++

      await supabase
        .from("news_sources")
        .update({
          last_fetched_at: new Date().toISOString(),
          last_status: "success",
          last_error: null,
          consecutive_errors: 0,
        })
        .eq("id", src.id)
    } catch (srcErr: unknown) {
      failedSources++
      const msg = srcErr instanceof Error ? srcErr.message : String(srcErr)
      errorsSummary.push({
        source: src.name,
        error: msg,
        time: new Date().toISOString(),
      })

      await supabase
        .from("news_sources")
        .update({
          last_fetched_at: new Date().toISOString(),
          last_status: "error",
          last_error: msg,
          consecutive_errors: (src.consecutive_errors || 0) + 1,
        })
        .eq("id", src.id)
    }
  }

  const completedAt = new Date().toISOString()
  const durationMs = Math.max(
    0,
    new Date(completedAt).getTime() - new Date(startedAt).getTime(),
  )
  const finalStatus =
    failedSources === 0
      ? "completed"
      : successfulSources > 0
        ? "partial"
        : "failed"

  if (runId) {
    try {
      await supabase.rpc("record_ingestion_run_finish", {
        p_run_id: runId,
        p_status: finalStatus,
        p_total_sources: sources.length,
        p_successful_sources: successfulSources,
        p_failed_sources: failedSources,
        p_items_collected: totalCollected,
        p_items_published: totalPublished,
        p_items_drafted: totalDrafted,
        p_items_duplicated: totalDuplicated,
        p_errors_summary: errorsSummary,
      })
    } catch (e) {
      console.warn("Erro ao finalizar run:", e)
    }
  }

  return {
    runId: runId || "run-done",
    startedAt,
    completedAt,
    durationMs,
    status: finalStatus,
    totalSources: sources.length,
    successfulSources,
    failedSources,
    itemsCollected: totalCollected,
    itemsPublished: totalPublished,
    itemsDrafted: totalDrafted,
    itemsDuplicated: totalDuplicated,
    errorsSummary,
  }
}
