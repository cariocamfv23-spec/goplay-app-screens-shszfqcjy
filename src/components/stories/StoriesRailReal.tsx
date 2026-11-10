import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { Plus, Sparkles } from "lucide-react"
import { storiesService } from "@/services/stories"
import type { StoryRailItem } from "@/services/stories"
import { CreateStoryDialog } from "@/components/stories/CreateStoryDialog"
import { StoryViewerModal } from "@/components/StoryViewerModal"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface RailGroup {
  userId: string
  name: string
  avatar: string | null
  sport: string | null
  stories: StoryRailItem[]
  hasUnseen: boolean
  isMine: boolean
}

export function StoriesRail({ onOpenStory }: { onOpenStory?: () => void }) {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const [groups, setGroups] = useState<RailGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerIndex, setViewerIndex] = useState(0)
  const [railVersion, setRailVersion] = useState(0)

  const loadRail = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    const { data, error } = await storiesService.getRailStories(user.id)
    if (error) {
      setLoadError(error.message)
      setGroups([])
    } else {
      setGroups(groupByAuthor(data, user.id))
    }
    setLoading(false)
  }, [user?.id])

  useEffect(() => {
    loadRail()
  }, [loadRail, railVersion])

  const refresh = () => setRailVersion((v) => v + 1)

  const handleOpenViewer = (groupIndex: number) => {
    setViewerIndex(groupIndex)
    setViewerOpen(true)
    onOpenStory?.()
  }

  const handleViewerClosed = () => {
    setViewerOpen(false)
    // marca como assistido no rail (persistente, via re-fetch leve)
    refresh()
  }

  if (!user) {
    return null
  }

  const mine = groups.findIndex((g) => g.isMine)
  // "Seu Story" vai primeiro, na própria célula
  const myGroup = mine >= 0 ? groups[mine] : null
  const others = groups.filter((g) => !g.isMine)

  return (
    <div className="w-full" data-testid="stories-rail">
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
        {/* Célula "Seu Story" — publica ou abre o visualizador dos próprios */}
        <button
          type="button"
          onClick={() =>
            myGroup
              ? handleOpenViewer(groups.indexOf(myGroup))
              : setCreateOpen(true)
          }
          className="relative flex h-24 w-16 shrink-0 flex-col items-center gap-1"
          aria-label={myGroup ? "Ver seu story" : "Publicar seu story"}
        >
          <div className="relative">
            <div
              className={cn(
                "h-14 w-14 overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-background",
                myGroup?.hasUnseen ? "ring-primary" : "ring-muted",
              )}
            >
              {myGroup?.avatar || profile?.avatar_url ? (
                <img
                  src={myGroup?.avatar || profile?.avatar_url || undefined}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted text-sm font-semibold text-muted-foreground">
                  {(profile?.full_name || "G").charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div
              className={cn(
                "absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-background",
                myGroup ? "bg-primary/20" : "bg-primary",
              )}
            >
              {myGroup ? (
                <Plus className="h-3 w-3 text-primary" />
              ) : (
                <Plus className="h-3 w-3 text-primary-foreground" />
              )}
            </div>
          </div>
          <span className="max-w-16 truncate text-xs text-muted-foreground">
            Seu Story
          </span>
        </button>

        {loading && (
          <div className="flex items-center gap-3 px-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex h-24 w-16 shrink-0 flex-col items-center gap-1"
              >
                <div className="h-14 w-14 animate-pulse rounded-full bg-muted" />
                <div className="h-2 w-12 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        )}

        {!loading && loadError && (
          <div className="flex h-24 flex-1 items-center gap-2 px-2 text-xs text-muted-foreground">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              Não foi possível carregar os stories.{" "}
              <button
                type="button"
                className="underline hover:text-foreground"
                onClick={refresh}
              >
                Tentar novamente
              </button>
            </span>
          </div>
        )}

        {!loading && !loadError && groups.length === 0 && (
          <div className="flex h-24 flex-1 items-center gap-2 px-2 text-xs text-muted-foreground">
            <Sparkles className="h-4 w-4 shrink-0 text-primary/60" />
            <span>
              Ainda não há stories por aqui. Publique o primeiro com “Seu
              Story”!
            </span>
          </div>
        )}

        {/* Stories de outros atletas */}
        {others.map((g) => {
          const idx = groups.indexOf(g)
          return (
            <button
              key={g.userId}
              type="button"
              onClick={() => handleOpenViewer(idx)}
              className="relative flex h-24 w-16 shrink-0 flex-col items-center gap-1"
              aria-label={`Story de ${g.name}`}
            >
              <div
                className={cn(
                  "h-14 w-14 rounded-full p-[2px]",
                  g.hasUnseen
                    ? "bg-gradient-to-tr from-primary to-yellow-400"
                    : "bg-muted",
                )}
              >
                <div className="flex h-full w-full items-center justify-center rounded-full bg-background p-[2px]">
                  {g.avatar ? (
                    <img
                      src={g.avatar}
                      alt=""
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                      {g.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
              <span className="max-w-16 truncate text-xs text-muted-foreground">
                {g.name.split(" ")[0]}
              </span>
            </button>
          )
        })}
      </div>

      <CreateStoryDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        userId={user.id}
        defaultSport={profile?.sport || null}
        onPublished={refresh}
      />

      {viewerOpen && groups[viewerIndex] && (
        <StoryViewerModal
          open={viewerOpen}
          onOpenChange={(o) => !o && handleViewerClosed()}
          stories={groups[viewerIndex].stories.map((s) => ({
            id: s.id,
            user: {
              id: s.userId,
              name: s.name,
              avatar: s.avatar || "",
              sport: s.sport || "",
            },
            image: s.mediaUrl,
            mediaType: s.mediaType,
            viewed: s.viewed,
            caption: s.caption || undefined,
            timeAgo: s.timeAgo,
          }))}
          initialIndex={0}
          onStoryViewed={async (storyId) => {
            await storiesService.registerView(storyId, user.id)
          }}
          currentUserId={user.id}
          onDelete={async (storyId) => {
            const { success } = await storiesService.deleteStory(
              storyId,
              user.id,
            )
            if (success) {
              toast({
                title: "Story excluído",
                description: "O story saiu do ar.",
              })
              refresh()
            } else {
              toast({
                title: "Não foi possível excluir",
                variant: "destructive",
              })
            }
            return success
          }}
        />
      )}
    </div>
  )
}

function groupByAuthor(
  items: StoryRailItem[],
  currentUserId: string,
): RailGroup[] {
  const map = new Map<string, RailGroup>()
  for (const item of items) {
    let g = map.get(item.userId)
    if (!g) {
      g = {
        userId: item.userId,
        name: item.name,
        avatar: item.avatar,
        sport: item.sport,
        stories: [],
        hasUnseen: false,
        isMine: item.userId === currentUserId,
      }
      map.set(item.userId, g)
    }
    g.stories.push(item)
    if (!item.viewed) g.hasUnseen = true
  }
  // Ordenação: mais recentes primeiro (o serviço já ordena por created_at desc;
  // aqui agrupamos preservando a ordem do primeiro story de cada autor)
  return Array.from(map.values())
}
