import { supabase } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types"

export type LiveStreamRow = Database["public"]["Tables"]["live_streams"]["Row"]
export type LiveStreamStatus = Database["public"]["Enums"]["live_stream_status"]

export interface CreateLiveParams {
  title: string
  description?: string
  sport?: string
  eventId?: string
}

export interface CreateLiveResponse {
  success?: boolean
  error?: string
  code?: string
  missing_secrets?: string[]
  stream?: LiveStreamRow
  connection?: {
    rtmps_url: string
    stream_key: string
    playback_url: string
    cloudflare_video_id: string
  }
}

export interface EndLiveResponse {
  success?: boolean
  error?: string
  code?: string
  stream?: LiveStreamRow
}

export interface LiveStatusResponse {
  success?: boolean
  error?: string
  code?: string
  stream?: LiveStreamRow
  cloudflare?: {
    has_secrets: boolean
    status: string | null
    reason?: string | null
    error_detail?: string | null
    errors?: any[] | null
    messages?: any[] | null
    health?: {
      enabled?: boolean | null
      preferLowLatency?: boolean | null
      recordingMode?: string | null
      hasRtmpsUrl?: boolean
      history?: any[] | null
      health?: any
      ingest?: any
    } | null
    live_input: {
      uid: string
      status: string
      enabled?: boolean
      created: string
      modified?: string | null
    } | null
  }
}

/**
 * Fetch authorized public streams ('live' or 'ended') from Supabase.
 */
export async function getPublicLiveStreams(): Promise<LiveStreamRow[]> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .in("status", ["live", "ended"])
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[live-stream] Error fetching public live streams:", error)
    return []
  }
  return data || []
}

/**
 * Fetch a single live stream by its ID from Supabase.
 */
export async function getLiveStreamById(
  id: string,
): Promise<LiveStreamRow | null> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (error) {
    console.error(`[live-stream] Error fetching stream ${id}:`, error)
    return null
  }
  return data
}

/**
 * Calls edge function 'create-live'.
 * Returns connection credentials on success or structured error if Cloudflare secrets are missing.
 */
export async function createLiveStream(
  params: CreateLiveParams,
): Promise<CreateLiveResponse> {
  const { data, error } = await supabase.functions.invoke<CreateLiveResponse>(
    "create-live",
    {
      body: params,
    },
  )

  if (error) {
    // When edge function returns 4xx/5xx, data often contains the structured json error
    if (data && typeof data === "object") {
      return data
    }
    return {
      error: error.message || "Erro ao conectar com o serviço de transmissão.",
      code: "network_error",
    }
  }

  return (
    data || { error: "Resposta vazia do servidor.", code: "empty_response" }
  )
}

/**
 * Calls edge function 'end-live' to close ingest and update database status to 'ended'.
 */
export async function endLiveStream(
  streamId?: string,
): Promise<EndLiveResponse> {
  const { data, error } = await supabase.functions.invoke<EndLiveResponse>(
    "end-live",
    {
      body: { streamId },
    },
  )

  if (error) {
    if (data && typeof data === "object") {
      return data
    }
    return {
      error: error.message || "Erro ao encerrar transmissão.",
      code: "network_error",
    }
  }

  return (
    data || { error: "Resposta vazia do servidor.", code: "empty_response" }
  )
}

/**
 * Calls edge function 'get-live-status' to query real status from Cloudflare and sync.
 */
export async function getLiveStreamStatus(
  streamId: string,
): Promise<LiveStatusResponse> {
  const { data, error } = await supabase.functions.invoke<LiveStatusResponse>(
    "get-live-status",
    {
      body: { streamId },
    },
  )

  if (error) {
    if (data && typeof data === "object") {
      return data
    }
    return {
      error: error.message || "Erro ao verificar status da transmissão.",
      code: "network_error",
    }
  }

  return (
    data || { error: "Resposta vazia do servidor.", code: "empty_response" }
  )
}
