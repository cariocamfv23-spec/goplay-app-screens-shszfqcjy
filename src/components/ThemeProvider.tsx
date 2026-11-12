import * as React from "react"
import {
  ThemeProvider as NextThemesProvider,
  useTheme as useNextThemesTheme,
} from "next-themes"

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}

export function useTheme() {
  return useNextThemesTheme()
}
