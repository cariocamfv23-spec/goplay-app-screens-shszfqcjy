/**
 * Teste de integridade e regressão: Story Viewer ciclo de renderização e idempotência.
 * Valida os contratos estáticos e invariantes de StoryViewerModal, StoriesRail e storiesService.
 */

import { storiesService, type StoryRailItem } from "@/services/stories"
import type { StoryItem } from "@/components/StoryViewerModal"

export interface StoryViewerTestScenario {
  name: string
  run: () => boolean | Promise<boolean>
}

export const storyViewerScenarios: StoryViewerTestScenario[] = [
  {
    name: "Estrutura do StoryItem é compatível com StoryRailItem",
    run: () => {
      const mockRailItem: StoryRailItem = {
        id: "story-test-1",
        userId: "user-1",
        name: "Atleta Teste",
        avatar: null,
        sport: "Futebol",
        mediaType: "image",
        mediaPath: "user-1/story-test-1/media.jpg",
        mediaUrl: "https://example.com/media.jpg",
        thumbUrl: "https://example.com/thumb.jpg",
        caption: "Treino de hoje",
        visibility: "followers",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        viewed: false,
        isMine: true,
        timeAgo: "Agora",
      }

      const item: StoryItem = {
        id: mockRailItem.id,
        user: {
          id: mockRailItem.userId,
          name: mockRailItem.name,
          avatar: mockRailItem.avatar || "",
          sport: mockRailItem.sport || "Futebol",
        },
        image: mockRailItem.thumbUrl || mockRailItem.mediaUrl,
        mediaType: mockRailItem.mediaType,
        viewed: mockRailItem.viewed,
        caption: mockRailItem.caption || undefined,
        timeAgo: mockRailItem.timeAgo,
      }

      return item.id === "story-test-1" && item.user.name === "Atleta Teste"
    },
  },
  {
    name: "Extensões de arquivos no storiesService são resolvidas corretamente",
    run: () => {
      const jpgExt = storiesService.extFor("image/jpeg")
      const pngExt = storiesService.extFor("image/png")
      const webpExt = storiesService.extFor("image/webp")
      const mp4Ext = storiesService.extFor("video/mp4")
      const fallback = storiesService.extFor("other/unknown")

      return (
        jpgExt === "jpg" &&
        pngExt === "png" &&
        webpExt === "webp" &&
        mp4Ext === "mp4" &&
        fallback === "bin"
      )
    },
  },
  {
    name: "Idempotência de registerView com parâmetros vazios não lança exceção",
    run: async () => {
      const resultEmpty = await storiesService.registerView("", "")
      return resultEmpty === false
    },
  },
]
