import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"
import { corsHeaders } from "../_shared/cors.ts"

interface EndLivePayload {
  streamId?: string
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

    const callerId = callerUser.id

    // 2. Parse body
    let body: EndLivePayload = {}
    try {
      body = await req.json()
    } catch {
      // Body can be empty
    }

    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    })

    // 3. Find stream: by streamId or organizer's active live/created
    let query = adminDb.from("live_streams").select("*")
    if (body.streamId) {
      query = query.eq("id", body.streamId)
    } else {
      query = query
        .eq("organizer_id", callerId)
        .in("status", ["created", "live"])
        .order("created_at", { ascending: false })
        .limit(1)
    }

    const { data: streams, error: findError } = await query
    const stream = streams && streams.length > 0 ? streams[0] : null

    if (findError || !stream) {
      return new Response(
        JSON.stringify({
          error: "Transmissão não encontrada.",
          code: "stream_not_found",
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 4. Validate ownership or admin
    const { data: profile } = await adminDb
      .from("profiles")
      .select("is_admin")
      .eq("id", callerId)
      .maybeSingle()

    const isAdmin = profile?.is_admin === true
    if (stream.organizer_id !== callerId && !isAdmin) {
      return new Response(
        JSON.stringify({
          error: "Você não tem permissão para encerrar esta transmissão.",
          code: "forbidden",
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    // 5. Cloudflare Stream call if secrets are present
    // Instead of deleting live_input (which may destroy recording transition or throw 404 if already deleted),
    // we disable the input: PUT { enabled: false }
    const cfAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")
    const cfApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")

    if (cfAccountId && cfApiToken && stream.cloudflare_video_id) {
      try {
        const uidMasked = (stream.cloudflare_video_id || "").slice(0, 8)
        console.log(
          `[end-live:diag] Disabling live input uidPrefix=${uidMasked}...`,
        )
        const cfRes = await fetch(
          `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/stream/live_inputs/${stream.cloudflare_video_id}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${cfApiToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              enabled: false,
            }),
          },
        )
        console.log(
          `[end-live:diag] disable result uidPrefix=${uidMasked}... httpStatus=${cfRes.status}`,
        )
        if (!cfRes.ok) {
          console.warn(
            `[end-live] Cloudflare disable response status=${cfRes.status}`,
          )
        }
      } catch (cfErr: any) {
        console.warn(
          "[end-live] Non-fatal Cloudflare error on end:",
          cfErr?.message || cfErr,
        )
      }
    }

    // 6. Update database record: status = 'ended', ended_at = now()
    const nowIso = new Date().toISOString()
    const { data: updatedStream, error: updateError } = await adminDb
      .from("live_streams")
      .update({
        status: "ended",
        ended_at: nowIso,
      })
      .eq("id", stream.id)
      .select()
      .single()

    if (updateError) {
      console.error("[end-live] Database update error:", updateError)
      return new Response(
        JSON.stringify({
          error: "Erro ao atualizar status da transmissão no banco de dados.",
          code: "database_update_error",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        },
      )
    }

    console.log(`[end-live] Stream id=${stream.id} successfully marked ended`)

    return new Response(
      JSON.stringify({
        success: true,
        stream: updatedStream,
        message: "Transmissão encerrada com sucesso.",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    )
  } catch (err: any) {
    console.error("[end-live] Unhandled exception:", err?.message || err)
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
