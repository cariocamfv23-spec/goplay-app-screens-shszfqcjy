import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react"
import {
  translations,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
  type LanguageInfo,
  type TranslationSchema,
} from "@/locales"

export type TranslationKey = string

export interface LanguageContextValue {
  language: SupportedLanguage
  currentLanguageInfo: LanguageInfo
  supportedLanguages: readonly LanguageInfo[]
  setLanguage: (lang: SupportedLanguage) => void
  t: (key: string, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

/**
 * Detects the user's preferred language from the browser, with fallback to pt-BR.
 */
function detectBrowserLanguage(): SupportedLanguage {
  if (typeof window === "undefined" || !navigator?.languages) {
    return DEFAULT_LANGUAGE
  }

  const browserLangs = navigator.languages || [navigator.language]
  for (const raw of browserLangs) {
    if (!raw) continue
    const lower = raw.toLowerCase()
    if (lower.startsWith("pt")) return "pt-BR"
    if (lower.startsWith("en")) return "en"
    if (lower.startsWith("es")) return "es"
    if (lower.startsWith("fr")) return "fr"
    if (lower.startsWith("de")) return "de"
  }

  return DEFAULT_LANGUAGE
}

/**
 * Reads value from nested object via dot notation path (e.g. 'home.greeting').
 */
function getNestedValue(obj: any, path: string): string | undefined {
  if (!obj || typeof obj !== "object") return undefined
  const parts = path.split(".")
  let current: any = obj
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined
    current = current[part]
  }
  return typeof current === "string" ? current : undefined
}

/**
 * Replaces {{param}} placeholders with actual values.
 */
function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    return params[key] !== undefined ? String(params[key]) : `{{${key}}}`
  })
}

interface LanguageProviderProps {
  children: ReactNode
  defaultLanguage?: SupportedLanguage
}

export function LanguageProvider({
  children,
  defaultLanguage,
}: LanguageProviderProps) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    if (typeof window === "undefined") {
      return defaultLanguage || DEFAULT_LANGUAGE
    }
    try {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
      if (stored && SUPPORTED_LANGUAGES.some((item) => item.code === stored)) {
        return stored as SupportedLanguage
      }
    } catch {
      // localStorage indisponível (modo privado estrito)
    }
    return defaultLanguage || detectBrowserLanguage()
  })

  // Sincroniza atributo lang no HTML root para acessibilidade e SEO
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language
    }
  }, [language])

  const setLanguage = useCallback((newLang: SupportedLanguage) => {
    if (!SUPPORTED_LANGUAGES.some((item) => item.code === newLang)) {
      console.warn(`[i18n] Idioma não suportado: ${newLang}`)
      return
    }
    setLanguageState(newLang)
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, newLang)
    } catch (err) {
      console.warn("[i18n] Falha ao persistir idioma no localStorage:", err)
    }
  }, [])

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const currentDict = translations[language]
      let resolved = getNestedValue(currentDict, key)

      // Fallback para o dicionário canônico (pt-BR) se a chave não existir no idioma ativo
      if (resolved === undefined && language !== DEFAULT_LANGUAGE) {
        resolved = getNestedValue(translations[DEFAULT_LANGUAGE], key)
      }

      // Se ainda não encontrar, retorna a própria chave
      if (resolved === undefined) {
        return key
      }

      return interpolate(resolved, params)
    },
    [language],
  )

  const currentLanguageInfo = useMemo(() => {
    return (
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ||
      SUPPORTED_LANGUAGES[0]
    )
  }, [language])

  const contextValue = useMemo<LanguageContextValue>(
    () => ({
      language,
      currentLanguageInfo,
      supportedLanguages: SUPPORTED_LANGUAGES,
      setLanguage,
      t,
    }),
    [language, currentLanguageInfo, setLanguage, t],
  )

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  )
}

/**
 * Hook para acessar o idioma ativo e funções de tradução.
 */
export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error(
      "useLanguage deve ser usado dentro de um <LanguageProvider>",
    )
  }
  return context
}

/**
 * Alias ultra-ergonômico para facilitar a tradução de textos: const { t } = useT() ou useT("namespace")
 */
export function useT(prefix?: string) {
  const { t, language, setLanguage, currentLanguageInfo, supportedLanguages } =
    useLanguage()

  const scopedT = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const fullKey = prefix ? `${prefix}.${key}` : key
      return t(fullKey, params)
    },
    [t, prefix],
  )

  // Retorna função callable com propriedades anexadas para suportar tanto `const { t } = useT()` quanto `const t = useT(); t("key")`
  return Object.assign(scopedT, {
    t: scopedT,
    language,
    setLanguage,
    currentLanguageInfo,
    supportedLanguages,
  })
}
