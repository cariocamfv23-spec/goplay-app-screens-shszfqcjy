import { create } from "zustand"
import { Competition, Certification, PassportGoal } from "@/lib/data"
import { passportService } from "@/services/passport"

interface PassportState {
  competitions: Competition[]
  certifications: Certification[]
  goals: PassportGoal[]
  currentAthleteId: string | null
  loading: boolean

  // Sync / Load
  loadAthleteData: (athleteId: string) => Promise<void>
  clearData: () => void

  // Competitions
  addCompetition: (
    userId: string,
    competition: Omit<Competition, "id">,
  ) => Promise<Competition | null>
  removeCompetition: (id: string) => Promise<void>

  // Certifications
  addCertification: (
    userId: string,
    certification: Omit<Certification, "id">,
  ) => Promise<Certification | null>
  removeCertification: (id: string) => Promise<void>

  // Goals
  addGoal: (
    userId: string,
    goal: Omit<PassportGoal, "id">,
  ) => Promise<PassportGoal | null>
  updateGoalStatus: (
    id: string,
    nextStatus: "pending" | "in_progress" | "achieved",
  ) => Promise<void>
  removeGoal: (id: string) => Promise<void>
}

// Clean up any stale mock localStorage from previous iterations
try {
  if (typeof window !== "undefined") {
    localStorage.removeItem("goplay-passport-storage")
  }
} catch {
  // ignore
}

export const usePassportStore = create<PassportState>((set, get) => ({
  competitions: [],
  certifications: [],
  goals: [],
  currentAthleteId: null,
  loading: false,

  clearData: () => {
    set({
      competitions: [],
      certifications: [],
      goals: [],
      currentAthleteId: null,
      loading: false,
    })
  },

  loadAthleteData: async (athleteId: string) => {
    if (!athleteId) {
      set({
        competitions: [],
        certifications: [],
        goals: [],
        currentAthleteId: null,
        loading: false,
      })
      return
    }

    set({ loading: true, currentAthleteId: athleteId })

    try {
      const [compsRes, certsRes, goalsRes] = await Promise.all([
        passportService.getCompetitions(athleteId),
        passportService.getCertifications(athleteId),
        passportService.getGoals(athleteId),
      ])

      set({
        competitions: compsRes.data || [],
        certifications: certsRes.data || [],
        goals: goalsRes.data || [],
        currentAthleteId: athleteId,
        loading: false,
      })
    } catch {
      set({ loading: false })
    }
  },

  addCompetition: async (userId: string, comp: Omit<Competition, "id">) => {
    const { data, error } = await passportService.addCompetition(userId, comp)
    if (error || !data) {
      throw error || new Error("Falha ao adicionar competição")
    }
    set((state) => ({
      competitions: [data, ...state.competitions],
    }))
    return data
  },

  removeCompetition: async (id: string) => {
    const prev = get().competitions
    // Optimistic
    set((state) => ({
      competitions: state.competitions.filter((c) => c.id !== id),
    }))
    const { error } = await passportService.deleteCompetition(id)
    if (error) {
      set({ competitions: prev })
      throw error
    }
  },

  addCertification: async (userId: string, cert: Omit<Certification, "id">) => {
    const { data, error } = await passportService.addCertification(userId, cert)
    if (error || !data) {
      throw error || new Error("Falha ao adicionar certificação")
    }
    set((state) => ({
      certifications: [data, ...state.certifications],
    }))
    return data
  },

  removeCertification: async (id: string) => {
    const prev = get().certifications
    set((state) => ({
      certifications: state.certifications.filter((c) => c.id !== id),
    }))
    const { error } = await passportService.deleteCertification(id)
    if (error) {
      set({ certifications: prev })
      throw error
    }
  },

  addGoal: async (userId: string, goal: Omit<PassportGoal, "id">) => {
    const { data, error } = await passportService.addGoal(userId, goal)
    if (error || !data) {
      throw error || new Error("Falha ao salvar meta")
    }
    set((state) => ({
      goals: [data, ...state.goals],
    }))
    return data
  },

  updateGoalStatus: async (
    id: string,
    nextStatus: "pending" | "in_progress" | "achieved",
  ) => {
    const prev = get().goals
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === id ? { ...g, status: nextStatus } : g,
      ),
    }))
    const { error } = await passportService.updateGoalStatus(id, nextStatus)
    if (error) {
      set({ goals: prev })
      throw error
    }
  },

  removeGoal: async (id: string) => {
    const prev = get().goals
    set((state) => ({
      goals: state.goals.filter((g) => g.id !== id),
    }))
    const { error } = await passportService.deleteGoal(id)
    if (error) {
      set({ goals: prev })
      throw error
    }
  },
}))
