import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  try {
    if (req.method !== "GET" && req.method !== "POST") {
      return new Response(
        JSON.stringify({
          error: "Method not allowed",
          code: "method_not_allowed",
        }),
        {
          status: 405,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({
          error: "Configuração interna do Supabase incompleta.",
          code: "supabase_not_configured",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // Extract streamId or organizerId
    const url = new URL(req.url)
    let streamId = url.searchParams.get("streamId")
    let organizerId = url.searchParams.get("organizerId")

    if (req.method === "POST") {
      try {
        const body = await req.json()
        if (body.streamId) streamId = body.streamId
        if (body.organizerId) organizerId = body.organizerId
      } catch {
        // query params fallback
      }
    }

    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    let query = adminDb.from("live_streams").select("*")
    if (streamId) {
      query = query.eq("id", streamId)
    } else if (organizerId) {
      query = query
        .eq("organizer_id", organizerId)
        .order("created_at", { ascending: false })
        .limit(1)
    } else {
      return new Response(
        JSON.stringify({
          error: "streamId ou organizerId é obrigatório.",
          code: "missing_parameter",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const { data: streams, error: dbError } = await query
    const stream = streams && streams.length > 0 ? streams[0] : null

    if (dbError || !stream) {
      return new Response(
        JSON.stringify({
          error: "Transmissão não encontrada no banco de dados.",
          code: "stream_not_found",
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // If Cloudflare secrets are available and stream has cloudflare_video_id, query Cloudflare real state
    const cfAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")
    const cfApiToken = Deno.env.get("CLOUDFLARE_STREAM_API_TOKEN")

    let realCloudflareStatus: string | null = null
    let cloudflareLiveInput: any = null

    if (cfAccountId && cfApiToken && stream.cloudflare_video_id) {
      try {
        const cfRes = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/stream/live_inputs/${stream.cloudflare_video_id}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${cfApiToken}`,
            },
          },
        )
        if (cfRes.ok) {
          const cfJson = await cfRes.json()
          if (cfJson.success && cfJson.result) {
            cloudflareLiveInput = cfJson.result
            // Cloudflare live input status: 'connected' | 'disconnected'
            // and status field
            const cfStatus = cfJson.result.status
            realCloudflareStatus = cfStatus

            // Sync with Supabase if needed:
            // If Cloudflare says connected and db was 'created' / 'scheduled' -> mark 'live'
            if (
              cfStatus === "connected" &&
              stream.status !== "live" &&
              stream.status !== "ended"
            ) {
              await adminDb
                .from("live_streams")
                .update({
                  status: "live",
                  started_at: stream.started_at || new Date().toISOString(),
                })
                .eq("id", stream.id)
              stream.status = "live"
            }
          }
        }
      } catch (cfErr) {
        console.warn("[get-live-status] Cloudflare fetch error:", cfErr)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        stream: {
          id: stream.id,
          title: stream.title,
          description: stream.description,
          sport: stream.sport,
          status: stream.status,
          started_at: stream.started_at,
          ended_at: stream.ended_at,
          playback_url: stream.playback_url,
          rtmps_url: stream.rtmps_url,
          cloudflare_video_id: stream.cloudflare_video_id,
        },
        cloudflare: {
          has_secrets: !!(cfAccountId && cfApiToken),
          status: realCloudflareStatus,
          live_input: cloudflareLiveInput
            ? {
                uid: cloudflareLiveInput.uid,
                status: cloudflareLiveInput.status,
                created: cloudflareLiveInput.created,
              }
            : null,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[get-live-status] Unhandled exception:", err)
    return new Response(
      JSON.stringify({
        error: err?.message || "Erro interno do servidor.",
        code: "internal_server_error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  }
})
