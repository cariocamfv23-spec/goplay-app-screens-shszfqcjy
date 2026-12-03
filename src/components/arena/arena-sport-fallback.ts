// Arena Go 3.11 (0.0.1478) — acervo de fotos ilustrativas por modalidade.
//
// Fonte de verdade do app: tabela arena_sport_images (Supabase), preenchida
// pela edge seed-arena-images, que hospeda as fotos no bucket público
// 'public-assets' do Storage DESTE projeto (arena/illustrations/<slug>.jpg).
// Este módulo é o mapa estático de reserva: se a tabela não estiver acessível
// (RLS, offline), o app ainda monta a URL pública do Storage pelo storage_path
// conhecido. NUNCA hotlink de CDN externo em runtime.

import { supabase } from "@/lib/supabase/client"

export interface ArenaSportFallbackImage {
  /** Modalidade conforme o classificador (news_articles.sport). */
  sport: string
  /** Slug do arquivo no Storage (sem extensão). */
  slug: string
  /** Caminho no bucket 'public-assets'. */
  storagePath: string
}

const BUCKET = "public-assets"
const FOLDER = "arena/illustrations"

const SLUGS: Record<string, string> = {
  Futebol: "futebol",
  Basquete: "basquete",
  Vôlei: "volei",
  Tênis: "tenis",
  MMA: "mma",
  Lutas: "lutas",
  Natação: "natacao",
  Atletismo: "atletismo",
  Judô: "judo",
  Automobilismo: "automobilismo",
  Ciclismo: "ciclismo",
  Skate: "skate",
  Surfe: "surfe",
  Paralímpico: "paralimpico",
  Ginástica: "ginastica",
  Handebol: "handebol",
  eSports: "esports",
  Corrida: "corrida",
  "Amador/Várzea": "amador-varzea",
  "Escolar/Universitário": "escolar-universitario",
  Outros: "outros",
}

/** URL pública do Storage para o arquivo do acervo da modalidade. */
export function arenaSportImagePublicUrl(slug: string): string {
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(`${FOLDER}/${slug}.jpg`)
  return data.publicUrl
}

/**
 * Resolve a foto do acervo para a modalidade do artigo.
 * Consulta a tabela arena_sport_images (fonte de verdade); se indisponível,
 * cai no mapa estático de slugs (mesmos caminhos do Storage).
 */
export async function resolveArenaSportFallback(
  sport: string | null | undefined,
): Promise<ArenaSportFallbackImage | null> {
  if (!sport) return null
  const slug = SLUGS[sport]
  if (!slug) return null

  try {
    const { data, error } = await supabase
      .from("arena_sport_images")
      .select("sport, slug, storage_path")
      .eq("sport", sport)
      .eq("is_active", true)
      .eq("status", "ready")
      .maybeSingle()
    if (!error && data) {
      return {
        sport: data.sport,
        slug: data.slug,
        storagePath: data.storage_path,
      }
    }
  } catch {
    // tabela ausente/RLS: usa o mapa estático
  }

  return { sport, slug, storagePath: `${FOLDER}/${slug}.jpg` }
}

/** true se a modalidade tem foto no acervo (mapa estático). */
export function hasArenaSportFallback(
  sport: string | null | undefined,
): boolean {
  return !!sport && !!SLUGS[sport]
}
