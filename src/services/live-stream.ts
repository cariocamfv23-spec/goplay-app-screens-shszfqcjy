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
  coHosts?: LiveStreamOrganizerProfile[]
}

export type LiveParticipantRow = Database["public"]["Tables"]["live_participants"]["Row"]
export type LiveJoinRequestRow = Database["public"]["Tables"]["live_join_requests"]["Row"]

export interface LiveParticipantWithProfile extends LiveParticipantRow {
  profile?: LiveStreamOrganizerProfile | null
}

export interface LiveJoinRequestWithProfile extends LiveJoinRequestRow {
  profile?: LiveStreamOrganizerProfile | null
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

  // Fetch active co-hosts for these streams
  const streamIds = streams.map((s) => s.id)
  let coHostMap = new Map<string, LiveStreamOrganizerProfile[]>()

  if (streamIds.length > 0) {
    const { data: participants } = await supabase
      .from("live_participants")
      .select("live_stream_id, user_id, status")
      .in("live_stream_id", streamIds)
      .in("status", ["active", "accepted"])

    if (participants && participants.length > 0) {
      const coHostUserIds = Array.from(
        new Set(participants.map((p) => p.user_id)),
      )
      const missingIds = coHostUserIds.filter((uid) => !profileMap.has(uid))

      if (missingIds.length > 0) {
        const { data: coHostProfiles } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, account_type, sport, city, state")
          .in("id", missingIds)

        coHostProfiles?.forEach((p) => {
          profileMap.set(p.id, p as LiveStreamOrganizerProfile)
        })
      }

      participants.forEach((p) => {
        const profile = profileMap.get(p.user_id)
        if (profile) {
          const list = coHostMap.get(p.live_stream_id) || []
          list.push(profile)
          coHostMap.set(p.live_stream_id, list)
        }
      })
    }
  }

  return streams.map((s) => ({
    ...s,
    organizer: profileMap.get(s.organizer_id) || null,
    coHosts: coHostMap.get(s.id) || [],
  }))
}

// ---------------------------------------------------------------------------
// Co-hosting & Join Requests API
// ---------------------------------------------------------------------------

/**
 * Fetch participants (co-hosts) of a live stream with their profiles.
 */
export async function getLiveParticipants(
  streamId: string,
): Promise<LiveParticipantWithProfile[]> {
  const { data, error } = await supabase
    .from("live_participants")
    .select("*")
    .eq("live_stream_id", streamId)
    .order("created_at", { ascending: true })

  if (error || !data) {
    return []
  }

  const userIds = Array.from(new Set(data.map((p) => p.user_id)))
  if (userIds.length === 0) return []

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, account_type, sport, city, state")
    .in("id", userIds)

  const profileMap = new Map<string, LiveStreamOrganizerProfile>()
  profiles?.forEach((p) => {
    profileMap.set(p.id, p as LiveStreamOrganizerProfile)
  })

  return data.map((p) => ({
    ...p,
    profile: profileMap.get(p.user_id) || null,
  }))
}

/**
 * Invite a user to join as co-host (Organizer action).
 */
export async function inviteLiveParticipant(
  streamId: string,
  userId: string,
  invitedBy: string,
): Promise<{
  success: boolean
  data?: LiveParticipantRow
  error?: string
}> {
  const { data, error } = await supabase
    .from("live_participants")
    .upsert(
      {
        live_stream_id: streamId,
        user_id: userId,
        invited_by: invitedBy,
        role: "co_host",
        status: "active", // In Option 1, when organizer invites/adds, participant is immediately active in scene
        joined_at: new Date().toISOString(),
      },
      { onConflict: "live_stream_id,user_id" },
    )
    .select()
    .single()

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true, data }
}

/**
 * Remove or set participant to left/removed.
 */
export async function removeLiveParticipant(
  participantId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  const { error } = await supabase
    .from("live_participants")
    .update({
      status: "removed",
      left_at: new Date().toISOString(),
    })
    .eq("id", participantId)

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true }
}

/**
 * Fetch pending join requests for a live stream (Organizer queue).
 */
export async function getLiveJoinRequests(
  streamId: string,
): Promise<LiveJoinRequestWithProfile[]> {
  const { data, error } = await supabase
    .from("live_join_requests")
    .select("*")
    .eq("live_stream_id", streamId)
    .eq("status", "pending")
    .order("created_at", { ascending: true })

  if (error || !data) {
    return []
  }

  const userIds = Array.from(new Set(data.map((r) => r.user_id)))
  if (userIds.length === 0) return []

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, account_type, sport, city, state")
    .in("id", userIds)

  const profileMap = new Map<string, LiveStreamOrganizerProfile>()
  profiles?.forEach((p) => {
    profileMap.set(p.id, p as LiveStreamOrganizerProfile)
  })

  return data.map((r) => ({
    ...r,
    profile: profileMap.get(r.user_id) || null,
  }))
}

/**
 * Viewer requests to join live stream (Instagram style request button).
 */
export async function requestToJoinLive(
  streamId: string,
  userId: string,
): Promise<{
  success: boolean
  data?: LiveJoinRequestRow
  error?: string
}> {
  const { data, error } = await supabase
    .from("live_join_requests")
    .upsert(
      {
        live_stream_id: streamId,
        user_id: userId,
        status: "pending",
      },
      { onConflict: "live_stream_id,user_id" },
    )
    .select()
    .single()

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true, data }
}

/**
 * Check if the viewer has already requested to join or is already in the live.
 */
export async function getViewerJoinStatus(
  streamId: string,
  userId: string,
): Promise<{
  hasRequested: boolean
  isParticipant: boolean
  requestStatus?: string
  participantStatus?: string
}> {
  const [reqRes, partRes] = await Promise.all([
    supabase
      .from("live_join_requests")
      .select("status")
      .eq("live_stream_id", streamId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("live_participants")
      .select("status")
      .eq("live_stream_id", streamId)
      .eq("user_id", userId)
      .maybeSingle(),
  ])

  const requestStatus = reqRes.data?.status
  const participantStatus = partRes.data?.status

  return {
    hasRequested: requestStatus === "pending",
    isParticipant:
      participantStatus === "active" || participantStatus === "accepted",
    requestStatus,
    participantStatus,
  }
}

/**
 * Organizer approves a join request: marks request 'approved' and inserts active participant.
 */
export async function approveJoinRequest(
  requestId: string,
  streamId: string,
  userId: string,
  organizerId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  const nowIso = new Date().toISOString()

  // 1. Mark request approved
  const { error: reqErr } = await supabase
    .from("live_join_requests")
    .update({
      status: "approved",
      reviewed_by: organizerId,
      reviewed_at: nowIso,
    })
    .eq("id", requestId)

  if (reqErr) {
    return { success: false, error: reqErr.message }
  }

  // 2. Add as active participant
  const { error: partErr } = await supabase.from("live_participants").upsert(
    {
      live_stream_id: streamId,
      user_id: userId,
      invited_by: organizerId,
      role: "co_host",
      status: "active",
      joined_at: nowIso,
    },
    { onConflict: "live_stream_id,user_id" },
  )

  if (partErr) {
    return { success: false, error: partErr.message }
  }

  return { success: true }
}

/**
 * Organizer rejects a join request.
 */
export async function rejectJoinRequest(
  requestId: string,
  organizerId: string,
): Promise<{
  success: boolean
  error?: string
}> {
  const { error } = await supabase
    .from("live_join_requests")
    .update({
      status: "rejected",
      reviewed_by: organizerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId)

  if (error) {
    return { success: false, error: error.message }
  }
  return { success: true }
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
 * Fetch the active or recently created live stream owned by a specific organizer.
 */
export async function getUserActiveLiveStream(
  userId: string,
): Promise<LiveStreamRow | null> {
  const { data, error } = await supabase
    .from("live_streams")
    .select("*")
    .eq("organizer_id", userId)
    .in("status", ["live", "created"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.warn("[live-stream] Error fetching user active live stream:", error)
    return null
  }
  return data || null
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

/**
 * Sync active / recently created live streams with Cloudflare Stream status.
 * Rate-limited in memory (minimum 25s between sync calls) so opening Home/Rail
 * does not hammer Cloudflare or Edge Functions.
 */
let lastSyncRecentTimestamp = 0
const MIN_SYNC_INTERVAL_MS = 25000

export async function syncRecentLiveStreams(
  force = false,
): Promise<{
  success: boolean
  skipped?: boolean
  count?: number
  promotedCount?: number
}> {
  const now = Date.now()
  if (!force && now - lastSyncRecentTimestamp < MIN_SYNC_INTERVAL_MS) {
    return { success: true, skipped: true }
  }
  lastSyncRecentTimestamp = now

  try {
    const { data, error } = await supabase.functions.invoke<{
      success: boolean
      syncRecent?: boolean
      count?: number
      streams?: Array<{
        id: string
        promoted?: boolean
      }>
    }>("get-live-status", {
      body: { syncRecent: true },
    })

    if (error || !data) {
      return { success: false }
    }

    const promotedCount = data.streams?.filter((s) => s.promoted).length || 0

    return {
      success: true,
      count: data.count || 0,
      promotedCount,
    }
  } catch (err) {
    console.warn("[live-stream] syncRecentLiveStreams error:", err)
    return { success: false }
  }
}
