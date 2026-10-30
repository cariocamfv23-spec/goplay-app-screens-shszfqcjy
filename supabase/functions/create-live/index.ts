import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

interface CreateLivePayload {
  title?: string
  description?: string
  sport?: string
  eventId?: string
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  try {
    if (req.method !== "POST") {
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
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")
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

    // 1. Authenticate caller
    const authHeader =
      req.headers.get("Authorization") || req.headers.get("authorization")
    if (!authHeader) {
      return new Response(
        JSON.stringify({
          error: "Autenticação obrigatória.",
          code: "unauthorized",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const token = authHeader.replace(/^Bearer\s+/i, "").trim()
    const authClient = createClient(supabaseUrl, supabaseAnonKey || "")
    const {
      data: { user: callerUser },
      error: authError,
    } = await authClient.auth.getUser(token)

    if (authError || !callerUser) {
      return new Response(
        JSON.stringify({
          error: "Sessão inválida ou expirada.",
          code: "auth_invalid_token",
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const organizerId = callerUser.id

    // 2. Parse body
    let body: CreateLivePayload = {}
    try {
      body = await req.json()
    } catch {
      // Body can be empty or default
    }

    const title = (body.title || "").trim() || "Minha Transmissão Ao Vivo"
    const description = (body.description || "").trim()
    const sport = (body.sport || "").trim() || "Futebol"
    const eventId = body.eventId || null

    // 3. Database client
    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    // 4. Anti-duplicate: check if organizer already has a live stream in progress (status = 'live')
    const { data: existingActiveLive } = await adminDb
      .from("live_streams")
      .select("id, title, status, cloudflare_video_id, playback_url, rtmps_url")
      .eq("organizer_id", organizerId)
      .eq("status", "live")
      .maybeSingle()

    if (existingActiveLive) {
      return new Response(
        JSON.stringify({
          error: "Você já possui uma transmissão ativa em andamento.",
          code: "active_live_already_exists",
          stream: existingActiveLive,
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 5. Check Cloudflare secrets
    const cfAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")
    const cfApiToken = Deno.env.get("CLOUDFLARE_STREAM_API_TOKEN")

    const missingSecrets: string[] = []
    if (!cfAccountId) missingSecrets.push("CLOUDFLARE_ACCOUNT_ID")
    if (!cfApiToken) missingSecrets.push("CLOUDFLARE_STREAM_API_TOKEN")

    if (missingSecrets.length > 0) {
      return new Response(
        JSON.stringify({
          error: `Integração com Cloudflare Stream não configurada. Faltam os secrets: ${missingSecrets.join(", ")}. Configure-os nas variáveis de ambiente do backend para habilitar a transmissão real.`,
          code: "cloudflare_not_configured",
          missing_secrets: missingSecrets,
        }),
        {
          status: 503,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 6. Call Cloudflare Stream API: POST /accounts/{account_id}/stream/live_inputs
    const cfResponse = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/stream/live_inputs`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfApiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          meta: {
            name: title,
            organizer_id: organizerId,
            app: "goplay",
          },
          recording: {
            mode: "automatic",
            timeoutSeconds: 300,
          },
        }),
      },
    )

    const cfData = await cfResponse.json()
    if (!cfResponse.ok || !cfData.success) {
      console.error("[create-live] Cloudflare error:", cfData)
      return new Response(
        JSON.stringify({
          error: "Falha ao criar entrada de transmissão na Cloudflare.",
          code: "cloudflare_api_error",
          details: cfData.errors || cfData.messages,
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    const liveInput = cfData.result
    const cloudflareVideoId = liveInput.uid
    const rtmpsServer =
      liveInput.rtmps?.url || "rtmps://live.cloudflare.com:443/live/"
    const streamKey = liveInput.rtmps?.streamKey || ""
    const playbackUrl =
      liveInput.webRTC?.url ||
      `https://videodelivery.net/${cloudflareVideoId}/manifest/video.m3u8`

    // 7. Insert record in Supabase live_streams (status = 'created')
    // NOTICE: streamKey is NEVER persisted into the database to prevent exposure via queries.
    const { data: insertedStream, error: insertError } = await adminDb
      .from("live_streams")
      .insert({
        organizer_id: organizerId,
        title,
        description,
        sport,
        event_id: eventId,
        cloudflare_video_id: cloudflareVideoId,
        playback_url: playbackUrl,
        rtmps_url: rtmpsServer,
        status: "created",
      })
      .select()
      .single()

    if (insertError || !insertedStream) {
      console.error("[create-live] Database insert error:", insertError)
      return new Response(
        JSON.stringify({
          error: "Falha ao registrar transmissão no banco de dados.",
          code: "database_insert_error",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 8. Return connection info to organizer (stream_key returned ONCE here)
    return new Response(
      JSON.stringify({
        success: true,
        stream: insertedStream,
        connection: {
          rtmps_url: rtmpsServer,
          stream_key: streamKey,
          playback_url: playbackUrl,
          cloudflare_video_id: cloudflareVideoId,
        },
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[create-live] Unhandled exception:", err)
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
