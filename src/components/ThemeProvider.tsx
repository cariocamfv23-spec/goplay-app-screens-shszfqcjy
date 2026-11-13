import * as React from "react"
import {
  ThemeProvider as NextThemesProvider,
  useTheme as useNextThemesTheme,
} from "next-themes"

// Temas válidos do GoPlay. "noite-serenity" DEVE estar aqui: sem isso o
// next-themes trata o literal como tema desconhecido (estado interno e classes
// divergem do que a UI mostra, exigindo vários cliques/recarregamentos).
const GOPLAY_THEMES = ["light", "dark", "noite-serenity"] as const

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props} themes={[...GOPLAY_THEMES]}>
      {children}
    </NextThemesProvider>
  )
}

export function useTheme() {
  return useNextThemesTheme()
}
