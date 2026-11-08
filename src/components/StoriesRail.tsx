import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Plus, Radio } from "lucide-react"
import { cn } from "@/lib/utils"
import { mockStories as initialMockStories, mockCurrentUser } from "@/lib/data"
import React, { useState, useEffect } from "react"
import { SportSeparator3D } from "@/components/SportSeparator3D"
import { LiveStoryModal } from "@/components/LiveStoryModal"
import { StoryViewerModal, type StoryItem } from "@/components/StoryViewerModal"
import { MotionRings } from "@/components/profile/MotionRings"
import { useNavigate } from "react-router-dom"
import {
  getActiveLiveStreams,
  syncRecentLiveStreams,
  type LiveStreamWithOrganizer,
} from "@/services/live-stream"

export function StoriesRail() {
  const [liveStoryOpen, setLiveStoryOpen] = useState(false)
  const [selectedStream, setSelectedStream] =
    useState<LiveStreamWithOrganizer | null>(null)
  const [isOfficialChannel, setIsOfficialChannel] = useState(false)
  const [activeLives, setActiveLives] = useState<LiveStreamWithOrganizer[]>([])

  // Estado para o visualizador de Stories dos atletas
  const [stories, setStories] = useState<StoryItem[]>(() =>
    initialMockStories.map((s) => ({
      id: s.id,
      user: {
        id: s.user.id,
        name: s.user.name,
        avatar: s.user.avatar,
        sport: s.user.sport,
      },
      image: s.image,
      viewed: s.viewed,
    })),
  )
  const [storyViewerOpen, setStoryViewerOpen] = useState(false)
  const [activeStoryIndex, setActiveStoryIndex] = useState(0)

  const navigate = useNavigate()

  useEffect(() => {
    let isMounted = true

    const syncAndFetch = async () => {
      // 1. Trigger background sync with Cloudflare (safe, throttled, promotes 'created' -> 'live' when OBS connects)
      try {
        await syncRecentLiveStreams()
      } catch {
        // non-blocking
      }
      // 2. Query active streams
      const lives = await getActiveLiveStreams()
      if (isMounted) {
        setActiveLives(lives)
      }
    }

    // Run immediately when Home/StoriesRail mounts
    syncAndFetch()

    // Poll active streams periodically (every 15s) and trigger throttled sync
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

  const handleOpenStory = (index: number) => {
    setActiveStoryIndex(index)
    setStoryViewerOpen(true)
  }

  const handleStoryViewed = (storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s)),
    )
  }

  return (
    <div className="w-full py-3 relative z-10">
      {/* Visualizador de Lives e GoPlay TV */}
      <LiveStoryModal
        open={liveStoryOpen}
        onOpenChange={setLiveStoryOpen}
        initialStream={selectedStream}
        isOfficialChannel={isOfficialChannel}
      />

      {/* Visualizador Oficial de Stories GoPlay */}
      <StoryViewerModal
        open={storyViewerOpen}
        onOpenChange={setStoryViewerOpen}
        stories={stories}
        initialIndex={activeStoryIndex}
        onStoryViewed={handleStoryViewed}
      />

      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex w-max items-center gap-2 px-2">
          {/* 1. SEU STORY — Anéis concêntricos Serenity/Dourado em pulso suave + botão + */}
          <div
            className="flex flex-col items-center gap-1 cursor-pointer group transition-transform hover:scale-105 active:scale-95 duration-200"
            onClick={() => handleOpenStory(0)}
          >
            <div className="relative">
              <MotionRings
                sport={mockCurrentUser.sport || "Futebol"}
                variant="my-story"
                size={62}
              >
                <div className="relative w-full h-full">
                  <Avatar className="w-full h-full border border-background">
                    <AvatarImage
                      src={mockCurrentUser.avatar}
                      className="rounded-full object-cover"
                    />
                    <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
                      EU
                    </AvatarFallback>
                  </Avatar>
                </div>
              </MotionRings>

              {/* Botão de adicionar + posicionado cirurgicamente sobre a borda */}
              <div className="absolute bottom-1.5 right-1.5 bg-gradient-to-tr from-purple-600 to-amber-500 text-white rounded-full p-1 border-2 border-background shadow-md group-hover:scale-110 transition-transform">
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

          {/* Separador 3D inicial baseado no esporte do primeiro story */}
          {stories.length > 0 && (
            <SportSeparator3D
              sport={stories[0].user.sport}
              index={0}
              className="mx-1"
            />
          )}

          {/* 5. STORIES DOS ATLETAS — MOTION STORIES COM IDENTIDADE MOTION GALLERY */}
          {stories.map((story, index) => (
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
                      src={story.user.avatar}
                      alt={story.user.name}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-purple-950 text-amber-200 font-bold text-xs">
                      {story.user.name[0]}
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
              {index < stories.length - 1 && (
                <SportSeparator3D
                  sport={stories[index + 1].user.sport}
                  index={index + 1}
                  className="mx-1"
                />
              )}
            </React.Fragment>
          ))}

          {/* Right padding for scroll */}
          <div className="w-2" />
        </div>
        <ScrollBar orientation="horizontal" className="invisible" />
      </ScrollArea>
    </div>
  )
}
