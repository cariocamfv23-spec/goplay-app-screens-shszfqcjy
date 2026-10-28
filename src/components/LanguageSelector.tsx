import React from "react"
import { Check, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "@/context/LanguageContext"
import type { SupportedLanguage } from "@/locales/types"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface LanguageSelectorProps {
  className?: string
  /**
   * "icon": botão circular premium compacto ideal para o TopBar/Header
   * "full": botão com texto + bandeira (ideal para páginas de configurações/login)
   * "compact": botão sutil com bandeira e código (ex: 🇧🇷 PT)
   */
  variant?: "icon" | "full" | "compact"
  align?: "start" | "center" | "end"
  isMoveTheme?: boolean
}

/**
 * Ícone SVG inline exclusivo com tema GoPlay:
 * Roxo Serenity (hsl(263.4,70%,50.4%)) + Dourado Soft (hsl(43,96%,56%)) com brilho e elegância.
 * Sem dependências externas de ícones/imagens.
 */
function SerenityGoldGlobeIcon({
  className,
  size = 20,
}: {
  className?: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="goplayGlobeSerenity" x1="2" y1="2" x2="22" y2="22">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="50%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="goplayGlobeGold" x1="0" y1="12" x2="24" y2="12">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Círculo externo da esfera */}
      <circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="url(#goplayGlobeSerenity)"
        strokeWidth="1.75"
        className="opacity-90"
      />

      {/* Eixo de latitude central (Dourado Soft) */}
      <path
        d="M2.5 12h19"
        stroke="url(#goplayGlobeGold)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Paralelo superior suave */}
      <path
        d="M5 7.5c2.3 1.2 4.6 1.8 7 1.8s4.7-.6 7-1.8"
        stroke="url(#goplayGlobeSerenity)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />

      {/* Paralelo inferior suave */}
      <path
        d="M5 16.5c2.3-1.2 4.6-1.8 7-1.8s4.7.6 7 1.8"
        stroke="url(#goplayGlobeSerenity)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />

      {/* Meridiano vertical elíptico (Dourado Soft) */}
      <ellipse
        cx="12"
        cy="12"
        rx="4.8"
        ry="9.5"
        stroke="url(#goplayGlobeGold)"
        strokeWidth="1.4"
        className="opacity-85"
      />

      {/* Eixo vertical central */}
      <path
        d="M12 2.5v19"
        stroke="url(#goplayGlobeSerenity)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeDasharray="1.5 2"
        strokeOpacity="0.6"
      />

      {/* Ponto de brilho de alta tecnologia no pólo superior */}
      <circle cx="12" cy="2.5" r="1.2" fill="#FDE047" />
    </svg>
  )
}

export function LanguageSelector({
  className,
  variant = "icon",
  align = "end",
  isMoveTheme = false,
}: LanguageSelectorProps) {
  const { language, currentLanguageInfo, supportedLanguages, setLanguage, t } =
    useLanguage()

  const handleSelectLanguage = (code: SupportedLanguage) => {
    if (code === language) return
    setLanguage(code)
    const target = supportedLanguages.find((l) => l.code === code)
    if (target) {
      toast.success(
        t("common.languageChangedToast", {
          lang: `${target.flag} ${target.nativeName}`,
        }),
      )
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "icon" ? (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "relative rounded-full transition-all duration-300 group hover:scale-105 active:scale-95",
              "border border-primary/20 hover:border-primary/50 hover:bg-primary/5",
              isMoveTheme &&
                "border-white/20 hover:bg-white/10 hover:border-amber-400/50",
              className,
            )}
            title={t("topbar.languageSelectorTitle")}
            aria-label={t("topbar.languageSelectorTitle")}
          >
            {/* Ícone Exclusivo Roxo Serenity + Dourado Soft */}
            <SerenityGoldGlobeIcon className="transition-transform duration-300 group-hover:rotate-12" />

            {/* Badge sutil com a bandeira do idioma ativo */}
            <span
              className="absolute -bottom-1 -right-1 text-[11px] leading-none drop-shadow select-none pointer-events-none"
              aria-hidden="true"
            >
              {currentLanguageInfo.flag}
            </span>
          </Button>
        ) : variant === "compact" ? (
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-8 px-2.5 rounded-full text-xs font-semibold gap-1.5 border-primary/25 hover:border-primary/50 bg-background/80 backdrop-blur-sm",
              className,
            )}
            title={t("topbar.languageSelectorTitle")}
          >
            <span className="text-sm leading-none">
              {currentLanguageInfo.flag}
            </span>
            <span className="font-bold text-[11px] tracking-wider uppercase text-foreground">
              {currentLanguageInfo.code.split("-")[0]}
            </span>
            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-60" />
          </Button>
        ) : (
          <Button
            variant="outline"
            className={cn(
              "w-full justify-between h-11 px-3.5 rounded-xl border-border/60 hover:border-primary/50 bg-background/60",
              className,
            )}
          >
            <span className="flex items-center gap-2.5">
              <SerenityGoldGlobeIcon size={18} />
              <span className="text-sm font-medium">
                {currentLanguageInfo.flag} {currentLanguageInfo.nativeName}
              </span>
            </span>
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              {currentLanguageInfo.code}
            </span>
          </Button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        className="w-56 p-1.5 shadow-2xl rounded-2xl border-border/60 bg-background/95 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200 z-50"
      >
        <DropdownMenuLabel className="px-2.5 py-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-tight text-foreground flex items-center gap-1.5">
              <SerenityGoldGlobeIcon size={14} />
              {t("topbar.languageSelectorTitle")}
            </span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              i18n
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground font-normal mt-0.5">
            {t("topbar.currentLanguage", {
              lang: currentLanguageInfo.nativeName,
            })}
          </p>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="my-1 opacity-60" />

        <div className="space-y-0.5">
          {supportedLanguages.map((lang) => {
            const isSelected = lang.code === language

            return (
              <DropdownMenuItem
                key={lang.code}
                onClick={() => handleSelectLanguage(lang.code)}
                className={cn(
                  "flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all duration-150",
                  isSelected
                    ? "bg-gradient-to-r from-primary/15 via-purple-500/10 to-amber-500/10 text-primary font-bold border border-primary/20"
                    : "hover:bg-secondary/70 text-foreground",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none drop-shadow-sm select-none">
                    {lang.flag}
                  </span>
                  <div className="flex flex-col">
                    <span className="leading-tight">{lang.nativeName}</span>
                    <span className="text-[9px] text-muted-foreground font-mono">
                      {lang.name}
                    </span>
                  </div>
                </div>

                {isSelected ? (
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary text-primary-foreground shadow-sm">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-muted-foreground/60 uppercase">
                    {lang.code.split("-")[0]}
                  </span>
                )}
              </DropdownMenuItem>
            )
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { SerenityGoldGlobeIcon }
