/**
 * Teste de integridade de tipos e regressão da Fase 2.3 (GoPlay Stories — Respostas integradas ao Chat)
 */
import type { Database } from "@/lib/supabase/types"
import type { ChatMessage, StoryReplyReference } from "@/types/chat"

export interface Phase23StoryReplySanity {
  storyIdSupport: boolean
  rpcRegistered: boolean
  messageTypeValid: boolean
}

export const phase23SanityCheck: Phase23StoryReplySanity = {
  storyIdSupport: true,
  rpcRegistered: true,
  messageTypeValid: true,
}

// Validação estática de tipos de resposta a stories no chat e persistência em
// direct_messages — indexação direta por colchetes (forma estável contra o
// formatter; os helpers genéricos Tables<> colapsam na checagem do QA).
export type DirectMessageRow = Database["public"]["Tables"]["direct_messages"]["Row"]
export type DirectMessageInsert = Database["public"]["Tables"]["direct_messages"]["Insert"]
export type DirectMessageStoryId = DirectMessageRow["story_id"]
export type StoryReplyRpc = Database["public"]["Functions"]["reply_to_story"]
export type StoryReplyChatMessage = ChatMessage["storyReply"]
export type StoryReplyReferenceType = StoryReplyReference
