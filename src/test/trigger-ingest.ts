import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://uuhfdtllatqylfcfidag.supabase.co"
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SERVICE_ROLE_KEY) {
  console.error("ERRO: SUPABASE_SERVICE_ROLE_KEY não definido no ambiente.")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

async function run() {
  console.log("=== DISPARANDO EDGE FUNCTION INGEST-NEWS (RUN 1) ===")
  const res1 = await fetch(`${SUPABASE_URL}/functions/v1/ingest-news`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
  })

  console.log("Status Run 1:", res1.status)
  const data1 = await res1.json()
  console.log("Response Run 1:", JSON.stringify(data1.summary, null, 2))

  console.log(
    "\n=== DISPARANDO EDGE FUNCTION INGEST-NEWS (RUN 2 - TESTE DE DEDUPE) ===",
  )
  const res2 = await fetch(`${SUPABASE_URL}/functions/v1/ingest-news`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
  })

  console.log("Status Run 2:", res2.status)
  const data2 = await res2.json()
  console.log("Response Run 2:", JSON.stringify(data2.summary, null, 2))

  // Consulta no banco de dados para checagem
  const { count: publishedCount } = await supabase
    .from("news_articles")
    .select("id", { count: "exact", head: true })
    .eq("status", "published")

  const { count: draftCount } = await supabase
    .from("news_articles")
    .select("id", { count: "exact", head: true })
    .eq("status", "draft")

  console.log(
    `\nBanco após coletas: ${publishedCount} publicadas, ${draftCount} rascunhos.`,
  )
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
