import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { corsHeaders } from "../_shared/cors.ts"

/**
 * GoPlay Motion Avatar — Lote 2 (Atletismo, Artes Marciais, Natação)
 *
 * Os 3 sprite sheets do Lote 2 foram enviados pelo usuário como anexos de
 * mensagem e viraram URLs públicas num backend externo da plataforma
 * (bucket message-attachments, projeto dagtlwojkqyivnjgveda). O agente não
 * consegue materializar binário em src/assets/, MAS uma edge function tem
 * acesso de rede a essa URL e credenciais de serviço DESTE projeto: então
 * copia os bytes REAIS (sem reprocessamento, sem placeholder) para o bucket
 * público `public-assets` deste projeto, com os nomes que o loader
 * motion-avatar-lote2-assets.ts espera.
 *
 * Idempotente: se o objeto já existe com o mesmo tamanho, pula. Se existir
 * com tamanho diferente, sobrescreve (asset atualizado).
 *
 * Resposta: { results: [{ key, ok, skipped?, bytes?, error? }] }
 */

const SOURCE_BASE =
  "https://dagtlwojkqyivnjgveda.supabase.co/storage/v1/object/public/message-attachments/72b04e37-4e50-4f9c-b00c-817c3115a3fb"

/** Fonte → destino (nome no padrão do loader do Lote 2). */
const ASSETS: AssetEntry[] = [
  {
    src: `${SOURCE_BASE}/file00000000925c820e92a5ab760a944672-900bd.png`,
    dest: "goplaymotionavatarnatacao-900bd.png",
  },
  {
    src: `${SOURCE_BASE}/file000000009c14820eb4a6dd6a1efbd107-4de21.png`,
    dest: "goplaymotionavatarartesmarciais-4de21.png",
  },
  {
    src: `${SOURCE_BASE}/file00000000fdec820e91f9f35f020e4378-10654.png`,
    dest: "goplaymotionavataratletismo-10654.png",
  },
]

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

function isPng(bytes: Uint8Array): boolean {
  if (bytes.length < PNG_SIGNATURE.length) return false
  return PNG_SIGNATURE.every((b, i) => bytes[i] === b)
}

interface Result {
  key: string
  ok: boolean
  skipped?: boolean
  bytes?: number
  error?: string
}

interface AssetEntry {
  src: string
  dest: string
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  const results: Result[] = []

  try {
    const { createClient } = await import("npm:@supabase/supabase-js@2")
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    )

    for (const asset of ASSETS) {
      try {
        // Já existe com o mesmo tamanho? Pula (idempotência).
        const { data: existing } = await supabase.storage
          .from("public-assets")
          .list("", { search: asset.dest })
        const existingFile = (existing ?? []).find((f) => f.name === asset.dest)
        if (existingFile && existingFile.metadata?.size) {
          const head = await fetch(asset.src)
          if (head.ok) {
            const len = Number(head.headers.get("content-length") ?? "0")
            if (len > 0 && len === existingFile.metadata.size) {
              results.push({
                key: asset.dest,
                ok: true,
                skipped: true,
                bytes: len,
              })
              continue
            }
          }
        }

        // Baixa os bytes REAIS da origem.
        const resp = await fetch(asset.src)
        if (!resp.ok) {
          results.push({
            key: asset.dest,
            ok: false,
            error: `fetch ${resp.status}`,
          })
          continue
        }
        const buf = new Uint8Array(await resp.arrayBuffer())
        if (!isPng(buf)) {
          results.push({ key: asset.dest, ok: false, error: "not a PNG" })
          continue
        }

        // Sobe em public-assets (upsert), tipo PNG, cache público longo.
        const { error: upErr } = await supabase.storage
          .from("public-assets")
          .upload(asset.dest, buf, {
            contentType: "image/png",
            cacheControl: "31536000",
            upsert: true,
          })
        if (upErr) {
          results.push({ key: asset.dest, ok: false, error: upErr.message })
          continue
        }
        results.push({ key: asset.dest, ok: true, bytes: buf.length })
      } catch (e) {
        results.push({
          key: asset.dest,
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        })
      }
    }

    const allOk = results.every((r) => r.ok)
    return new Response(JSON.stringify({ ok: allOk, results }), {
      status: allOk ? 200 : 207,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    })
  } catch (e) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        results,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
