import type { PostItem } from "@/services/feed"

export type MotionGalleryPost = PostItem

export interface MotionGalleryAthlete {
  id?: string
  name: string
  avatar?: string | null
  sport?: string
  position?: string
}

export interface MotionGalleryProps {
  athlete: MotionGalleryAthlete
  posts: PostItem[]
  onSelectPost: (post: any) => void
  className?: string
  isMe?: boolean
}

export interface MotionGallerySideItem {
  post: PostItem
  idx: number
}

export interface DistributedMotionGalleryPosts {
  leftCol: MotionGallerySideItem[]
  rightCol: MotionGallerySideItem[]
  bottomStrip: PostItem[]
  totalCount: number
}

/**
 * Distribui as publicações entre colunas laterais e tira inferior.
 */
export function distributeMotionGalleryPosts(
  posts: PostItem[],
): DistributedMotionGalleryPosts {
  const visualPosts = posts.filter(
    (p) =>
      (p.media && p.media.length > 0) ||
      p.videoUrl ||
      p.type === "image" ||
      p.type === "video",
  )
  const target = visualPosts.length > 0 ? visualPosts : posts

  if (target.length === 0) {
    return {
      leftCol: [],
      rightCol: [],
      bottomStrip: [],
      totalCount: 0,
    }
  }

  const leftCol: MotionGallerySideItem[] = []
  const rightCol: MotionGallerySideItem[] = []

  target.forEach((post, i) => {
    if (i % 2 === 0) {
      if (leftCol.length < 3) leftCol.push({ post, idx: i })
    } else {
      if (rightCol.length < 3) rightCol.push({ post, idx: i })
    }
  })

  return {
    leftCol,
    rightCol,
    bottomStrip: target,
    totalCount: target.length,
  }
}

/**
 * Normaliza qualquer post (PostItem do feedService ou post do feed) para a estrutura
 * esperada pelo PostDetailDialog e componentes do GoPlay.
 */
export function formatPostForViewer(post: PostItem) {
  return {
    id: post.id,
    type: post.type || "text",
    user: {
      id: post.user?.id || "",
      name: post.user?.name || "Usuário Goplay",
      avatar: post.user?.avatar || "",
      type: post.user?.type || "Atleta",
      sport: post.user?.sport,
    },
    content: post.content,
    media: post.media,
    image: post.media?.[0],
    videoUrl: post.videoUrl,
    audioUrl: post.audioUrl,
    musicLink: post.musicLink,
    mentions: post.mentions,
    likes: post.likesCount,
    comments: post.commentsCount,
    shares: 0,
    applauds: 0,
    supports: 0,
    time: post.timeAgo,
    liked: post.isLiked,
  }
}

/**
 * Retorna um ícone / emoji representativo para a modalidade do atleta.
 */
export function getSportAuraIcon(sport?: string): string {
  const s = (sport || "").toLowerCase()
  if (s.includes("fut") || s.includes("soccer")) return "⚽"
  if (s.includes("basq") || s.includes("basket")) return "🏀"
  if (s.includes("vôl") || s.includes("volley")) return "🏐"
  if (s.includes("tênis") || s.includes("tennis")) return "🎾"
  if (s.includes("nata") || s.includes("swim")) return "🏊"
  if (s.includes("surf")) return "🏄"
  if (s.includes("skate")) return "🛹"
  if (
    s.includes("jiu") ||
    s.includes("bjj") ||
    s.includes("luta") ||
    s.includes("judo")
  )
    return "🥋"
  if (s.includes("box") || s.includes("mma")) return "🥊"
  if (s.includes("corr") || s.includes("run") || s.includes("atlet"))
    return "🏃"
  if (s.includes("bike") || s.includes("cicl")) return "🚴"
  if (s.includes("musc") || s.includes("cross") || s.includes("fit")) return "🏋️"
  return "⚡"
}
