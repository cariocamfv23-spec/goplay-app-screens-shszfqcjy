import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Plus, Radio } from "lucide-react"
import { cn } from "@/lib/utils"
import { mockCurrentUser } from "@/lib/data"
import React, { useState, useEffect, useCallback, useRef } from "react"
import { SportSeparator3D } from "@/components/SportSeparator3D"
import { LiveStoryModal } from "@/components/LiveStoryModal"
import { StoryViewerModal, type StoryItem } from "@/components/StoryViewerModal"
import { CreateStoryDialog } from "@/components/stories/CreateStoryDialog"
import { MotionRings } from "@/components/profile/MotionRings"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"
import { storiesService, type StoryRailItem } from "@/services/stories"
import {
  getActiveLiveStreams,
  syncRecentLiveStreams,
  type LiveStreamWithOrganizer,
} from "@/services/live-stream"

export function StoriesRail() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [liveStoryOpen, setLiveStoryOpen] = useState(false)
  const [selectedStream, setSelectedStream] =
    useState<LiveStreamWithOrganizer | null>(null)
  const [isOfficialChannel, setIsOfficialChannel] = useState(false)
  const [activeLives, setActiveLives] = useState<LiveStreamWithOrganizer[]>([])

  // Estado real de Stories do Supabase
  const [railItems, setRailItems] = useState<StoryRailItem[]>([])
  const [resolvedStories, setResolvedStories] = useState<StoryItem[]>([])
  const [loadingStories, setLoadingStories] = useState(true)
  const [storyViewerOpen, setStoryViewerOpen] = useState(false)
  const [activeStoryIndex, setActiveStoryIndex] = useState(0)
  const [createStoryOpen, setCreateStoryOpen] = useState(false)
  const [railVersion, setRailVersion] = useState(0)
  const handledStoryParamRef = useRef<string | null>(null)

  // Carrega stories reais do Supabase
  const loadStories = useCallback(async () => {
    setLoadingStories(true)
    const { data } = await storiesService.getRailStories(user?.id)

    // Ordenação: não assistidos primeiro, depois assistidos; dentro de cada grupo por data desc
    const sorted = [...data].sort((a, b) => {
      if (a.viewed === b.viewed) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
      return a.viewed ? 1 : -1
    })

    setRailItems(sorted)

    // Converte para o formato de StoryItem (usando thumbUrl como preview imediato)
    const items: StoryItem[] = sorted.map((s) => ({
      id: s.id,
      user: {
        id: s.userId,
        name: s.name,
        avatar: s.avatar || "",
        sport: s.sport || "Futebol",
      },
      image: s.thumbUrl || s.mediaUrl || "",
      mediaType: s.mediaType,
      viewed: s.viewed,
      caption: s.caption || undefined,
      timeAgo: s.timeAgo,
      elements: s.elements ?? null,
    }))
    setResolvedStories(items)
    setLoadingStories(false)
  }, [user?.id])

  useEffect(() => {
    loadStories()
  }, [loadStories, railVersion])

  const refreshStories = () => setRailVersion((v) => v + 1)

  useEffect(() => {
    let isMounted = true

    const syncAndFetch = async () => {
      try {
        await syncRecentLiveStreams()
      } catch {
        // non-blocking
      }
      const lives = await getActiveLiveStreams()
      if (isMounted) {
        setActiveLives(lives)
      }
    }

    syncAndFetch()
    const interval = setInterval(syncAndFetch, 15000)
    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  const handleOpenGoplayTv = () => {
    setSelectedStream(null)
    setIsOfficialChannel(true)
    setLiveStoryOpen(true)
  }

  const handleOpenUserLive = (stream: LiveStreamWithOrganizer) => {
    setSelectedStream(stream)
    setIsOfficialChannel(false)
    setLiveStoryOpen(true)
  }

  // Ao abrir um story para visualização, resolve a URL assinada da mídia completa se necessário
  const handleOpenStory = useCallback(
    async (index: number) => {
      const target = railItems[index]
      if (!target) return

      setActiveStoryIndex(index)
      setStoryViewerOpen(true)

      // Garante URL assinada de alta qualidade para a mídia principal
      try {
        const fullUrl = await storiesService.createSignedUrl(
          target.mediaPath,
          3600,
        )
        if (fullUrl) {
          setResolvedStories((prev) =>
            prev.map((s) =>
              s.id === target.id ? { ...s, image: fullUrl } : s,
            ),
          )
        }
      } catch {
        // fallback mantém a thumbUrl
      }
    },
    [railItems],
  )

  // Suporte a abertura direta de Story via parâmetro de URL ?story=ID (notificações / links)
  useEffect(() => {
    const targetStoryId = searchParams.get("story")
    if (
      !targetStoryId ||
      handledStoryParamRef.current === targetStoryId ||
      loadingStories ||
      railItems.length === 0
    ) {
      return
    }

    const targetIndex = railItems.findIndex((s) => s.id === targetStoryId)
    if (targetIndex >= 0) {
      handledStoryParamRef.current = targetStoryId
      handleOpenStory(targetIndex)
      // Limpa o searchParam suavemente para evitar reabertura involuntária
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete("story")
      setSearchParams(nextParams, { replace: true })
    }
  }, [
    searchParams,
    loadingStories,
    railItems,
    handleOpenStory,
    setSearchParams,
  ])

  // Registrar visualização real de forma idempotente no Supabase (com useCallback estável)
  const handleStoryViewed = useCallback(
    async (storyId: string) => {
      // Atualiza estado local se o story ainda não constava como visto
      setResolvedStories((prev) => {
        const target = prev.find((s) => s.id === storyId)
        if (target && target.viewed) return prev
        return prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
      })
      setRailItems((prev) => {
        const target = prev.find((s) => s.id === storyId)
        if (target && target.viewed) return prev
        return prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
      })

      if (user?.id) {
        await storiesService.registerView(storyId, user.id)
      }
    },
    [user?.id],
  )

  // Exclusão pelo autor com feedback
  const handleDeleteStory = async (storyId: string): Promise<boolean> => {
    if (!user?.id) return false
    const { success } = await storiesService.deleteStory(storyId, user.id)
    if (success) {
      toast({
        title: "Story excluído",
        description: "O story foi removido com sucesso.",
      })
      refreshStories()
      return true
    }
    toast({
      title: "Erro ao excluir",
      description: "Não foi possível excluir o story.",
      variant: "destructive",
    })
    return false
  }

  // Stories próprios do usuário atual
  const myStories = railItems.filter((s) => s.isMine)
  const myHasUnseen = myStories.some((s) => !s.viewed)

  // Clique em "Seu Story": se tem stories próprios, abre o visualizador neles; senão, abre o dialog de publicação
  const handleMyStoryClick = () => {
    if (!user) {
      navigate("/login")
      return
    }
    const myFirstIdx = railItems.findIndex((s) => s.isMine)
    if (myFirstIdx >= 0) {
      handleOpenStory(myFirstIdx)
    } else {
      setCreateStoryOpen(true)
    }
  }

  // Identidade do usuário atual (perfil real com fallback ao mock)
  const userAvatar =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    mockCurrentUser.avatar
  const userSport = profile?.sport || mockCurrentUser.sport || "Futebol"

  return (
    <div className="w-full py-3 relative z-10">
      {/* Visualizador de Lives e GoPlay TV */}
      <LiveStoryModal
        open={liveStoryOpen}
        onOpenChange={setLiveStoryOpen}
        initialStream={selectedStream}
        isOfficialChannel={isOfficialChannel}
      />

      {/* Modal de Criação / Publicação Real de Story */}
      {user && (
        <CreateStoryDialog
          open={createStoryOpen}
          onOpenChange={setCreateStoryOpen}
          userId={user.id}
          defaultSport={profile?.sport || null}
          onPublished={refreshStories}
        />
      )}

      {/* Visualizador Oficial de Stories GoPlay */}
      <StoryViewerModal
        open={storyViewerOpen}
        onOpenChange={setStoryViewerOpen}
        stories={resolvedStories}
        initialIndex={activeStoryIndex}
        onStoryViewed={handleStoryViewed}
        currentUserId={user?.id}
        onDelete={handleDeleteStory}
      />

      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex w-max items-center gap-2 px-2">
          {/* 1. SEU STORY — Anéis concêntricos Serenity/Dourado em pulso suave + botão + */}
          <div
            className="flex flex-col items-center gap-1 cursor-pointer group transition-transform hover:scale-105 active:scale-95 duration-200"
            onClick={handleMyStoryClick}
          >
            <div className="relative">
              <MotionRings
                sport={userSport}
                variant={
                  myStories.length > 0
                    ? myHasUnseen
                      ? "story-unread"
                      : "story"
                    : "my-story"
                }
                size={62}
              >
                <div className="relative w-full h-full">
                  <Avatar className="w-full h-full border border-background">
                    <AvatarImage
                      src={userAvatar}
                      className="rounded-full object-cover"
                    />
                    <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
                      {(profile?.full_name || user?.email || "EU")
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </MotionRings>

              {/* Botão de adicionar + abre criação diretamente se clicado nele */}
              <div
                className="absolute bottom-1.5 right-1.5 bg-gradient-to-tr from-purple-600 to-amber-500 text-white rounded-full p-1 border-2 border-background shadow-md group-hover:scale-110 transition-transform cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  if (!user) {
                    navigate("/login")
                  } else {
                    setCreateStoryOpen(true)
                  }
                }}
                title="Criar novo story"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" />
              </div>
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
              Seu Story
            </span>
          </div>

          {/* 2. GO LIVE BUTTON (Transmitir) — Preservado e harmonizado */}
          <div
            className="flex flex-col items-center gap-1 cursor-pointer group hover:-translate-y-1 transition-transform duration-300 ml-1"
            onClick={() => navigate("/live/broadcast")}
          >
            <div className="relative rounded-full p-[2px] bg-gradient-to-tr from-rose-500 via-red-600 to-amber-500 group-hover:scale-105 shadow-[0_0_12px_rgba(239,68,68,0.35)] group-hover:shadow-[0_0_20px_rgba(239,68,68,0.6)] transition-all duration-300 ring-2 ring-background flex items-center justify-center w-[72px] h-[72px]">
              <div className="bg-background rounded-full w-full h-full flex items-center justify-center border-2 border-background">
                <Radio className="w-6 h-6 text-red-500 animate-pulse" />
              </div>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm border border-background whitespace-nowrap shadow-sm">
                TRANSMITIR
              </div>
            </div>
            <span className="text-[10px] font-bold text-foreground transition-colors truncate mt-1">
              Go Live
            </span>
          </div>

          {/* 3. REAL USER LIVES (each active live stream displays real broadcaster profile) */}
          {activeLives.map((stream) => {
            const broadcasterName =
              stream.organizer?.full_name || stream.title || "Ao Vivo"
            const broadcasterAvatar = stream.organizer?.avatar_url || undefined

            return (
              <div
                key={stream.id}
                className="flex flex-col items-center gap-1 cursor-pointer group hover:-translate-y-1 transition-transform duration-300 ml-1"
                onClick={() => handleOpenUserLive(stream)}
              >
                <div className="relative rounded-full p-[2px] bg-red-500 group-hover:scale-105 shadow-sm group-hover:shadow-[0_0_15px_rgba(239,68,68,0.5)] transition-all duration-300 ring-2 ring-background">
                  <Avatar className="w-[68px] h-[68px] border-2 border-background">
                    <AvatarImage
                      src={broadcasterAvatar}
                      alt={broadcasterName}
                    />
                    <AvatarFallback className="bg-zinc-800 text-white font-bold text-xs">
                      {broadcasterName[0]?.toUpperCase() || "L"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm border border-background animate-pulse whitespace-nowrap shadow-sm">
                    AO VIVO
                  </div>
                  {stream.coHosts && stream.coHosts.length > 0 && (
                    <div className="absolute -top-1 -right-1 bg-primary text-white text-[8px] font-extrabold px-1 rounded-full border border-background shadow-sm">
                      +1
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-bold text-red-500 transition-colors truncate max-w-[68px] mt-1">
                  {broadcasterName}
                </span>
              </div>
            )
          })}

          {/* 4. OFFICIAL GOPLAY TV CANAL INSTITUCIONAL (PRESERVADO) */}
          <div
            className="flex flex-col items-center gap-1 cursor-pointer group hover:-translate-y-1 transition-transform duration-300 ml-1"
            onClick={handleOpenGoplayTv}
          >
            <div className="relative rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-purple-600 to-red-600 group-hover:scale-105 shadow-[0_0_12px_rgba(245,158,11,0.35)] group-hover:shadow-[0_0_20px_rgba(245,158,11,0.6)] transition-all duration-300 ring-2 ring-background">
              <Avatar className="w-[68px] h-[68px] border-2 border-background">
                <AvatarImage src="/icon-192-v3.png" alt="Goplay TV" />
                <AvatarFallback>TV</AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 bg-zinc-900 text-amber-400 text-[9px] font-bold px-1.5 py-0.5 rounded-sm border border-background whitespace-nowrap shadow-sm">
                OFICIAL
              </div>
            </div>
            <span className="text-[10px] font-bold text-zinc-400 group-hover:text-foreground transition-colors truncate max-w-[68px] mt-1">
              Goplay TV
            </span>
          </div>

          {/* Separador 3D inicial baseado no esporte do primeiro story real */}
          {resolvedStories.length > 0 && (
            <SportSeparator3D
              sport={resolvedStories[0].user.sport}
              index={0}
              className="mx-1"
            />
          )}

          {/* 5. STORIES DOS ATLETAS REAIS — MOTION STORIES COM IDENTIDADE MOTION GALLERY */}
          {resolvedStories.map((story, index) => (
            <React.Fragment key={story.id}>
              <div
                className="flex flex-col items-center gap-1 cursor-pointer group hover:-translate-y-1 transition-transform duration-300"
                onClick={() => handleOpenStory(index)}
              >
                <MotionRings
                  sport={story.user.sport}
                  variant={story.viewed ? "story" : "story-unread"}
                  size={62}
                >
                  <Avatar className="w-full h-full border border-background">
                    <AvatarImage
                      src={story.user.avatar || story.image}
                      alt={story.user.name}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
                      {story.user.name[0]?.toUpperCase() || "A"}
                    </AvatarFallback>
                  </Avatar>
                </MotionRings>

                <div className="flex flex-col items-center max-w-[72px]">
                  <span
                    className={cn(
                      "text-[10px] font-semibold transition-colors truncate max-w-full text-center leading-tight",
                      story.viewed
                        ? "text-muted-foreground group-hover:text-foreground"
                        : "text-foreground font-bold",
                    )}
                  >
                    {story.user.name}
                  </span>
                  {!story.viewed && (
                    <span className="text-[8px] font-bold text-amber-400 uppercase tracking-widest leading-none mt-0.5">
                      Novo
                    </span>
                  )}
                </div>
              </div>

              {/* Separador 3D entre stories */}
              {index < resolvedStories.length - 1 && (
                <SportSeparator3D
                  sport={resolvedStories[index + 1].user.sport}
                  index={index + 1}
                  className="mx-1"
                />
              )}
            </React.Fragment>
          ))}

          {/* Estado sem stories (ou loading sutil) — elegante e sem mocks */}
          {!loadingStories && resolvedStories.length === 0 && (
            <div className="flex items-center gap-2 pl-2 pr-3 py-2 text-[11px] text-muted-foreground">
              <span className="text-muted-foreground/80">
                Nenhum story no momento. Seja o primeiro a postar!
              </span>
            </div>
          )}

          {/* Right padding for scroll */}
          <div className="w-2" />
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>
    </div>
  )
}
