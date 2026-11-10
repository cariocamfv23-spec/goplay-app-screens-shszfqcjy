export interface EvaluationData {
  score: number
  verdict: string
  strengths: string[]
  weaknesses: string[]
  realityCheck: string
}

export interface StoryReplyReference {
  storyId: string
  authorId?: string
  authorName?: string
  sport?: string
  caption?: string
  thumbUrl?: string | null
  mediaType?: "image" | "video"
  isExpired?: boolean
  isDeleted?: boolean
  isUnavailable?: boolean
}

export interface ChatMessage {
  id: string
  sender: "me" | "them" | "bot"
  text?: string
  time: string
  type?: "text" | "image" | "video" | "audio" | "document" | "evaluation" | "story_reply"
  mediaUrl?: string
  fileName?: string
  isMe?: boolean
  timestamp?: string
  evaluationData?: EvaluationData
  storyId?: string | null
  storyReply?: StoryReplyReference | null
}
