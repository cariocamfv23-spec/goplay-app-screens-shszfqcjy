import React, { useState, useEffect, useRef } from "react"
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
  Swords,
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
 * A modalidade de Futebol ganha SVG customizado e hiper-realista:
 * - Geometria de bola clássica (icosaedro truncado: pentágono central + pentágonos perimétricos + costuras hexagonais).
 * - Dourado Soft GoPlay em múltiplos tons (âmbar, dourado e luz especular quente).
 * - Gradientes esféricos 3D com curvatura realista, sombras e relevo nos gomos.
 * - Brilho estelar e magia GoPlay (Roxo Serenity + Dourado Soft).
 */
export function RealisticGoldenSoccerBall({
  className,
  size = 24,
}: {
  className?: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("overflow-visible select-none drop-shadow-md", className)}
      aria-hidden="true"
    >
      <defs>
        {/* Glow cósmico sutil GoPlay (Roxo Serenity + Dourado Soft) */}
        <filter
          id="goldenBallGlow"
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
        >
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>

        {/* Gradiente da Esfera 3D Dourada — Dourado Soft GoPlay */}
        <radialGradient
          id="goldenSphereGrad"
          cx="34%"
          cy="30%"
          r="72%"
          fx="28%"
          fy="24%"
        >
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="18%" stopColor="#fef08a" />
          <stop offset="42%" stopColor="#fbbf24" />
          <stop offset="70%" stopColor="#f59e0b" />
          <stop offset="90%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>

        {/* Gradiente dos Gomos Escuros/Profundos (Ouro Antigo / Nobre com toque Serenity) */}
        <radialGradient id="goldenDarkPatchGrad" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="55%" stopColor="#78350f" />
          <stop offset="85%" stopColor="#451a03" />
          <stop offset="100%" stopColor="#2e1065" />
        </radialGradient>

        {/* Gradiente de relevo e luz nos gomos claros */}
        <linearGradient
          id="patchShineGrad"
          x1="12"
          y1="8"
          x2="36"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="40%" stopColor="#fef08a" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#b45309" stopOpacity="0.4" />
        </linearGradient>

        {/* Gradiente das costuras metálicas douradas */}
        <linearGradient
          id="seamGoldGrad"
          x1="10"
          y1="10"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>

        {/* Máscara circular perfeita para delimitar os gomos dentro da esfera da bola */}
        <clipPath id="goldenBallClip">
          <circle cx="24" cy="24" r="21" />
        </clipPath>
      </defs>

      {/* Aura mágica GoPlay de fundo (Serenity + Gold) */}
      <circle
        cx="24"
        cy="24"
        r="23"
        fill="#8b5cf6"
        opacity="0.22"
        className="animate-pulse"
      />
      <circle cx="24" cy="24" r="22" fill="#f59e0b" opacity="0.18" />

      {/* Esfera base 3D com iluminação volumétrica e clip */}
      <g clipPath="url(#goldenBallClip)">
        {/* Fundo esférico volumétrico */}
        <circle cx="24" cy="24" r="21" fill="url(#goldenSphereGrad)" />

        {/* Textura sutil de brilho interno */}
        <circle
          cx="24"
          cy="24"
          r="21"
          fill="url(#patchShineGrad)"
          opacity="0.5"
        />

        {/* --- GOMOS ESCUROS CLÁSSICOS (Pentágonos em perspectiva esférica) --- */}

        {/* 1. Pentágono Central Realista */}
        <polygon
          points="24,14.5 31.8,20.2 28.8,29.4 19.2,29.4 16.2,20.2"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          filter="url(#goldenBallGlow)"
        />
        {/* Relevo interno do gomo central */}
        <polygon
          points="24,16.5 29.8,20.8 27.6,27.8 20.4,27.8 18.2,20.8"
          fill="#d97706"
          opacity="0.35"
        />

        {/* 2. Gomo do Topo (deformado pela curvatura da esfera) */}
        <path
          d="M 21.5 3.2 C 23 3 25 3 26.5 3.2 L 27.8 9 L 24 10.2 L 20.2 9 Z"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* 3. Gomo Superior Direito */}
        <path
          d="M 38.5 10.2 C 41 12.8 42.8 15.5 43.8 18 L 38 20.8 L 36.2 16 L 37.2 11.2 Z"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* 4. Gomo Inferior Direito */}
        <path
          d="M 42.5 31 C 40.5 35 37.8 38.5 34.5 41 L 32.5 35.8 L 36.2 31.8 L 41.5 30 Z"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* 5. Gomo Inferior Esquerdo */}
        <path
          d="M 13.5 41 C 10.2 38.5 7.5 35 5.5 31 L 6.5 30 L 11.8 31.8 L 15.5 35.8 Z"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* 6. Gomo Superior Esquerdo */}
        <path
          d="M 9.5 10.2 L 10.8 11.2 L 11.8 16 L 10 20.8 L 4.2 18 C 5.2 15.5 7 12.8 9.5 10.2 Z"
          fill="url(#goldenDarkPatchGrad)"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* --- COSTURAS HEXAGONAIS IRRADIANDO DO PENTÁGONO CENTRAL --- */}
        {/* Costura 1: do vértice superior (24, 14.5) ao gomo do topo */}
        <line
          x1="24"
          y1="14.5"
          x2="24"
          y2="10.2"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Costura 2: do vértice superior direito (31.8, 20.2) ao gomo sup. direito */}
        <line
          x1="31.8"
          y1="20.2"
          x2="38"
          y2="20.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Costura 3: do vértice inferior direito (28.8, 29.4) ao gomo inf. direito */}
        <line
          x1="28.8"
          y1="29.4"
          x2="32.5"
          y2="35.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Costura 4: do vértice inferior esquerdo (19.2, 29.4) ao gomo inf. esquerdo */}
        <line
          x1="19.2"
          y1="29.4"
          x2="15.5"
          y2="35.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Costura 5: do vértice superior esquerdo (16.2, 20.2) ao gomo sup. esquerdo */}
        <line
          x1="16.2"
          y1="20.2"
          x2="10"
          y2="20.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Costuras secundárias que interligam os gomos perimétricos entre si */}
        <line
          x1="20.2"
          y1="9"
          x2="10.8"
          y2="11.2"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="27.8"
          y1="9"
          x2="37.2"
          y2="11.2"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="36.2"
          y1="31.8"
          x2="38"
          y2="20.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="11.8"
          y1="31.8"
          x2="10"
          y2="20.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="15.5"
          y1="35.8"
          x2="32.5"
          y2="35.8"
          stroke="url(#seamGoldGrad)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Sombra de profundidade e oclusão na borda inferior/direita */}
        <circle
          cx="24"
          cy="24"
          r="21"
          stroke="#78350f"
          strokeWidth="2.5"
          opacity="0.65"
        />

        {/* Brilho Especular Principal 3D (Luz Zenital Dourada / Branca no quadrante superior-esquerdo) */}
        <ellipse
          cx="17"
          cy="15"
          rx="6"
          ry="3.5"
          transform="rotate(-30 17 15)"
          fill="#ffffff"
          opacity="0.55"
        />
        <circle cx="14.5" cy="12.5" r="1.8" fill="#ffffff" opacity="0.85" />

        {/* Reflexo secundário suave de borda (rim light) */}
        <path
          d="M 39 33 C 42 27 42 20 38 13"
          stroke="#fef08a"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      {/* Borda dourada de acabamento e costura perimétrica */}
      <circle
        cx="24"
        cy="24"
        r="21"
        stroke="url(#seamGoldGrad)"
        strokeWidth="1.4"
        fill="none"
      />

      {/* Estrelas cintilantes mágicas GoPlay (mesma magia do GoplayPlanetIcon) */}
      <path
        d="M 40 7 L 40.8 9.2 L 43 10 L 40.8 10.8 L 40 13 L 39.2 10.8 L 37 10 L 39.2 9.2 Z"
        fill="#fef08a"
        opacity="0.95"
      />
      <circle cx="8" cy="38" r="1" fill="#fbbf24" opacity="0.85" />
      <circle cx="43" cy="28" r="0.8" fill="#e9d5ff" opacity="0.9" />
    </svg>
  )
}

function SoccerBallSvg({ className }: { className?: string }) {
  return <RealisticGoldenSoccerBall className={className} size={20} />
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

/**
 * Ícone de luta / kimono (GI) para modalidades de combate — Jiu-jítsu, Judô, Karatê etc.
 * Lucide não possui um ícone de kimono; Swords é o símbolo de luta mais representativo.
 */
export const COMBAT_SPORT_ICON: SportIconDefinition = {
  id: "Jiu-jítsu",
  label: "Jiu-jítsu",
  icon: Swords,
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
    clean.includes("jiu") ||
    clean.includes("bjj") ||
    clean.includes("jud") ||
    clean.includes("karat") ||
    clean.includes("taekwondo") ||
    clean.includes("wrestling") ||
    clean.includes("luta") ||
    clean.includes("mma") ||
    clean.includes("boxe")
  ) {
    return COMBAT_SPORT_ICON // Luta / Kimono (Swords)
  }
  if (clean.includes("crossfit") || clean.includes("funcional")) {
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
 * 3. GIRO CONTÍNUO IMUNE A BLOQUEIOS: 18s por volta em repouso (20°/s) executado via JavaScript
 *    (requestAnimationFrame) em style.transform = rotate(...), imune a qualquer supressão
 *    de animações CSS do sistema ("Remover animações" no Android / One UI / Samsung),
 *    acelerando suavemente com LERP ao toque/hover.
 * 4. TOQUE: Navega para /explore?sport=... filtrando a modalidade exibida.
 * 5. ACESSIBILIDADE: Rotação perpétua incondicional por decisão e preferência do usuário.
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
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return
    }
    try {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
      if (mediaQuery && typeof mediaQuery.matches === "boolean") {
        setPrefersReducedMotion(mediaQuery.matches)
        const listener = (e: MediaQueryListEvent) =>
          setPrefersReducedMotion(e.matches)
        if (typeof mediaQuery.addEventListener === "function") {
          mediaQuery.addEventListener("change", listener)
          return () => mediaQuery.removeEventListener("change", listener)
        } else if (typeof (mediaQuery as any).addListener === "function") {
          ;(mediaQuery as any).addListener(listener)
          return () => (mediaQuery as any).removeListener(listener)
        }
      }
    } catch {
      // Fallback gracioso caso matchMedia falhe no WebKit/Samsung Internet antigo
    }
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
        onClick={(e) => handleSportClick(fixedSport, e)}
        ariaLabel={t("home.profileSportAria", { sport: fixedSport.label })}
      />

      {/* 2. SEGUNDO ÍCONE (ROTATIVO) */}
      <SpinningSportButton
        sport={sport2}
        isTransitioning={isTransitioning}
        onClick={(e) => handleSportClick(sport2, e)}
        ariaLabel={t("home.sportSpinningAria", { sport: sport2.label })}
      />

      {/* 3. TERCEIRO ÍCONE (ROTATIVO) */}
      <SpinningSportButton
        sport={sport3}
        isTransitioning={isTransitioning}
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
  onClick: (e: React.MouseEvent) => void
  ariaLabel: string
}

function SpinningSportButton({
  sport,
  isFixedProfile = false,
  isTransitioning = false,
  onClick,
  ariaLabel,
}: SpinningSportButtonProps) {
  const [isPressed, setIsPressed] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const IconComponent = sport.icon

  // Elemento que gira continuamente via JavaScript (imune a qualquer bloqueio de CSS / prefers-reduced-motion / One UI)
  const rotatingRef = useRef<HTMLDivElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)

  // Velocidades angulares em graus por segundo:
  // Base: 360° / 18s = 20°/s (mesmo período do planeta em repouso)
  // Hover: 360° / 2.2s ≈ 163.6°/s (efeito spin-fast)
  // Pressionado / toque: 360° / 0.8s = 450°/s (efeito spin-press)
  const BASE_SPEED = 20 // deg/s (360° em 18s)
  const HOVER_SPEED = 160 // deg/s (~2.2s por volta)
  const PRESS_SPEED = 450 // deg/s (~0.8s por volta)

  // Referências para o loop de requestAnimationFrame
  const angleRef = useRef<number>(0)
  const currentSpeedRef = useRef<number>(BASE_SPEED)
  const targetSpeedRef = useRef<number>(BASE_SPEED)
  const lastTimeRef = useRef<number | null>(null)
  const isVisibleRef = useRef<boolean>(true)
  const rafIdRef = useRef<number | null>(null)

  // Atualiza a velocidade alvo com base nas interações
  useEffect(() => {
    if (isPressed) {
      targetSpeedRef.current = PRESS_SPEED
    } else if (isHovered) {
      targetSpeedRef.current = HOVER_SPEED
    } else {
      targetSpeedRef.current = BASE_SPEED
    }
  }, [isPressed, isHovered])

  // Loop contínuo com requestAnimationFrame, lerp de velocidade e pausa via IntersectionObserver
  useEffect(() => {
    let active = true

    const step = (now: number) => {
      if (!active) return

      if (lastTimeRef.current === null) {
        lastTimeRef.current = now
      }
      const delta = Math.min((now - lastTimeRef.current) / 1000, 0.1) // limitador a 100ms para evitar saltos após background tab
      lastTimeRef.current = now

      if (isVisibleRef.current) {
        // Suaviza a velocidade com LERP (fator 0.12 para aceleração/frenagem suave)
        currentSpeedRef.current +=
          (targetSpeedRef.current - currentSpeedRef.current) *
          Math.min(delta * 8, 1)

        // Incrementa o ângulo e aplica diretamente no transform do elemento
        angleRef.current =
          (angleRef.current + currentSpeedRef.current * delta) % 360

        if (rotatingRef.current) {
          rotatingRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`
        }
      }

      rafIdRef.current = requestAnimationFrame(step)
    }

    rafIdRef.current = requestAnimationFrame(step)

    // IntersectionObserver para pausar quando o botão sair da tela e retomar ao voltar
    let observer: IntersectionObserver | null = null
    const targetEl = buttonRef.current
    if (
      typeof window !== "undefined" &&
      "IntersectionObserver" in window &&
      targetEl
    ) {
      try {
        observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0]
            if (entry) {
              isVisibleRef.current = entry.isIntersecting
              if (entry.isIntersecting) {
                lastTimeRef.current = null // reseta lastTime para evitar salto de ângulo
              }
            }
          },
          { threshold: 0.1 },
        )
        observer.observe(targetEl)
      } catch {
        // fallback caso IntersectionObserver falhe em algum browser legado
        isVisibleRef.current = true
      }
    }

    return () => {
      active = false
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
      if (observer) {
        observer.disconnect()
      }
    }
  }, [])

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        setIsPressed(false)
      }}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onTouchStart={() => {
        setIsPressed(true)
        setIsHovered(true)
      }}
      onTouchEnd={() => {
        setIsPressed(false)
        setIsHovered(false)
      }}
      onTouchCancel={() => {
        setIsPressed(false)
        setIsHovered(false)
      }}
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

      {/* Container de transição de modalidade (escala + fade nos ícones 2 e 3) */}
      <div
        className={cn(
          "relative flex items-center justify-center pointer-events-none select-none transition-all duration-300",
          isPressed && "scale-110",
          isTransitioning && "scale-50 opacity-0",
          !isTransitioning && "scale-100 opacity-100",
        )}
      >
        {/*
          Elemento de ROTAÇÃO CONTÍNUA IMUNE A BLOQUEIOS CSS:
          Controlado exclusivamente via requestAnimationFrame em JavaScript com style.transform = rotate(...)
          Garante giro perpétuo mesmo com "Remover animações" no Android / One UI / Samsung
        */}
        <div
          ref={rotatingRef}
          data-testid="spinning-sport-icon"
          style={{ willChange: "transform", transformOrigin: "center center" }}
          className="flex items-center justify-center"
        >
          <IconComponent
            className={cn(
              "transition-colors drop-shadow-xs",
              isFixedProfile
                ? "text-amber-300 group-hover:text-amber-200"
                : "text-foreground/80 group-hover:text-foreground",
            )}
          />
        </div>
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
