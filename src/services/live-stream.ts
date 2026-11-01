import { supabase } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types"

export type LiveStreamRow = Database["public"]["Tables"]["live_streams"]["Row"]
export type LiveStreamStatus = Database["public"]["Enums"]["live_stream_status"]

export interface LiveStreamOrganizerProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
  account_type: string | null
  sport: string | null
  city: string | null
  state: string | null
}

export interface LiveStreamWithOrganizer extends LiveStreamRow {
  organizer?: LiveStreamOrganizerProfile | null
}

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
 * Helper to batch-enrich live streams with organizer public profiles.
 */
async function enrichStreamsWithOrganizer(
  streams: LiveStreamRow[],
): Promise<LiveStreamWithOrganizer[]> {
  if (!streams || streams.length === 0) return []

  const organizerIds = Array.from(
    new Set(streams.map((s) => s.organizer_id).filter(Boolean)),
  )

  if (organizerIds.length === 0) {
    return streams.map((s) => ({ ...s, organizer: null }))
  }

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, account_type, sport, city, state")
    .in("id", organizerIds)

  if (error) {
    console.warn("[live-stream] Could not fetch organizer profiles:", error)
    return streams.map((s) => ({ ...s, organizer: null }))
  }

  const profileMap = new Map<string, LiveStreamOrganizerProfile>()
  profiles?.forEach((p) => {
    profileMap.set(p.id, p as LiveStreamOrganizerProfile)
  })

  return streams.map((s) => ({
    ...s,
    organizer: profileMap.get(s.organizer_id) || null,
  }))
}

/**
 * Fetch authorized public streams ('live' or 'ended') from Supabase,
 * enriched with the real organizer profile information.
 */
export async function getPublicLiveStreams(): Promise<LiveStreamWithOrganizer[]> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .in("status", ["live", "ended"])
    .order("created_at", { ascending: false })

  if (error) {
    console.error("[live-stream] Error fetching public live streams:", error)
    return []
  }
  return enrichStreamsWithOrganizer(data || [])
}

/**
 * Fetch only active streams ('live') with organizer profiles.
 */
export async function getActiveLiveStreams(): Promise<LiveStreamWithOrganizer[]> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .eq("status", "live")
    .order("started_at", { ascending: false, nullsFirst: false })

  if (error) {
    console.error("[live-stream] Error fetching active live streams:", error)
    return []
  }
  return enrichStreamsWithOrganizer(data || [])
}

/**
 * Fetch a single live stream by its ID from Supabase, with real organizer profile.
 */
export async function getLiveStreamById(
  id: string,
): Promise<LiveStreamWithOrganizer | null> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (error || !data) {
    if (error)
      console.error(`[live-stream] Error fetching stream ${id}:`, error)
    return null
  }

  const enriched = await enrichStreamsWithOrganizer([data])
  return enriched[0] || null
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
