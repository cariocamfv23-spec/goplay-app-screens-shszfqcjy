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

    // Extract streamId, organizerId, or syncRecent flag
    const url = new URL(req.url)
    let streamId = url.searchParams.get("streamId")
    let organizerId = url.searchParams.get("organizerId")
    let syncRecent = url.searchParams.get("syncRecent") === "true"

    if (req.method === "POST") {
      try {
        const body = await req.json()
        if (body.streamId) streamId = body.streamId
        if (body.organizerId) organizerId = body.organizerId
        if (body.syncRecent !== undefined) syncRecent = Boolean(body.syncRecent)
      } catch {
        // query params fallback
      }
    }

    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    const cfAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")
    const cfApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")

    // Batch sync mode: inspect recent 'created' or 'live' streams created in the last 2 hours
    if (syncRecent) {
      const twoHoursAgo = new Date(
        Date.now() - 2 * 60 * 60 * 1000,
      ).toISOString()
      const { data: recentStreams, error: recentErr } = await adminDb
        .from("live_streams")
        .select("*")
        .in("status", ["created", "live"])
        .gte("created_at", twoHoursAgo)
        .order("created_at", { ascending: false })
        .limit(5)

      if (recentErr) {
        return new Response(
          JSON.stringify({
            error: "Erro ao consultar transmissões recentes.",
            code: "db_error",
            details: recentErr.message,
          }),
          {
            status: 500,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          },
        )
      }

      const syncedList: any[] = []

      if (
        cfAccountId &&
        cfApiToken &&
        recentStreams &&
        recentStreams.length > 0
      ) {
        for (const rStream of recentStreams) {
          if (!rStream.cloudflare_video_id) {
            syncedList.push({
              id: rStream.id,
              status: rStream.status,
              unchanged: true,
            })
            continue
          }

          try {
            const cfRes = await fetch(
              `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/stream/live_inputs/${rStream.cloudflare_video_id}`,
              {
                method: "GET",
                headers: {
                  Authorization: `Bearer ${cfApiToken}`,
                },
              },
            )
            const cfJson = await cfRes.json().catch(() => null)

            let cfState = "disconnected"
            if (cfRes.ok && cfJson?.success && cfJson?.result) {
              if (typeof cfJson.result.status === "string") {
                cfState = cfJson.result.status
              } else if (cfJson.result.status?.current?.state) {
                cfState = cfJson.result.status.current.state
              } else if (cfJson.result.status?.state) {
                cfState = cfJson.result.status.state
              }
            }

            const isLiveInCloudflare =
              cfState === "connected" || cfState === "reconnected"

            if (
              isLiveInCloudflare &&
              rStream.status !== "live" &&
              rStream.status !== "ended"
            ) {
              const nowIso = new Date().toISOString()
              let playbackUrl = rStream.playback_url
              if (
                cfJson?.result?.playback?.hls &&
                (!playbackUrl || playbackUrl.includes("/webRTC/publish"))
              ) {
                playbackUrl = cfJson.result.playback.hls
              }

              await adminDb
                .from("live_streams")
                .update({
                  status: "live",
                  started_at: rStream.started_at || nowIso,
                  playback_url: playbackUrl,
                })
                .eq("id", rStream.id)

              syncedList.push({
                id: rStream.id,
                old_status: rStream.status,
                new_status: "live",
                cf_state: cfState,
                promoted: true,
              })
              console.log(
                `[get-live-status:syncRecent] Stream ${rStream.id} promoted to 'live' (cfState=${cfState})`,
              )
            } else {
              syncedList.push({
                id: rStream.id,
                status: rStream.status,
                cf_state: cfState,
                promoted: false,
              })
            }
          } catch (cfLoopErr: any) {
            console.warn(
              `[get-live-status:syncRecent] Error checking stream ${rStream.id}:`,
              cfLoopErr?.message,
            )
            syncedList.push({
              id: rStream.id,
              status: rStream.status,
              error: cfLoopErr?.message,
            })
          }
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          syncRecent: true,
          count: recentStreams?.length || 0,
          streams: syncedList,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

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
          error: "streamId, organizerId ou syncRecent é obrigatório.",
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
    let realCloudflareStatus: string | null = null
    let cloudflareLiveInput: any = null
    let cloudflareReason: string | null = null
    let cloudflareErrorDetail: string | null = null
    let cloudflareApiErrors: any[] | null = null
    let cloudflareApiMessages: any[] | null = null
    let cloudflareHealthSummary: any = null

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

        const cfJson = await cfRes.json().catch(() => null)
        const uidMasked = (stream.cloudflare_video_id || "").slice(0, 8)

        if (cfRes.ok && cfJson && cfJson.success && cfJson.result) {
          cloudflareLiveInput = cfJson.result

          // 1. Extract status.current.state / status.state / status string
          let cfState = ""
          if (typeof cfJson.result.status === "string") {
            cfState = cfJson.result.status
          } else if (cfJson.result.status?.current?.state) {
            cfState = cfJson.result.status.current.state
          } else if (cfJson.result.status?.state) {
            cfState = cfJson.result.status.state
          }

          realCloudflareStatus = cfState || "disconnected"

          // 2. Extract reason or error explanation safely (never credentials)
          const rawReason =
            cfJson.result.status?.current?.reason ||
            cfJson.result.status?.reason ||
            cfJson.result.status?.current?.error ||
            cfJson.result.status?.error ||
            cfJson.result.error ||
            null

          if (rawReason && typeof rawReason === "string") {
            cloudflareReason = rawReason.trim()
          } else if (rawReason && typeof rawReason === "object") {
            cloudflareReason = JSON.stringify(rawReason)
          }

          // 3. Extract health / connection info if provided by Cloudflare
          // Cloudflare Stream sometimes includes input health, status history, or connection telemetry
          const statusHistory = Array.isArray(cfJson.result.status?.history)
            ? cfJson.result.status.history.slice(-3)
            : null

          const rawHealth =
            cfJson.result.health || cfJson.result.status?.health || null
          const rawIngest =
            cfJson.result.ingest || cfJson.result.status?.ingest || null

          cloudflareHealthSummary = {
            enabled: cfJson.result.enabled ?? null,
            preferLowLatency: cfJson.result.preferLowLatency ?? null,
            recordingMode: cfJson.result.recording?.mode ?? null,
            hasRtmpsUrl: Boolean(cfJson.result.rtmps?.url),
            history: statusHistory,
            health: rawHealth,
            ingest: rawIngest,
          }

          // Safe masked diagnostic log: state, reason, old db status, uid prefix (8 chars)
          // NEVER logs stream key, token or secrets
          console.log(
            `[get-live-status:diag] uidPrefix=${uidMasked}... dbStatusOld=${stream.status} cfState=${realCloudflareStatus} cfReason=${cloudflareReason ?? "none"} enabled=${cfJson.result.enabled} recordingMode=${cfJson.result.recording?.mode ?? "n/a"} statusCurrent=${JSON.stringify(cfJson.result.status?.current ?? cfJson.result.status ?? null)} health=${JSON.stringify(rawHealth)} ingest=${JSON.stringify(rawIngest)}`,
          )

          // If Cloudflare has playback.hls and stream was missing it, update it
          let updatedPlayback = stream.playback_url
          if (
            cfJson.result.playback?.hls &&
            (!stream.playback_url ||
              stream.playback_url.includes("/webRTC/publish"))
          ) {
            updatedPlayback = cfJson.result.playback.hls
          }

          // Sync with Supabase if needed:
          // When Cloudflare is receiving signal (connected/reconnected) -> promote to 'live'
          const isLiveInCloudflare =
            realCloudflareStatus === "connected" ||
            realCloudflareStatus === "reconnected"

          if (
            isLiveInCloudflare &&
            stream.status !== "live" &&
            stream.status !== "ended"
          ) {
            const nowIso = new Date().toISOString()
            await adminDb
              .from("live_streams")
              .update({
                status: "live",
                started_at: stream.started_at || nowIso,
                playback_url: updatedPlayback,
              })
              .eq("id", stream.id)
            stream.status = "live"
            stream.started_at = stream.started_at || nowIso
            stream.playback_url = updatedPlayback
          } else if (updatedPlayback !== stream.playback_url) {
            await adminDb
              .from("live_streams")
              .update({
                playback_url: updatedPlayback,
              })
              .eq("id", stream.id)
            stream.playback_url = updatedPlayback
          }
        } else {
          // Cloudflare returned an error or non-200
          if (cfJson?.errors) cloudflareApiErrors = cfJson.errors
          if (cfJson?.messages) cloudflareApiMessages = cfJson.messages
          cloudflareErrorDetail = `Cloudflare HTTP ${cfRes.status}`
          console.warn(
            `[get-live-status:diag] uidPrefix=${uidMasked}... httpStatus=${cfRes.status} cfErrors=${JSON.stringify(cfJson?.errors || null)} cfMessages=${JSON.stringify(cfJson?.messages || null)}`,
          )
        }
      } catch (cfErr: any) {
        cloudflareErrorDetail =
          cfErr?.message || "Erro de rede ao consultar Cloudflare"
        console.warn(
          "[get-live-status] Cloudflare fetch error:",
          cfErr?.message || cfErr,
        )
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
          reason: cloudflareReason,
          error_detail: cloudflareErrorDetail,
          errors: cloudflareApiErrors,
          messages: cloudflareApiMessages,
          health: cloudflareHealthSummary,
          live_input: cloudflareLiveInput
            ? {
                uid: cloudflareLiveInput.uid,
                status: realCloudflareStatus,
                enabled: cloudflareLiveInput.enabled,
                created: cloudflareLiveInput.created,
                modified: cloudflareLiveInput.modified ?? null,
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
    console.error("[get-live-status] Unhandled exception:", err?.message || err)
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
