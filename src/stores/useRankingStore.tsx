import { create } from "zustand"
import { persist } from "zustand/middleware"

interface RankingState {
  lastWeeklyRank: number | null
  previousRank: number | null
  lastUpdated: string | null
  updateLastWeeklyRank: (rank: number) => void
}

export const useRankingStore = create<RankingState>()(
  persist(
    (set) => ({
      lastWeeklyRank: null,
      previousRank: null,
      lastUpdated: null,
      updateLastWeeklyRank: (rank: number) =>
        set((state) => ({
          previousRank: state.lastWeeklyRank,
          lastWeeklyRank: rank,
          lastUpdated: new Date().toISOString(),
        })),
    }),
    {
      name: "goplay-ranking-storage",
    },
  ),
)
