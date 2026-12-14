#!/usr/bin/env node
/**
 * Check pontual da rodada editorial CFN (run 2026-12-13).
 * NÃO faz parte do app — usado apenas para comprovar o estado vivo do banco.
 * Execução: node scripts/check-cfn-editorial.mjs (requer SUPABASE_URL + KEY no env).
 * Sem mudanças funcionais no produto.
 */
const url = process.env.VITE_SUPABASE_URL
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error(
    "Defina VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para rodar este check.",
  )
  process.exit(1)
}
const res = await fetch(
  `${url}/rest/v1/news_articles?select=status,food_relevance,published_at,title&food_relevance=eq.principal&order=published_at.desc`,
  {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  },
)
const rows = await res.json()
const published = rows.filter((r) => r.status === "published")
console.log(`Publicados (food_relevance=principal): ${published.length}`)
for (const r of published) console.log(`  [${r.status}] ${r.title}`)
