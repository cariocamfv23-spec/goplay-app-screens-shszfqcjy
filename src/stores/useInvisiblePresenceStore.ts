import { create } from "zustand"

export interface InvisiblePresenceState {
  isActive: boolean
  message: string
  hasTriggeredLoginSession: boolean
  triggerLoginSession: () => void
  initializeSession: () => void
  clearSession: () => void
  resetForLogout: () => void
}

export const motivationalMessages = [
  "O suor de hoje é a vitória de amanhã.",
  "Seu talento merece um palco do tamanho do mundo.",
  "A grandeza exige tempo. Continue focado.",
  "Preparando o seu momento de brilhar...",
  "O seu esporte, levado a sério.",
]

export const useInvisiblePresenceStore = create<InvisiblePresenceState>(
  (set, get) => ({
    isActive: false,
    message: "",
    hasTriggeredLoginSession: false,

    /**
     * Dispara mensagem motivacional EXCLUSIVAMENTE no fluxo de login / entrada no app.
     * Nunca deve ser chamada em troca de rota, montagem de componente ou useEffect de navegação.
     */
    triggerLoginSession: () => {
      // Se já disparou nesta sessão de login, não dispara novamente
      if (get().hasTriggeredLoginSession) {
        return
      }
      const msg =
        motivationalMessages[
          Math.floor(Math.random() * motivationalMessages.length)
        ]
      set({
        isActive: true,
        message: msg,
        hasTriggeredLoginSession: true,
      })
    },

    /**
     * Mantido para compatibilidade, mas seguro contra disparos acidentais durante a navegação:
     * só executa se a sessão ainda não tiver sido disparada.
     */
    initializeSession: () => {
      if (get().hasTriggeredLoginSession) {
        return
      }
      const msg =
        motivationalMessages[
          Math.floor(Math.random() * motivationalMessages.length)
        ]
      set({
        isActive: true,
        message: msg,
        hasTriggeredLoginSession: true,
      })
    },

    clearSession: () => set({ isActive: false }),

    /**
     * Reseta o estado quando o usuário faz logout para que o próximo login
     * possa receber sua mensagem motivacional de boas-vindas.
     */
    resetForLogout: () =>
      set({
        isActive: false,
        message: "",
        hasTriggeredLoginSession: false,
      }),
  }),
)
