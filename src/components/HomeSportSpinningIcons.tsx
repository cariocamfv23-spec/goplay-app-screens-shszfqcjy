import React, { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
  Trophy,
  Dumbbell,
  Bike,
  Target,
  Waves,
  Zap,
  Medal,
  Activity,
  Flame,
  Crown,
  Compass,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/context/LanguageContext"
import { SPORTS_CATALOG } from "@/lib/sports-catalog"

export interface SportIconDefinition {
  id: string
  label: string
  icon: LucideIcon
}

/**
 * Catálogo equilibrado e coerente de modalidades esportivas com ícones SVG / Lucide.
 * A modalidade de Futebol ganha SVG customizado com gomos clássicos para acabamento de excelência.
 */
function SoccerBallSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      {/* Pentágono central clássico */}
      <polygon
        points="12,7.2 15.6,9.8 14.2,14 9.8,14 8.4,9.8"
        fill="currentColor"
        fillOpacity="0.25"
      />
      {/* Linhas irradiando aos gomos externos */}
      <line x1="12" y1="7.2" x2="12" y2="2.6" />
      <line x1="15.6" y1="9.8" x2="20" y2="8.2" />
      <line x1="14.2" y1="14" x2="17.6" y2="18.5" />
      <line x1="9.8" y1="14" x2="6.4" y2="18.5" />
      <line x1="8.4" y1="9.8" x2="4" y2="8.2" />
    </svg>
  )
}

function BasketballSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <line x1="2.5" y1="12" x2="21.5" y2="12" />
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <path d="M5 4.5 C8.5 7 10 9.5 10 12 C10 14.5 8.5 17 5 19.5" />
      <path d="M19 4.5 C15.5 7 14 9.5 14 12 C14 14.5 15.5 17 19 19.5" />
    </svg>
  )
}

function TennisBallSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M5.5 4 C8 7.5 8 16.5 5.5 20" />
      <path d="M18.5 4 C16 7.5 16 16.5 18.5 20" />
    </svg>
  )
}

export const AVAILABLE_SPORT_POOL: SportIconDefinition[] = [
  { id: "Futebol", label: "Futebol", icon: SoccerBallSvg as any },
  { id: "Basquete", label: "Basquete", icon: BasketballSvg as any },
  { id: "Tênis", label: "Tênis", icon: TennisBallSvg as any },
  { id: "Musculação", label: "Musculação", icon: Dumbbell },
  { id: "Ciclismo", label: "Ciclismo", icon: Bike },
  { id: "Natação", label: "Natação", icon: Waves },
  { id: "Corrida", label: "Corrida", icon: Activity },
  { id: "Crossfit", label: "Crossfit", icon: Flame },
  { id: "Tiro com arco", label: "Tiro com arco", icon: Target },
  { id: "Atletismo", label: "Atletismo", icon: Medal },
  { id: "Campeonato", label: "Competição", icon: Trophy },
  { id: "Performance", label: "Performance", icon: Zap },
  { id: "Liderança", label: "Liderança", icon: Crown },
]

/**
 * Mapeia uma string de modalidade cadastrada no perfil para o ícone correspondente.
 * Se nenhuma correspondência for encontrada, faz fallback para Futebol.
 */
export function resolveSportIcon(
  sportName?: string | null,
): SportIconDefinition {
  if (!sportName || !sportName.trim()) {
    return AVAILABLE_SPORT_POOL[0] // Futebol
  }
  const clean = sportName.trim().toLowerCase()

  if (
    clean.includes("futebol") ||
    clean.includes("soccer") ||
    clean.includes("futsal") ||
    clean.includes("campo") ||
    clean.includes("society")
  ) {
    return AVAILABLE_SPORT_POOL[0] // Futebol
  }
  if (
    clean.includes("basquete") ||
    clean.includes("basketball") ||
    clean.includes("nba")
  ) {
    return AVAILABLE_SPORT_POOL[1] // Basquete
  }
  if (
    clean.includes("tênis") ||
    clean.includes("tennis") ||
    clean.includes("padel") ||
    clean.includes("squash") ||
    clean.includes("badminton")
  ) {
    return AVAILABLE_SPORT_POOL[2] // Tênis
  }
  if (
    clean.includes("muscula") ||
    clean.includes("academia") ||
    clean.includes("fitness") ||
    clean.includes("lpo") ||
    clean.includes("peso") ||
    clean.includes("halter")
  ) {
    return AVAILABLE_SPORT_POOL[3] // Musculação / Dumbbell
  }
  if (
    clean.includes("ciclismo") ||
    clean.includes("bike") ||
    clean.includes("bicicleta") ||
    clean.includes("mtb") ||
    clean.includes("pedal")
  ) {
    return AVAILABLE_SPORT_POOL[4] // Ciclismo / Bike
  }
  if (
    clean.includes("natação") ||
    clean.includes("natacao") ||
    clean.includes("aquat") ||
    clean.includes("surf") ||
    clean.includes("remo") ||
    clean.includes("polo aquático")
  ) {
    return AVAILABLE_SPORT_POOL[5] // Natação / Waves
  }
  if (
    clean.includes("corrida") ||
    clean.includes("maratona") ||
    clean.includes("running") ||
    clean.includes("atletismo")
  ) {
    return AVAILABLE_SPORT_POOL[6] // Corrida / Activity
  }
  if (
    clean.includes("crossfit") ||
    clean.includes("funcional") ||
    clean.includes("boxe") ||
    clean.includes("luta") ||
    clean.includes("mma") ||
    clean.includes("jiu")
  ) {
    return AVAILABLE_SPORT_POOL[7] // Crossfit / Flame
  }

  // Tenta encontrar pelo catálogo oficial se bater exatamente com o id
  const fromCatalog = SPORTS_CATALOG.find(
    (s) => s.id.toLowerCase() === clean || s.label.toLowerCase() === clean,
  )
  if (fromCatalog) {
    return {
      id: fromCatalog.id,
      label: fromCatalog.label,
      icon: Dumbbell,
    }
  }

  // Fallback padrão amigável: Futebol com o rótulo do perfil
  return {
    id: sportName,
    label: sportName,
    icon: SoccerBallSvg as any,
  }
}

interface HomeSportSpinningIconsProps {
  userSport?: string | null
  className?: string
}

/**
 * Três ícones de esportes girando na linha do "Olá, Carioca":
 * 1. PRIMEIRO ÍCONE (FIXO): Modalidade do perfil do usuário (padrão: Futebol),
 *    acabamento premium Roxo Serenity + Dourado Soft com halo de glow e brilho especular.
 * 2. SEGUNDO E TERCEIRO ÍCONES (ROTATIVOS): Esportes aleatórios diferentes entre si e do fixo,
 *    que se alternam automaticamente a cada ~7s com transição suave de rotação + fade.
 * 3. GIRO CONTÍNUO: 24s por volta em repouso (animate-[spin_24s_linear_infinite]), acelerando ao toque/hover.
 * 4. TOQUE: Navega para /explore?sport=... filtrando a modalidade exibida.
 * 5. ACESSIBILIDADE: Respeita prefers-reduced-motion (sem troca nem rotação automática quando ativado).
 */
export function HomeSportSpinningIcons({
  userSport,
  className,
}: HomeSportSpinningIconsProps) {
  const navigate = useNavigate()
  const { t } = useLanguage()

  // Detecta prefers-reduced-motion
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    setPrefersReducedMotion(mediaQuery.matches)
    const listener = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches)
    mediaQuery.addEventListener?.("change", listener)
    return () => mediaQuery.removeEventListener?.("change", listener)
  }, [])

  // Modalidade fixa (Perfil do usuário)
  const fixedSport = resolveSportIcon(userSport)

  // Conjunto de candidatos para os dois rotativos (excluindo a modalidade fixa)
  const rotatingCandidates = AVAILABLE_SPORT_POOL.filter(
    (s) =>
      s.id.toLowerCase() !== fixedSport.id.toLowerCase() &&
      s.label.toLowerCase() !== fixedSport.label.toLowerCase(),
  )

  // Índices para os ícones 2 e 3
  const [index2, setIndex2] = useState(0)
  const [index3, setIndex3] = useState(rotatingCandidates.length > 1 ? 1 : 0)

  // Estado de transição ("girar-sair → girar-entrar")
  const [isTransitioning, setIsTransitioning] = useState(false)

  // Troca automática a cada ~7 segundos (desativada quando prefers-reduced-motion está ativo)
  useEffect(() => {
    if (prefersReducedMotion || rotatingCandidates.length <= 1) return

    const interval = setInterval(() => {
      // 1. Inicia animação de saída (spin + fade-out)
      setIsTransitioning(true)

      // 2. No meio da transição (350ms), avança os índices
      setTimeout(() => {
        setIndex2((prev) => {
          const next = (prev + 2) % rotatingCandidates.length
          return next
        })
        setIndex3((prev) => {
          const next = (prev + 2) % rotatingCandidates.length
          return next
        })
        // 3. Completa entrada suave
        setTimeout(() => {
          setIsTransitioning(false)
        }, 80)
      }, 350)
    }, 7000)

    return () => clearInterval(interval)
  }, [prefersReducedMotion, rotatingCandidates.length])

  const sport2 =
    rotatingCandidates[index2] || rotatingCandidates[0] || fixedSport
  const sport3 =
    rotatingCandidates[index3] ||
    rotatingCandidates[1] ||
    rotatingCandidates[0] ||
    fixedSport

  const handleSportClick = (
    sport: SportIconDefinition,
    e: React.MouseEvent,
  ) => {
    e.preventDefault()
    e.stopPropagation()
    // Navega para a página de exploração filtrada na modalidade correspondente
    navigate(`/explore?sport=${encodeURIComponent(sport.id)}`)
  }

  return (
    <div
      role="group"
      aria-label="Modalidades esportivas"
      className={cn("flex items-center gap-1.5 shrink-0", className)}
    >
      {/* 1. ÍCONE FIXO DO PERFIL (Roxo Serenity + Dourado Soft com Glow e Specular) */}
      <SpinningSportButton
        sport={fixedSport}
        isFixedProfile
        prefersReducedMotion={prefersReducedMotion}
        onClick={(e) => handleSportClick(fixedSport, e)}
        ariaLabel={t("home.profileSportAria", { sport: fixedSport.label })}
      />

      {/* 2. SEGUNDO ÍCONE (ROTATIVO) */}
      <SpinningSportButton
        sport={sport2}
        isTransitioning={isTransitioning}
        prefersReducedMotion={prefersReducedMotion}
        onClick={(e) => handleSportClick(sport2, e)}
        ariaLabel={t("home.sportSpinningAria", { sport: sport2.label })}
      />

      {/* 3. TERCEIRO ÍCONE (ROTATIVO) */}
      <SpinningSportButton
        sport={sport3}
        isTransitioning={isTransitioning}
        prefersReducedMotion={prefersReducedMotion}
        onClick={(e) => handleSportClick(sport3, e)}
        ariaLabel={t("home.sportSpinningAria", { sport: sport3.label })}
      />
    </div>
  )
}

interface SpinningSportButtonProps {
  sport: SportIconDefinition
  isFixedProfile?: boolean
  isTransitioning?: boolean
  prefersReducedMotion?: boolean
  onClick: (e: React.MouseEvent) => void
  ariaLabel: string
}

function SpinningSportButton({
  sport,
  isFixedProfile = false,
  isTransitioning = false,
  prefersReducedMotion = false,
  onClick,
  ariaLabel,
}: SpinningSportButtonProps) {
  const [isPressed, setIsPressed] = useState(false)
  const IconComponent = sport.icon

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onTouchStart={() => setIsPressed(true)}
      onTouchEnd={() => setIsPressed(false)}
      aria-label={ariaLabel}
      title={`${sport.label} (Toque para explorar)`}
      className={cn(
        "group relative flex items-center justify-center rounded-full transition-all duration-300 outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isFixedProfile
          ? "h-10 w-10 bg-gradient-to-tr from-purple-950/60 via-primary/20 to-amber-950/40 hover:from-purple-900/70 hover:to-amber-900/50 border border-purple-500/40 hover:border-gold/70 shadow-sm hover:shadow-md hover:shadow-purple-950/50 ring-1 ring-gold/25"
          : "h-9 w-9 bg-gradient-to-tr from-purple-950/30 via-secondary/70 to-amber-950/20 hover:from-purple-900/40 hover:to-amber-900/30 border border-border/60 hover:border-primary/50 shadow-xs hover:shadow-sm",
        isPressed && "scale-95",
      )}
    >
      {/* Halo de luz cósmica / Serenity + Dourado Soft */}
      <span
        className={cn(
          "absolute inset-0 rounded-full blur-xs pointer-events-none transition-opacity duration-300",
          isFixedProfile
            ? "bg-gradient-to-tr from-purple-600/30 via-primary/35 to-gold/30 opacity-80 group-hover:opacity-100"
            : "bg-gradient-to-tr from-purple-600/15 via-primary/20 to-gold/20 opacity-40 group-hover:opacity-80",
          isPressed && "opacity-100 scale-110",
        )}
      />

      {/* Brilho especular (luz mágica de borda superior) */}
      <span
        className="absolute top-0.5 left-2 right-2 h-1 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none opacity-60 group-hover:opacity-100"
        aria-hidden="true"
      />

      {/* Conteúdo com Giro Contínuo lento (24s em repouso) e aceleração no hover/toque */}
      <div
        className={cn(
          "relative flex items-center justify-center transition-all duration-300 select-none",
          // Giro contínuo igual ao do planeta (24s por volta) quando movimento não reduzido
          !prefersReducedMotion && "animate-[spin_24s_linear_infinite]",
          // Aceleração no hover e clique aprovada no GoplayPlanetIcon
          !prefersReducedMotion &&
            "group-hover:animate-[spin_2.2s_linear_infinite]",
          !prefersReducedMotion &&
            isPressed &&
            "animate-[spin_0.8s_linear_infinite] scale-110",
          // Transição de troca de modalidade: rotação rápida de saída com fade
          isTransitioning &&
            !prefersReducedMotion &&
            "scale-50 rotate-180 opacity-0 transition-all duration-300",
          !isTransitioning && "scale-100 opacity-100",
        )}
      >
        <IconComponent
          className={cn(
            "transition-colors drop-shadow-xs",
            isFixedProfile
              ? "w-5 h-5 text-amber-300 group-hover:text-amber-200"
              : "w-4.5 h-4.5 text-foreground/80 group-hover:text-foreground",
          )}
        />
      </div>

      {/* Badge exclusivo do perfil fixo: mini estrela dourada */}
      {isFixedProfile && (
        <span
          className="absolute -top-0.5 -right-0.5 flex h-2 w-2 pointer-events-none"
          title="Sua modalidade"
        >
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-tr from-gold to-amber-500 border border-background shadow-xs" />
        </span>
      )}
    </button>
  )
}
