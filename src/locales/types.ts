export type SupportedLanguage = "pt-BR" | "en" | "es" | "fr" | "de"

export interface LanguageInfo {
  code: SupportedLanguage
  name: string
  nativeName: string
  flag: string
  dir?: "ltr" | "rtl"
}

export const SUPPORTED_LANGUAGES: readonly LanguageInfo[] = [
  {
    code: "pt-BR",
    name: "Português (Brasil)",
    nativeName: "Português (Brasil)",
    flag: "🇧🇷",
  },
  {
    code: "en",
    name: "English (US)",
    nativeName: "English",
    flag: "🇺🇸",
  },
  {
    code: "es",
    name: "Español",
    nativeName: "Español",
    flag: "🇪🇸",
  },
  {
    code: "fr",
    name: "Français",
    nativeName: "Français",
    flag: "🇫🇷",
  },
  {
    code: "de",
    name: "Deutsch",
    nativeName: "Deutsch",
    flag: "🇩🇪",
  },
] as const

export const DEFAULT_LANGUAGE: SupportedLanguage = "pt-BR"
export const LANGUAGE_STORAGE_KEY = "goplay_preferred_language"
