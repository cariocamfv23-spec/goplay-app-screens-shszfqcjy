// Arena Go 3.11 (0.0.1478) — seed do acervo de fotos ilustrativas por modalidade.
//
// Baixa UMA foto de qualidade por modalidade do classificador da Arena Go e a
// HOSPEDA no bucket público 'public-assets' do Storage deste projeto, sob
// arena/illustrations/<slug>.jpg. Em runtime o app serve a URL pública do
// Storage — NUNCA hotlink de CDN externo (CDNs de notícia bloqueiam por
// referrer, comprovado nas rodadas 3.9).
//
// Origem das fotos: usecurling.com — serviço de fotos permitido pela
// plataforma (img.usecurling.com), consultado uma única vez no seed; o binário
// fica no Storage do projeto.
//
// Uso: invocado automaticamente pelo deploy (também pode ser chamado
// manualmente com header Authorization: Bearer SERVICE_ROLE ou via
// curl -X POST). Idempotente: sobrescreve o objeto e marca status='ready'.

import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

interface SportSeed {
  sport: string
  slug: string
  query: string
}

const SPORT_SEEDS: SportSeed[] = [
  { sport: "Futebol", slug: "futebol", query: "soccer" },
  { sport: "Basquete", slug: "basquete", query: "basketball" },
  { sport: "Vôlei", slug: "volei", query: "volleyball" },
  { sport: "Tênis", slug: "tenis", query: "tennis" },
  { sport: "MMA", slug: "mma", query: "mma" },
  { sport: "Lutas", slug: "lutas", query: "wrestling" },
  { sport: "Natação", slug: "natacao", query: "swimming" },
  { sport: "Atletismo", slug: "atletismo", query: "athletics" },
  { sport: "Judô", slug: "judo", query: "judo" },
  { sport: "Automobilismo", slug: "automobilismo", query: "racing" },
  { sport: "Ciclismo", slug: "ciclismo", query: "cycling" },
  { sport: "Skate", slug: "skate", query: "skateboarding" },
  { sport: "Surfe", slug: "surfe", query: "surfing" },
  { sport: "Paralímpico", slug: "paralimpico", query: "parasport" },
  { sport: "Ginástica", slug: "ginastica", query: "gymnastics" },
  { sport: "Handebol", slug: "handebol", query: "handball" },
  { sport: "eSports", slug: "esports", query: "esports" },
  { sport: "Corrida", slug: "corrida", query: "running" },
  { sport: "Amador/Várzea", slug: "amador-varzea", query: "soccer,amateur" },
  {
    sport: "Escolar/Universitário",
    slug: "escolar-universitario",
    query: "students,sports",
  },
  { sport: "Outros", slug: "outros", query: "trophy" },
]

const BUCKET = "public-assets"
const FOLDER = "arena/illustrations"
const WIDTH = 800
const HEIGHT = 450

function curlingUrl(query: string): string {
  return `https://img.usecurling.com/p/${WIDTH}/${HEIGHT}?q=${encodeURIComponent(query)}&dpr=2`
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, content-type",
      },
    })
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({
        error: "SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY ausentes",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    )
  }

  // Autorização: Bearer service-role OU token dedicado via query param
  // (?token=SEED_ARENA_IMAGES_TOKEN) — permite o disparo remoto único do seed
  // (pg_net/cron) sem expor a service role key.
  const auth = req.headers.get("authorization") ?? ""
  let tokenParam = ""
  try {
    tokenParam = new URL(req.url).searchParams.get("token") ?? ""
  } catch {
    tokenParam = ""
  }
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  })

  // Token dedicado do seed: lê de app_configs (fonte única — o trigger pg_net
  // lê o MESMO valor do banco, sem duplicar env). LIDO ANTES da checagem de
  // autorização (a v0.0.1478 usava a variável antes de declará-la — TDZ).
  const { data: tokenRow } = await admin
    .from("app_configs")
    .select("value_text")
    .eq("key", "seed_arena_images_token")
    .maybeSingle()
  const seedToken = tokenRow?.value_text ?? ""

  const authorized =
    (auth.startsWith("Bearer ") && auth.includes(serviceRoleKey)) ||
    (seedToken !== "" && tokenParam !== "" && tokenParam === seedToken)
  if (!authorized) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    })
  }
  interface SeedResult {
    sport: string
    ok: boolean
    detail: string
  }
  const results: SeedResult[] = []

  for (const seed of SPORT_SEEDS) {
    const path = `${FOLDER}/${seed.slug}.jpg`
    try {
      const res = await fetch(curlingUrl(seed.query), { method: "GET" })
      if (!res.ok) {
        results.push({
          sport: seed.sport,
          ok: false,
          detail: `HTTP ${res.status}`,
        })
        continue
      }
      const bytes = new Uint8Array(await res.arrayBuffer())
      if (bytes.length < 1024) {
        results.push({
          sport: seed.sport,
          ok: false,
          detail: `payload pequeno (${bytes.length}B)`,
        })
        continue
      }

      const { error: uploadError } = await admin.storage
        .from(BUCKET)
        .upload(path, bytes, {
          contentType: "image/jpeg",
          upsert: true,
          cacheControl: "604800",
        })
      if (uploadError) {
        results.push({
          sport: seed.sport,
          ok: false,
          detail: uploadError.message,
        })
        continue
      }

      const { data } = admin.storage.from(BUCKET).getPublicUrl(path)
      const { error: updateError } = await admin
        .from("arena_sport_images")
        .update({
          status: "ready",
          uploaded_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("sport", seed.sport)
      if (updateError) {
        results.push({
          sport: seed.sport,
          ok: false,
          detail: updateError.message,
        })
        continue
      }
      results.push({ sport: seed.sport, ok: true, detail: data.publicUrl })
    } catch (err) {
      results.push({
        sport: seed.sport,
        ok: false,
        detail: err instanceof Error ? err.message : String(err),
      })
    }
  }

  return new Response(
    JSON.stringify({
      seeded: results.filter((r) => r.ok).length,
      total: results.length,
      results,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  )
})
