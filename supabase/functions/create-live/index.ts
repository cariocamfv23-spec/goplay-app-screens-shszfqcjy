import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

interface CreateLivePayload {
  title?: string
  description?: string
  sport?: string
  eventId?: string
}

function maskSecret(val: string | null | undefined): string {
  if (!val) return "(vazio)"
  const clean = val.trim()
  if (clean.length <= 8) return `${clean.slice(0, 2)}***[len=${clean.length}]`
  return `${clean.slice(0, 4)}...${clean.slice(-4)}[len=${clean.length}]`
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
    const cfApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")

    const missingSecrets: string[] = []
    if (!cfAccountId) missingSecrets.push("CLOUDFLARE_ACCOUNT_ID")
    if (!cfApiToken) missingSecrets.push("CLOUDFLARE_API_TOKEN")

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
    // Explicitly configure:
    // - enabled: true (ensures RTMPS connections are accepted)
    // - recording.mode: "automatic" (records to VoD once broadcast ends)
    // - recording.timeoutSeconds: 300 (standard grace period for encoder reconnections)
    // - preferLowLatency: false (maximum compatibility with OBS RTMPS)
    console.log(
      `[create-live] Creating live input for organizer=${organizerId.slice(0, 8)}... with title="${title}"`,
    )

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
          enabled: true,
          preferLowLatency: false,
          recording: {
            mode: "automatic",
            timeoutSeconds: 300,
            requireSignedURLs: false,
          },
        }),
      },
    )

    const cfData = await cfResponse.json()
    if (!cfResponse.ok || !cfData.success) {
      console.error(
        "[create-live] Cloudflare error status:",
        cfResponse.status,
        "details:",
        JSON.stringify(cfData.errors || cfData.messages || cfData),
      )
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

    const liveInput = cfData.result || {}
    const cloudflareVideoId = (liveInput.uid || "").trim()

    // RTMPS endpoint & secret stream key
    // Ensure raw exact key is extracted without extra whitespace
    const rtmpsServer = (
      liveInput.rtmps?.url || "rtmps://live.cloudflare.com:443/live/"
    ).trim()
    const rawStreamKey = (liveInput.rtmps?.streamKey || "").trim()

    // Determine customer playback HLS URL:
    // 1. prefer liveInput.playback?.hls (official Cloudflare HLS manifest)
    // 2. fallback to customer sub-domain if available, else videodelivery.net
    let playbackHlsUrl = (liveInput.playback?.hls || "").trim()
    if (!playbackHlsUrl && cloudflareVideoId) {
      // If liveInput.webRTC?.url contains the customer subdomain, use it:
      // example: https://customer-z9bxyz0wmt3od7n7.cloudflarestream.com/...
      const webRtcUrl = liveInput.webRTC?.url || ""
      const match = webRtcUrl.match(
        /https:\/\/(customer-[a-z0-9]+\.cloudflarestream\.com)/i,
      )
      if (match && match[1]) {
        playbackHlsUrl = `https://${match[1]}/${cloudflareVideoId}/manifest/video.m3u8`
      } else {
        playbackHlsUrl = `https://videodelivery.net/${cloudflareVideoId}/manifest/video.m3u8`
      }
    }

    // Diagnostic verification: GET the newly created live input directly from Cloudflare
    // to prove with real response that the input is created enabled and ready to receive signal.
    // Also confirms the UID returned by GET matches the UID created and about to be saved in DB.
    try {
      const verifyRes = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/stream/live_inputs/${cloudflareVideoId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${cfApiToken}`,
          },
        },
      )
      const verifyJson = verifyRes.ok ? await verifyRes.json() : null
      const vResult = verifyJson?.result || {}
      const vUid = (vResult.uid || "").trim()
      const vUidMatches = vUid === cloudflareVideoId

      let vState = "unknown"
      if (typeof vResult.status === "string") {
        vState = vResult.status
      } else if (vResult.status?.current?.state) {
        vState = vResult.status.current.state
      } else if (vResult.status?.state) {
        vState = vResult.status.state
      } else if (vResult.status === null) {
        vState = "null"
      }

      const vReason =
        vResult.status?.current?.reason ||
        vResult.status?.reason ||
        vResult.status?.error ||
        null

      console.log(
        `[create-live:diag] verify_get httpStatus=${verifyRes.status} uidPrefix=${cloudflareVideoId.slice(0, 8)}... uidMatchesCreated=${vUidMatches} enabled=${vResult.enabled} recordingMode=${vResult.recording?.mode ?? "n/a"} statusState=${vState} reason=${vReason ?? "none"} rtmpsUrlConfigured=${Boolean(vResult.rtmps?.url)} hasStreamKey=${Boolean(vResult.rtmps?.streamKey)} preferLowLatency=${vResult.preferLowLatency ?? "n/a"}`,
      )
    } catch (verifyErr: any) {
      console.warn(
        `[create-live:diag] verify_get failed uid=${cloudflareVideoId.slice(0, 8)}... err=${verifyErr?.message || verifyErr}`,
      )
    }

    // Safe diagnostic logging: NEVER log the full key or token
    console.log(
      `[create-live] Live input created successfully. uidPrefix=${cloudflareVideoId.slice(0, 8)}... rtmpsServer=${rtmpsServer} streamKeyMasked=${maskSecret(rawStreamKey)} hlsPlayback=${playbackHlsUrl} recordingMode=${liveInput.recording?.mode ?? "automatic"} enabled=${liveInput.enabled ?? true}`,
    )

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
        playback_url: playbackHlsUrl,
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
    // Return clean exact stream key
    return new Response(
      JSON.stringify({
        success: true,
        stream: insertedStream,
        connection: {
          rtmps_url: rtmpsServer,
          stream_key: rawStreamKey,
          playback_url: playbackHlsUrl,
          cloudflare_video_id: cloudflareVideoId,
        },
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[create-live] Unhandled exception:", err?.message || err)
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
