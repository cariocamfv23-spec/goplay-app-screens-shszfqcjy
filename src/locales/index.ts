import { ptBR, type TranslationSchema } from "./pt-BR"
import { en } from "./en"
import { es } from "./es"
import { fr } from "./fr"
import { de } from "./de"
import type { SupportedLanguage } from "./types"

export const translations: Record<SupportedLanguage, TranslationSchema> = {
  "pt-BR": ptBR,
  en,
  es,
  fr,
  de,
}

export * from "./types"
export { ptBR }
export type { TranslationSchema }
