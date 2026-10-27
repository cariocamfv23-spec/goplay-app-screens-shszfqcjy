import {
  useState,
  useRef,
  useEffect,
  useCallback,
  Component,
  ReactNode,
  ErrorInfo,
} from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { tribes } from "@/lib/data"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import {
  Zap,
  Map as MapIcon,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  Compass,
  UserPlus,
  Film,
} from "lucide-react"
import { VideoCard, VideoData } from "@/components/move/VideoCard"
import { MoveFeedSkeleton } from "@/components/move/MoveFeedSkeleton"
import { Button } from "@/components/ui/button"
import { MoveCreateVideoModal } from "@/components/move/MoveCreateVideoModal"
import { feedService, PostItem } from "@/services/feed"
import { moderationService } from "@/services/moderation"
import { connectionService } from "@/services/connections"
import { useAuth } from "@/hooks/use-auth"
import { supabase } from "@/lib/supabase/client"

/**
 * ErrorBoundary local para isolar a falha de renderização de um card individual do MOVE,
 * impedindo que um card quebrado derrube o feed inteiro ou acione o ChunkLoadErrorBoundary global.
 */
interface VideoCardErrorBoundaryProps {
  children: ReactNode
  videoId?: string
}

interface VideoCardErrorBoundaryState {
  hasError: boolean
}

class VideoCardErrorBoundary extends Component<VideoCardErrorBoundaryProps, VideoCardErrorBoundaryState> {
  constructor(props: VideoCardErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): VideoCardErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(
      `[VideoCardErrorBoundary] Erro ao renderizar card ${this.props.videoId}:`,
      error,
      errorInfo,
    )
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full bg-zinc-950 flex flex-col items-center justify-center p-6 text-center text-zinc-400 gap-3">
          <AlertCircle className="h-8 w-8 text-amber-500" />
          <p className="text-xs max-w-xs">
            Não foi possível exibir este lance específico. Role para ver os
            demais.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * Maps a real PostItem from Supabase to VideoData expected by VideoCard.
 * Generates an appropriate sports thumbnail if the post does not provide one.
 * Tolerante a qualquer campo nulo ou indefinido.
 */
/**
 * Cache em memória por combinação de feedType e modalidade (activeTribe).
 * Permite navegação instantânea estilo TikTok / Instagram Reels ao trocar de abas
 * ou revisitar o MOVE (stale-while-revalidate silencioso).
 */
interface MoveCachedFeed {
  videos: VideoData[]
  hasMore: boolean
  timestamp: number
}

const moveFeedCache = new Map<string, MoveCachedFeed>()

function postItemToVideoData(
  post: PostItem,
  followedUserIds: Set<string>,
): VideoData | null {
  if (!post) return null

  // Resolve url do vídeo: prioriza videoUrl, fallback para primeiro media que seja vídeo ou URL direta
  const videoUrl =
    post.videoUrl ||
    (Array.isArray(post.media)
      ? post.media.find(
          (m) =>
            typeof m === "string" && /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(m),
        ) || post.media[0]
      : "") ||
    ""

  // Se não tem vídeo válido, pula o card
  if (!videoUrl || typeof videoUrl !== "string" || !videoUrl.trim()) {
    return null
  }

  // Infer sport/modality from author sport or content
  const authorSport = (post.user?.sport || "").toLowerCase()
  let modality = "futebol"

  if (authorSport.includes("basquete") || authorSport.includes("basket")) {
    modality = "basketball"
  } else if (authorSport.includes("surf")) {
    modality = "surf"
  } else if (authorSport.includes("skate")) {
    modality = "skate"
  } else if (
    authorSport.includes("crossfit") ||
    authorSport.includes("musculacao")
  ) {
    modality = "crossfit"
  } else if (
    authorSport.includes("volei") ||
    authorSport.includes("volleyball")
  ) {
    modality = "volleyball"
  } else if (authorSport.includes("futsal")) {
    modality = "futsal"
  } else if (authorSport.includes("bike") || authorSport.includes("ciclismo")) {
    modality = "bike"
  } else if (authorSport.includes("tenis") || authorSport.includes("tennis")) {
    modality = "tennis"
  } else if (
    authorSport.includes("corrida") ||
    authorSport.includes("running")
  ) {
    modality = "running"
  } else if (
    authorSport.includes("natacao") ||
    authorSport.includes("swimming")
  ) {
    modality = "swimming"
  } else if (
    authorSport.includes("boxe") ||
    authorSport.includes("luta") ||
    authorSport.includes("judo")
  ) {
    modality = "boxing"
  }

  // Determine thumbnail
  const imageMedia = Array.isArray(post.media)
    ? post.media.find(
        (m) =>
          typeof m === "string" && /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(m),
      )
    : null
  const thumbnail =
    imageMedia ||
    `https://img.usecurling.com/p/720/1280?q=sports%20${modality}&color=black&dpr=2`

  const authorId = post.user?.id || post.userId || ""
  const authorName = post.user?.name || "Atleta GoPlay"
  const authorAvatar =
    post.user?.avatar ||
    `https://img.usecurling.com/ppl/thumbnail?seed=${authorId.slice(0, 4) || "user"}`

  const contentStr = typeof post.content === "string" ? post.content : ""

  return {
    id: post.id,
    url: videoUrl,
    thumbnail,
    title: contentStr ? contentStr.slice(0, 80) : "Lance esportivo no GoPlay",
    description: contentStr && contentStr.length > 80 ? contentStr : "",
    likes: post.likesCount ?? 0,
    comments: post.commentsCount ?? 0,
    shares: 0,
    isLiked: Boolean(post.isLiked),
    user: {
      id: authorId,
      name: authorName,
      avatar: authorAvatar,
      isFollowing: followedUserIds.has(authorId),
    },
    music: post.musicLink
      ? {
          title: post.musicLink.title || "Trilha",
          artist: post.musicLink.artist || "GoPlay",
        }
      : null,
    modality,
  }
}

export default function Move() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()

  const [searchParams, setSearchParams] = useSearchParams()
  const targetPostId = searchParams.get("post")
  const targetFocus = searchParams.get("focus")

  const [activeIndex, setActiveIndex] = useState(0)
  // A aba padrão da feed inicial é SEMPRE "all" (Todos) para garantir descoberta global imediata
  const [activeTribe, setActiveTribe] = useState<string>("all")
  const [feedType, setFeedType] = useState<"foryou" | "following">("foryou")

  // Obtém dados já cacheados da combinação (feedType + tribe) para renderização instantânea (SWR)
  // Prioriza a chave atual, com fallback gracioso para 'foryou:all' se disponível
  const initialCacheKey = `${feedType}:${activeTribe}`
  const initialCached =
    moveFeedCache.get(initialCacheKey) ||
    (activeTribe === "all" ? moveFeedCache.get("foryou:all") : undefined)

  if (import.meta.env.DEV) {
    console.debug("[MOVE-DIAG:INIT]", {
      timestamp: Date.now(),
      initialCacheKey,
      hasInitialCached: Boolean(initialCached),
      initialCachedVideoCount: initialCached?.videos?.length ?? 0,
      activeTribe,
      feedType,
      userId: user?.id || null,
    })
  }

  const [videos, setVideos] = useState<VideoData[]>(() =>
    initialCached ? initialCached.videos : [],
  )
  // Se já há cache em memória, loading inicial é FALSE (stale-while-revalidate silencioso).
  // Se não há cache, loading é TRUE para renderizar o MoveFeedSkeleton sem bloquear o cabeçalho/abas.
  const [loading, setLoading] = useState<boolean>(
    () => !initialCached || initialCached.videos.length === 0,
  )
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false)
  const [loadingMore, setLoadingMore] = useState<boolean>(false)
  const [hasMore, setHasMore] = useState<boolean>(
    () => initialCached?.hasMore ?? false,
  )
  const [error, setError] = useState<string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  // Guarda quantidade de perfis que o usuário autenticado segue para diferenciar o estado vazio
  const [followingCount, setFollowingCount] = useState<number>(0)

  // Guarda id de post que deve abrir o sheet de comentários após ser posicionado
  const [commentFocusPostId, setCommentFocusPostId] = useState<string | null>(
    null,
  )

  // Ref para garantir que o deep link seja consumido e processado APENAS UMA VEZ por post id
  const processedTargetPostRef = useRef<string | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const followedSetRef = useRef<Set<string>>(new Set())

  // Diagnóstico de montagem e desmontagem do componente Move (apenas em DEV)
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.debug("[MOVE-DIAG:MOUNT]", {
        timestamp: Date.now(),
        currentVideosCount: videosLengthRef.current,
      })
    }

    return () => {
      if (import.meta.env.DEV) {
        console.debug("[MOVE-DIAG:UNMOUNT]", {
          timestamp: Date.now(),
          lastVideosCount: videosLengthRef.current,
        })
      }
    }
  }, [])

  // Carrega lista de usuários seguidos pelo viewer atual
  const loadFollowedUsers = useCallback(async () => {
    if (!user?.id) {
      followedSetRef.current = new Set()
      setFollowingCount(0)
      if (import.meta.env.DEV) {
        console.debug("[MOVE-DIAG:FOLLOWED_USERS:EMPTY_AUTH]")
      }
      return new Set<string>()
    }
    try {
      const followingList = await connectionService.getFollowing(user.id)
      const followedSet = new Set(followingList.map((f) => f.id))
      followedSetRef.current = followedSet
      setFollowingCount(followedSet.size)
      if (import.meta.env.DEV) {
        console.debug("[MOVE-DIAG:FOLLOWED_USERS:LOADED]", {
          count: followedSet.size,
        })
      }
      return followedSet
    } catch (fErr) {
      if (import.meta.env.DEV) {
        console.debug("[MOVE-DIAG:FOLLOWED_USERS:ERROR]", fErr)
      }
      setFollowingCount(0)
      return new Set<string>()
    }
  }, [user?.id])

  // Ref para rastrear quantidade atual de vídeos para evitar re-criação desnecessária de fetchVideos
  const videosLengthRef = useRef(0)
  videosLengthRef.current = videos.length

  // Ref para indicar se a busca atual é revalidação silenciosa em segundo plano
  const isSilentRevalidationRef = useRef<boolean>(false)
  // Ref para rastrear a requisição mais recente e evitar race conditions entre trocas de abas/filtros
  const requestSeqRef = useRef<number>(0)

  // Busca publicações com vídeo reais do Supabase com estratégia Stale-While-Revalidate
  const fetchVideos = useCallback(
    async (isLoadMore = false) => {
      const cacheKey = `${feedType}:${activeTribe}`
      const cachedAtStart = moveFeedCache.get(cacheKey)
      const hasCachedVideos = Boolean(
        cachedAtStart?.videos && cachedAtStart.videos.length > 0,
      )
      const isRevalidation = !isLoadMore && hasCachedVideos
      isSilentRevalidationRef.current = isRevalidation

      const currentSeq = ++requestSeqRef.current

      if (import.meta.env.DEV) {
        console.debug("[MOVE-DIAG:QUERY_START]", {
          seq: currentSeq,
          cacheKey,
          isLoadMore,
          hasCachedVideos,
          cachedVideosCount: cachedAtStart?.videos?.length ?? 0,
          currentVideosCount: videosLengthRef.current,
          feedType,
          activeTribe,
          userId: user?.id || null,
        })
      }

      try {
        if (!isLoadMore) {
          if (hasCachedVideos && cachedAtStart) {
            // Já temos cache: exibe dados cacheados imediatamente sem bloquear e revalida ao fundo
            if (import.meta.env.DEV) {
              console.debug("[MOVE-DIAG:APPLY_CACHE_SYNC]", {
                seq: currentSeq,
                count: cachedAtStart.videos.length,
              })
            }
            setVideos(cachedAtStart.videos)
            setHasMore(cachedAtStart.hasMore)
            setLoading(false)
            setIsRevalidating(true)
          } else {
            // Sem cache: exibe o skeleton imediatamente e aguarda a primeira carga
            if (import.meta.env.DEV) {
              console.debug("[MOVE-DIAG:NO_CACHE_SET_LOADING_TRUE]", {
                seq: currentSeq,
              })
            }
            setLoading(true)
            setIsRevalidating(false)
          }
          setError(null)
        } else {
          setLoadingMore(true)
        }

        const [followedSet, blockedSet] = await Promise.all([
          loadFollowedUsers(),
          user?.id
            ? moderationService.getBlockedUserIds(user.id)
            : Promise.resolve(new Set<string>()),
        ])

        // Se uma nova busca iniciou durante o await acima, ignora este fluxo
        if (currentSeq !== requestSeqRef.current) {
          if (import.meta.env.DEV) {
            console.debug("[MOVE-DIAG:QUERY_CANCELLED_STALE_AWAIT]", {
              currentSeq,
              activeSeq: requestSeqRef.current,
            })
          }
          return
        }

        const currentOffset = isLoadMore ? videosLengthRef.current : 0
        const sportParam = activeTribe === "all" ? null : activeTribe

        if (import.meta.env.DEV) {
          console.debug("[MOVE-DIAG:SUPABASE_FETCH_CALL]", {
            seq: currentSeq,
            sportParam,
            followingOnly: feedType === "following",
            offset: currentOffset,
            currentUserId: user?.id || null,
          })
        }

        const res = await feedService.getVideoPosts({
          currentUserId: user?.id || null,
          sport: sportParam,
          followingOnly: feedType === "following",
          limit: 10,
          offset: currentOffset,
          blockedUserIds: blockedSet,
          includeDemo: true,
        })

        // Se outra busca foi disparada enquanto aguardávamos o Supabase, descarta resposta obsoleta
        if (currentSeq !== requestSeqRef.current) {
          if (import.meta.env.DEV) {
            console.debug("[MOVE-DIAG:QUERY_CANCELLED_STALE_POSTS]", {
              currentSeq,
              activeSeq: requestSeqRef.current,
            })
          }
          return
        }

        if (res.error) {
          if (import.meta.env.DEV) {
            console.debug("[MOVE-DIAG:SUPABASE_RES_ERROR]", {
              seq: currentSeq,
              error: res.error,
            })
          }
          throw res.error
        }

        const rawDataCount = res.data?.length ?? 0
        const mappedVideos = (res.data || [])
          .map((p) => postItemToVideoData(p, followedSet))
          .filter((v): v is VideoData => v !== null && Boolean(v.url))

        if (import.meta.env.DEV) {
          console.debug("[MOVE-DIAG:QUERY_FINISH]", {
            seq: currentSeq,
            rawDataCount,
            mappedCount: mappedVideos.length,
            hasMore: res.hasMore,
          })
        }

        setHasMore(res.hasMore)
        if (isLoadMore) {
          setVideos((prev) => {
            const existingIds = new Set(prev.map((v) => v.id))
            const newOnes = mappedVideos.filter(
              (v) => v && v.id && !existingIds.has(v.id),
            )
            const updated = [...prev, ...newOnes]
            // Atualiza cache com a lista acumulada
            moveFeedCache.set(cacheKey, {
              videos: updated,
              hasMore: res.hasMore,
              timestamp: Date.now(),
            })
            if (import.meta.env.DEV) {
              console.debug("[MOVE-DIAG:SET_VIDEOS_LOADMORE]", {
                seq: currentSeq,
                prevCount: prev.length,
                newCount: updated.length,
              })
            }
            return updated
          })
        } else {
          // Revalidação em segundo plano ou carga inicial:
          // Regra de ouro da SWR resiliente: se a resposta do servidor vier vazia
          // MAS já tínhamos vídeos pré-existentes no cache/estado, PRESERVA o feed existente
          // para nunca apagar a tela do usuário por glitch temporário de rede ou paginação.
          setVideos((prev) => {
            if (mappedVideos.length === 0 && prev.length > 0) {
              console.warn(
                `[Move] Resposta vazia na revalidação de ${cacheKey}; preservando ${prev.length} vídeos existentes.`,
              )
              if (import.meta.env.DEV) {
                console.debug("[MOVE-DIAG:SET_VIDEOS_PRESERVE_EXISTING]", {
                  seq: currentSeq,
                  preservedCount: prev.length,
                })
              }
              return prev
            }
            if (import.meta.env.DEV) {
              console.debug("[MOVE-DIAG:SET_VIDEOS_REPLACE]", {
                seq: currentSeq,
                prevCount: prev.length,
                nextCount: mappedVideos.length,
              })
            }
            return mappedVideos
          })

          // Só atualiza o cache se a resposta tiver vídeos válidos OU se realmente não havia nada antes
          if (mappedVideos.length > 0 || !hasCachedVideos) {
            moveFeedCache.set(cacheKey, {
              videos:
                mappedVideos.length > 0
                  ? mappedVideos
                  : cachedAtStart?.videos || [],
              hasMore: res.hasMore,
              timestamp: Date.now(),
            })
            if (import.meta.env.DEV) {
              console.debug("[MOVE-DIAG:CACHE_UPDATED]", {
                key: cacheKey,
                count:
                  mappedVideos.length > 0
                    ? mappedVideos.length
                    : (cachedAtStart?.videos?.length ?? 0),
              })
            }
          }

          // Se for primeira carga bem-sucedida (sem cache prévio), garante scroll no topo
          if (!isSilentRevalidationRef.current && containerRef.current) {
            containerRef.current.scrollTop = 0
          }
        }
      } catch (err: any) {
        // Se uma nova busca iniciou, não sobrescreve nada
        if (currentSeq !== requestSeqRef.current) return

        console.error("[Move] Erro ao carregar vídeos:", err)
        if (import.meta.env.DEV) {
          console.debug("[MOVE-DIAG:QUERY_ERROR]", {
            seq: currentSeq,
            err: String(err),
          })
        }
        // Se já temos vídeos renderizados via cache ou estado, PRESERVA a interface sem tela de erro total
        const cached = moveFeedCache.get(cacheKey)
        const hasVisibleVideos =
          (cached && cached.videos.length > 0) || videosLengthRef.current > 0
        if (!hasVisibleVideos) {
          setError(
            err?.message ||
              "Não foi possível carregar os vídeos do MOVE. Verifique sua conexão.",
          )
        }
      } finally {
        if (currentSeq === requestSeqRef.current) {
          if (import.meta.env.DEV) {
            console.debug("[MOVE-DIAG:FINALLY]", {
              seq: currentSeq,
              finalVideosCount: videosLengthRef.current,
            })
          }
          setLoading(false)
          setLoadingMore(false)
          setIsRevalidating(false)
        }
      }
    },
    [user?.id, activeTribe, feedType, loadFollowedUsers],
  )

  // Diagnóstico de mudanças de filtro/feedType/auth (apenas DEV)
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.debug("[MOVE-DIAG:FILTER_OR_AUTH_CHANGE]", {
        feedType,
        activeTribe,
        userId: user?.id || null,
        videosCount: videos.length,
        loading,
      })
    }
  }, [feedType, activeTribe, user?.id, videos.length, loading])

  // Dispara busca inicial e ao alternar filtro de esporte ou modo Para Você/Seguindo
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.debug("[MOVE-DIAG:TRIGGER_FETCH_EFFECT]")
    }
    fetchVideos(false)
  }, [fetchVideos])

  // Processa deep-link de notificação push (/move?post=<post_id>&focus=comment ou /move?post=<post_id>)
  // Localiza o post no feed atual ou busca individualmente se estiver fora da 1ª página.
  // Protegido por ref para rodar estritamente 1 vez por id solicitado e evitar loop de render.
  // Funciona perfeitamente tanto com feed em cache imediato quanto em primeiro carregamento (após loading).
  useEffect(() => {
    if (!targetPostId || loading) return

    // Se já processamos este postId específico, não roda novamente
    if (processedTargetPostRef.current === targetPostId) return
    processedTargetPostRef.current = targetPostId

    const requestedPostId = targetPostId
    const shouldFocusComment = targetFocus === "comment"

    let isCancelled = false

    const locateAndPositionPost = async () => {
      try {
        // 1. Procura se o post já está na lista atual de vídeos
        const existingIndex = videos.findIndex((v) => v.id === requestedPostId)

        if (existingIndex !== -1) {
          setActiveIndex(existingIndex)
          if (containerRef.current) {
            const clientHeight = containerRef.current.clientHeight
            containerRef.current.scrollTo({
              top: existingIndex * clientHeight,
              behavior: "smooth",
            })
          }
          if (shouldFocusComment) {
            setCommentFocusPostId(requestedPostId)
          }
        } else {
          // 2. O post não está na 1ª página do feed: busca diretamente no serviço de posts
          const res = await feedService.getPostById(
            requestedPostId,
            user?.id || null,
          )

          if (isCancelled) return

          if (res.data) {
            const singleVideo = postItemToVideoData(
              res.data,
              followedSetRef.current,
            )

            if (singleVideo && singleVideo.url) {
              // Insere o post no topo do feed para o usuário visualizá-lo imediatamente
              setVideos((prev) => {
                const filtered = prev.filter((v) => v.id !== singleVideo.id)
                return [singleVideo, ...filtered]
              })
              setActiveIndex(0)
              if (containerRef.current) {
                containerRef.current.scrollTop = 0
              }
              if (shouldFocusComment) {
                setCommentFocusPostId(singleVideo.id)
              }
            }
          }
        }
      } catch (deepLinkErr) {
        console.warn("[Move] Erro ao carregar post por deep-link:", deepLinkErr)
      } finally {
        // Limpa os search params da URL sem disparar reload de página nem push no histórico
        if (!isCancelled) {
          setSearchParams(
            (prev) => {
              const updated = new URLSearchParams(prev)
              updated.delete("post")
              updated.delete("focus")
              return updated
            },
            { replace: true },
          )
        }
      }
    }

    locateAndPositionPost()

    return () => {
      isCancelled = true
    }
  }, [targetPostId, targetFocus, loading, videos, user?.id, setSearchParams])

  // Ref para fetchVideos estável dentro dos listeners do Realtime sem recriar o canal
  const fetchVideosRef = useRef(fetchVideos)
  fetchVideosRef.current = fetchVideos

  // Escuta novos posts de vídeo em tempo real (Supabase Realtime) para refletir no feed
  useEffect(() => {
    let channel: any = null
    try {
      channel = supabase
        .channel("public:posts:move_feed")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "posts" },
          async (payload) => {
            try {
              const newPost = payload?.new as any
              if (
                !newPost ||
                (!newPost.video_url && newPost.post_type !== "video")
              ) {
                return
              }
              // Recarrega lista sutilmente para incluir o novo vídeo publicado
              fetchVideosRef.current(false)
            } catch (eventErr) {
              console.warn(
                "[Move] Erro ao processar evento realtime INSERT:",
                eventErr,
              )
            }
          },
        )
        .on(
          "postgres_changes",
          { event: "DELETE", schema: "public", table: "posts" },
          (payload) => {
            try {
              const oldPost = payload?.old as any
              if (oldPost?.id) {
                setVideos((prev) => prev.filter((v) => v.id !== oldPost.id))
              }
            } catch (eventErr) {
              console.warn(
                "[Move] Erro ao processar evento realtime DELETE:",
                eventErr,
              )
            }
          },
        )
        .subscribe()
    } catch (realtimeErr) {
      console.warn("[Move] Erro ao subscrever canal realtime:", realtimeErr)
    }

    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel)
        } catch {
          // ignore
        }
      }
    }
  }, [])

  // Callback estável disparado quando o usuário segue/deixa de seguir alguém diretamente pelo card
  const handleFollowChange = useCallback(
    (authorId: string, isFollowing: boolean) => {
      if (!authorId) return
      if (isFollowing) {
        followedSetRef.current.add(authorId)
      } else {
        followedSetRef.current.delete(authorId)
      }
      setFollowingCount(followedSetRef.current.size)
      // Atualiza o estado isFollowing nos cards renderizados e no cache
      setVideos((prev) => {
        const updated = prev.map((v) =>
          v.user?.id === authorId
            ? { ...v, user: { ...v.user, isFollowing } }
            : v,
        )
        const cacheKey = `${feedType}:${activeTribe}`
        const existing = moveFeedCache.get(cacheKey)
        if (existing) {
          moveFeedCache.set(cacheKey, {
            ...existing,
            videos: updated,
          })
        }
        return updated
      })
    },
    [feedType, activeTribe],
  )

  // Callbacks para manter os contadores sincronizados no array de vídeos do MOVE
  // Guarda de valor para evitar mutação redundante do array se nada tiver mudado
  const handleLikeChange = useCallback(
    (videoId: string, isLiked: boolean, likesCount: number) => {
      setVideos((prev) => {
        const target = prev.find((v) => v.id === videoId)
        if (
          !target ||
          (target.isLiked === isLiked && target.likes === likesCount)
        ) {
          return prev
        }
        const updated = prev.map((v) =>
          v.id === videoId ? { ...v, isLiked, likes: likesCount } : v,
        )
        const cacheKey = `${feedType}:${activeTribe}`
        const existing = moveFeedCache.get(cacheKey)
        if (existing) {
          moveFeedCache.set(cacheKey, {
            ...existing,
            videos: updated,
          })
        }
        return updated
      })
    },
    [feedType, activeTribe],
  )

  const handleCommentsCountChange = useCallback(
    (videoId: string, commentsCount: number) => {
      setVideos((prev) => {
        const target = prev.find((v) => v.id === videoId)
        if (!target || target.comments === commentsCount) {
          return prev
        }
        const updated = prev.map((v) =>
          v.id === videoId ? { ...v, comments: commentsCount } : v,
        )
        const cacheKey = `${feedType}:${activeTribe}`
        const existing = moveFeedCache.get(cacheKey)
        if (existing) {
          moveFeedCache.set(cacheKey, {
            ...existing,
            videos: updated,
          })
        }
        return updated
      })
    },
    [feedType, activeTribe],
  )

  // Callback chamado quando um novo vídeo é publicado com sucesso via MoveCreateVideoModal
  const handleVideoPublished = useCallback(
    (newPost: PostItem) => {
      // Converte o post recém-criado em VideoData
      const newVideo = postItemToVideoData(newPost, followedSetRef.current)
      if (!newVideo) return

      // Adiciona no topo da lista imediatamente e atualiza o cache em memória
      setVideos((prev) => {
        const withoutDup = prev.filter((v) => v.id !== newVideo.id)
        const updated = [newVideo, ...withoutDup]
        const cacheKey = `${feedType}:${activeTribe}`
        const existing = moveFeedCache.get(cacheKey)
        moveFeedCache.set(cacheKey, {
          videos: updated,
          hasMore: existing?.hasMore ?? false,
          timestamp: Date.now(),
        })
        return updated
      })
      // Volta ao topo para visualizar o vídeo recém-publicado
      setActiveIndex(0)
      if (containerRef.current) {
        containerRef.current.scrollTop = 0
      }
    },
    [feedType, activeTribe],
  )

  // Tratamento da rolagem vertical para identificar o vídeo ativo e carregar mais vídeos
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget
    const index = Math.round(container.scrollTop / container.clientHeight)
    if (index !== activeIndex) {
      setActiveIndex(index)
    }

    // Paginação: se o usuário estiver próximo ao fim e houver mais itens
    const isNearBottom =
      container.scrollTop + container.clientHeight >=
      container.scrollHeight - container.clientHeight * 1.5

    if (isNearBottom && hasMore && !loading && !loadingMore) {
      fetchVideos(true)
    }
  }

  const handleTribeChange = (tribeId: string) => {
    if (tribeId === activeTribe && feedType === "foryou") return

    // SWR otimista ao trocar de tribo:
    // Se há cache, exibe imediatamente; se não há, NÃO zera de forma destrutiva
    // antes de saber se virão dados novos, apenas sinaliza loading para o skeleton suave.
    const nextKey = `foryou:${tribeId}`
    const cached = moveFeedCache.get(nextKey)
    if (cached && cached.videos.length > 0) {
      setVideos(cached.videos)
      setHasMore(cached.hasMore)
      setLoading(false)
    } else {
      setVideos([])
      setLoading(true)
    }

    setActiveTribe(tribeId)
    setFeedType("foryou")
    setActiveIndex(0)
    if (containerRef.current) {
      containerRef.current.scrollTop = 0
    }
  }

  const handleFeedTypeChange = (type: "foryou" | "following") => {
    if (type === feedType) return

    // SWR otimista ao alternar Para você / Seguindo
    const nextKey = `${type}:${activeTribe}`
    const cached = moveFeedCache.get(nextKey)
    if (cached && cached.videos.length > 0) {
      setVideos(cached.videos)
      setHasMore(cached.hasMore)
      setLoading(false)
    } else {
      setVideos([])
      setLoading(true)
    }

    setFeedType(type)
    setActiveIndex(0)
    if (containerRef.current) {
      containerRef.current.scrollTop = 0
    }
  }

  return (
    <div className="h-full w-full bg-black relative">
      {/* Header / Tribes Filter Bar */}
      <div className="absolute top-4 left-0 right-0 z-30 flex flex-col items-center pointer-events-none">
        {/* Feed Type Toggles */}
        <div className="flex items-center justify-between w-full px-4 mb-3 pointer-events-auto">
          <div className="w-20 sm:w-24"></div> {/* Spacer for centering */}
          {/* Tabs Pill Roxo Serenity + Dourado Soft */}
          <div className="inline-flex items-center p-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 shadow-2xl shadow-purple-950/40">
            <button
              type="button"
              onClick={() => handleFeedTypeChange("foryou")}
              className={cn(
                "px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-300 select-none",
                feedType === "foryou"
                  ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 text-white shadow-md shadow-purple-900/50 border border-amber-300/40 scale-105"
                  : "text-zinc-300/80 hover:text-white hover:bg-white/5",
              )}
              aria-pressed={feedType === "foryou"}
            >
              Para você
            </button>
            <button
              type="button"
              onClick={() => handleFeedTypeChange("following")}
              className={cn(
                "px-3.5 py-1 rounded-full text-xs font-bold transition-all duration-300 select-none",
                feedType === "following"
                  ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 text-white shadow-md shadow-purple-900/50 border border-amber-300/40 scale-105"
                  : "text-zinc-300/80 hover:text-white hover:bg-white/5",
              )}
              aria-pressed={feedType === "following"}
            >
              Seguindo
            </button>
          </div>
          {/* Ações do Topo Direito (Publicar Vídeo e Mapa Kids) */}
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="w-auto h-8 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold text-[10px] px-3 gap-1 shadow-lg shadow-purple-950/60 border border-amber-400/40 animate-in fade-in transition-all active:scale-95"
              title="Publicar novo vídeo no MOVE"
            >
              <Plus className="h-3.5 w-3.5 text-amber-300 stroke-[3]" />
              <span className="hidden xs:inline">Publicar</span>
              <span className="text-amber-200">Vídeo</span>
            </Button>

            {/* Kids Map Integration */}
            <Button
              size="sm"
              onClick={() => navigate("/move/kids-map")}
              className="w-auto h-8 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 border border-white/20 hover:opacity-90 text-white shadow-lg text-[10px] font-bold px-2.5 gap-1"
              title="Mapeamento para recreação de crianças"
            >
              <MapIcon className="h-3 w-3" />
              <span className="hidden sm:inline">Mapa</span> Kids
            </Button>
          </div>
        </div>

        {/* Tribes Scroll - Only visible in For You mode */}
        <div
          className={cn(
            "w-full transition-all duration-300 overflow-hidden pointer-events-auto",
            feedType === "following"
              ? "max-h-0 opacity-0 pointer-events-none"
              : "max-h-16 opacity-100",
          )}
        >
          <ScrollArea className="w-full whitespace-nowrap px-4 mask-gradient">
            <div className="flex w-max space-x-3 px-4 pb-2">
              {tribes.map((tribe) => (
                <button
                  key={tribe.id}
                  onClick={() => handleTribeChange(tribe.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 backdrop-blur-md border border-transparent",
                    activeTribe === tribe.id
                      ? "bg-primary text-white border-primary/50 shadow-[0_0_10px_rgba(var(--primary),0.4)]"
                      : "bg-black/30 text-white hover:bg-black/50 border-white/10",
                  )}
                >
                  {"image" in tribe && tribe.image ? (
                    <img
                      src={tribe.image as string}
                      alt={tribe.label}
                      className="h-3 w-3 object-contain"
                    />
                  ) : (
                    <tribe.icon
                      className={cn(
                        "h-3 w-3",
                        activeTribe === tribe.id ? "fill-current" : "",
                      )}
                    />
                  )}
                  {tribe.label}
                </button>
              ))}
            </div>
            <ScrollBar orientation="horizontal" className="hidden" />
          </ScrollArea>
        </div>
      </div>

      {/* Video Feed Container */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar relative"
        onScroll={handleScroll}
      >
        {(() => {
          if (import.meta.env.DEV) {
            console.debug("[MOVE-DIAG:RENDER_BRANCH]", {
              loading,
              error: Boolean(error),
              videosLength: videos.length,
              feedType,
              followingCount,
              activeTribe,
            })
          }
          return null
        })()}
        {loading ? (
          /* Substitui o loader de tela cheia bloqueante por Skeleton discreto nas cores da marca (Roxo/Dourado) */
          <div className="h-full w-full animate-in fade-in duration-200">
            <MoveFeedSkeleton />
          </div>
        ) : error ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-white p-6 text-center bg-zinc-950">
            <div className="bg-red-500/10 p-4 rounded-full mb-4 border border-red-500/20">
              <AlertCircle className="h-8 w-8 text-red-400" />
            </div>
            <h3 className="text-xl font-bold mb-2">Erro ao carregar</h3>
            <p className="text-zinc-400 text-sm max-w-xs mx-auto mb-6">
              {error}
            </p>
            <Button
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 gap-2"
              onClick={() => fetchVideos(false)}
            >
              <RefreshCw className="h-4 w-4" />
              Tentar novamente
            </Button>
          </div>
        ) : videos.length > 0 ? (
          <>
            {videos.map((video, index) => (
              <div
                key={video.id}
                className="h-full w-full snap-start snap-always relative shrink-0"
              >
                <VideoCardErrorBoundary videoId={video.id}>
                  <VideoCard
                    video={video}
                    isActive={index === activeIndex}
                    shouldPreload={Math.abs(index - activeIndex) <= 1}
                    initialShowComments={
                      commentFocusPostId === video.id && index === activeIndex
                    }
                    onLikeChange={handleLikeChange}
                    onCommentsCountChange={handleCommentsCountChange}
                    onFollowChange={handleFollowChange}
                  />
                </VideoCardErrorBoundary>
              </div>
            ))}
            {loadingMore && (
              <div className="h-20 w-full flex items-center justify-center text-white bg-zinc-950">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
              </div>
            )}
          </>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-white p-6 text-center bg-zinc-950">
            {feedType === "following" && followingCount === 0 ? (
              // Estado 4a: Usuário não segue ninguém ainda
              <div className="max-w-sm mx-auto flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                <div className="relative p-5 rounded-full bg-gradient-to-br from-purple-600/20 via-indigo-600/20 to-amber-500/20 border border-purple-500/30 mb-5 shadow-xl shadow-purple-950/40">
                  <UserPlus className="h-10 w-10 text-amber-300" />
                  <div className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-purple-500 border-2 border-zinc-950 animate-pulse" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">
                  Você ainda não segue ninguém
                </h3>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6">
                  Siga atletas, clubes e perfis esportivos para acompanhar os
                  lances em vídeo de quem você escolher na aba Seguindo.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <Button
                    onClick={() => navigate("/explore")}
                    className="bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold text-xs px-5 shadow-lg shadow-purple-950/60 border border-amber-300/40 gap-2"
                  >
                    <Compass className="h-4 w-4 text-amber-200" />
                    Explorar atletas
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleFeedTypeChange("foryou")}
                    className="border-white/20 text-white hover:bg-white/10 text-xs px-5"
                  >
                    Ver Para Você
                  </Button>
                </div>
              </div>
            ) : feedType === "following" ? (
              // Estado 4b: Usuário segue perfis, mas eles não postaram vídeos ainda
              <div className="max-w-sm mx-auto flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                <div className="p-5 rounded-full bg-zinc-900/80 border border-white/10 mb-5 shadow-xl">
                  <Film className="h-10 w-10 text-purple-400" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">
                  Nenhum vídeo novo dos seus seguidos
                </h3>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6">
                  Os perfis que você segue ainda não publicaram lances no MOVE.
                  Descubra novos talentos no feed geral ou explore novos
                  atletas!
                </p>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <Button
                    onClick={() => handleFeedTypeChange("foryou")}
                    className="bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold text-xs px-5 shadow-lg shadow-purple-950/60 border border-amber-300/40"
                  >
                    Voltar para "Para Você"
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/explore")}
                    className="border-white/20 text-white hover:bg-white/10 text-xs px-5 gap-1.5"
                  >
                    <Compass className="h-3.5 w-3.5 text-zinc-300" />
                    Explorar mais perfis
                  </Button>
                </div>
              </div>
            ) : (
              // Estado Para Você sem vídeos
              <div className="max-w-sm mx-auto flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                <div className="bg-zinc-900 p-5 rounded-full mb-5 border border-white/10">
                  <Zap className="h-10 w-10 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">
                  Sem vídeos no momento
                </h3>
                <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed mb-6">
                  {activeTribe !== "all"
                    ? "Nenhum vídeo encontrado para a modalidade selecionada. Tente outro esporte ou veja todos os lances!"
                    : "Ainda não existem vídeos publicados no GoPlay. Seja o primeiro a publicar um lance no feed!"}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  {activeTribe !== "all" && (
                    <Button
                      variant="outline"
                      className="border-white/20 text-white hover:bg-white/10 text-xs px-5"
                      onClick={() => handleTribeChange("all")}
                    >
                      Ver todos os esportes
                    </Button>
                  )}
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold text-xs px-5 shadow-lg shadow-purple-950/60 border border-amber-300/40 gap-1.5"
                  >
                    <Plus className="h-4 w-4 text-amber-200" />
                    Publicar vídeo
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Botão Flutuante (FAB) de Publicação no MOVE - Padrão Visual Serenity (roxo) + Soft Gold */}
      <div className="fixed bottom-24 right-4 z-40 pointer-events-auto">
        <Button
          size="icon"
          onClick={() => setIsCreateModalOpen(true)}
          className="h-14 w-14 rounded-full shadow-2xl bg-gradient-to-tr from-purple-600 via-purple-700 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white border-2 border-amber-300/60 shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all duration-300 hover:scale-105 active:scale-95 group"
          title="Gravar ou selecionar vídeo para o MOVE"
          aria-label="Publicar vídeo no MOVE"
        >
          <div className="relative flex items-center justify-center">
            <Plus className="h-7 w-7 text-white stroke-[2.5] transition-transform duration-300 group-hover:rotate-90" />
            <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-400 border-2 border-black animate-ping" />
          </div>
        </Button>
      </div>

      {/* Modal de Publicação Direta do MOVE */}
      <MoveCreateVideoModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        onVideoPublished={handleVideoPublished}
      />
    </div>
  )
}
