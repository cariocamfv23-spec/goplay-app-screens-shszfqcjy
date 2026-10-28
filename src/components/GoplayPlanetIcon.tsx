import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/context/LanguageContext"

interface GoplayPlanetIconProps {
  size?: number
  className?: string
  isSpinningFast?: boolean
}

/**
 * Ícone extraordinário de PLANETA (Mundo / Órbita) com a identidade oficial GoPlay:
 * Roxo Serenity (#7c3aed / #a855f7), Dourado Soft (#f59e0b / #fbbf24), Branco e Cinza Premium.
 * Apresenta esfera planetária com relevo luminoso, anel orbital inclinado com estrelas guias
 * e satélite em órbita com cauda de luz.
 */
export function GoplayPlanetIcon({
  size = 28,
  className,
  isSpinningFast = false,
}: GoplayPlanetIconProps) {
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
        {/* Gradiente da Esfera Central - Roxo Serenity + Profundidade Cósmica */}
        <radialGradient
          id="goplayPlanetSphere"
          cx="38%"
          cy="32%"
          r="65%"
          fx="32%"
          fy="28%"
        >
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="35%" stopColor="#8b5cf6" />
          <stop offset="70%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#3b0764" />
        </radialGradient>

        {/* Gradiente Dourado Soft dos Anéis Orbitais */}
        <linearGradient
          id="goplayPlanetRingGold"
          x1="4"
          y1="8"
          x2="44"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="25%" stopColor="#fbbf24" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="85%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        {/* Gradiente da Faixa de Continentes/Relevo Atmosférico */}
        <linearGradient
          id="goplayPlanetAtmosphere"
          x1="12"
          y1="14"
          x2="36"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#e9d5ff" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#6d28d9" stopOpacity="0" />
        </linearGradient>

        {/* Brilho da borda / Aura Serenity */}
        <filter
          id="goplayPlanetGlow"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Halo de Brilho Cósmico de Fundo */}
      <circle
        cx="24"
        cy="24"
        r="17"
        fill="#8b5cf6"
        opacity="0.18"
        className="animate-pulse"
      />

      {/* Camada Traseira do Anel Orbital (passa atrás do planeta) */}
      <path
        d="M 6 29 C 4 23 9 16 19 13 C 29 10 39 12 43 17 C 44 18 44.5 19.5 44 21"
        stroke="url(#goplayPlanetRingGold)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.55"
        strokeDasharray="40 2"
      />

      {/* Esfera do Planeta */}
      <circle
        cx="24"
        cy="24"
        r="13"
        fill="url(#goplayPlanetSphere)"
        stroke="#a855f7"
        strokeWidth="1.2"
      />

      {/* Faixas atmosféricas estilizadas da identidade GoPlay */}
      <path
        d="M 13 22 C 16 19 22 20 27 23 C 31 25 34 24 36 22"
        stroke="url(#goplayPlanetAtmosphere)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M 14 27 C 18 25 24 26 29 29 C 32 30 34 29 35 28"
        stroke="url(#goplayPlanetRingGold)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.6"
      />

      {/* Ponto de Reflexo de Luz Estelar (Specular Highlight) */}
      <ellipse
        cx="19"
        cy="18"
        rx="3.5"
        ry="2"
        transform="rotate(-25 19 18)"
        fill="#ffffff"
        opacity="0.65"
      />
      <circle cx="23" cy="15" r="1" fill="#ffffff" opacity="0.8" />

      {/* Camada Frontal do Anel Orbital (passa na frente do planeta com brilho Dourado Soft) */}
      <path
        d="M 44 21 C 44.5 24 40.5 29 31 33.5 C 21 38 10 37 5.5 32 C 4 30.5 4 29 5 27.5"
        stroke="url(#goplayPlanetRingGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
        filter="url(#goplayPlanetGlow)"
      />

      {/* Micro Esferas Orbitais / Satélites GoPlay com cauda de luz */}
      <circle
        cx="39"
        cy="30"
        r="2"
        fill="#fbbf24"
        stroke="#ffffff"
        strokeWidth="0.8"
        className={cn(
          "transition-all",
          isSpinningFast ? "scale-125" : "scale-100",
        )}
      />
      <circle cx="8" cy="19" r="1.3" fill="#e9d5ff" opacity="0.9" />

      {/* Estrelas cintilantes ao redor */}
      <path
        d="M 38 9 L 38.8 11.2 L 41 12 L 38.8 12.8 L 38 15 L 37.2 12.8 L 35 12 L 37.2 11.2 Z"
        fill="#fef08a"
        opacity="0.9"
      />
      <circle cx="10" cy="38" r="0.8" fill="#fbbf24" opacity="0.85" />
    </svg>
  )
}

interface GoplayUniverseButtonProps {
  className?: string
  variant?: "header" | "topbar"
}

/**
 * Botão interativo do Universo GoPlay:
 * - Fica girando de forma contínua e elegante (animação suave de órbita).
 * - Ao toque / hover / clique: ganha um giro acelerado sensacional (remetendo ao efeito de disco MOVE),
 *   e navega até a nova tela /universe.
 */
export function GoplayUniverseButton({
  className,
  variant = "header",
}: GoplayUniverseButtonProps) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [isPressed, setIsPressed] = useState(false)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsPressed(true)
    setTimeout(() => {
      navigate("/universe")
      setIsPressed(false)
    }, 260)
  }

  const tooltipText = t("universe.planetTooltip") || "Universo GoPlay"

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onTouchStart={() => setIsPressed(true)}
      onTouchEnd={() => setIsPressed(false)}
      aria-label={tooltipText}
      title={tooltipText}
      className={cn(
        "group relative flex items-center justify-center rounded-full transition-all duration-300 outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        variant === "header"
          ? "h-10 w-10 bg-gradient-to-tr from-purple-950/40 via-secondary/70 to-amber-950/30 hover:from-purple-900/50 hover:to-amber-900/40 border border-purple-500/30 hover:border-gold/60 shadow-sm hover:shadow-md hover:shadow-purple-950/40"
          : "h-9 w-9 hover:bg-secondary/60 border border-transparent hover:border-border/60",
        isPressed && "scale-95",
        className,
      )}
    >
      {/* Halo de luz com rotação no hover */}
      <span
        className={cn(
          "absolute inset-0 rounded-full bg-gradient-to-r from-purple-600/20 via-primary/25 to-gold/25 blur-sm opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none",
          isPressed && "opacity-100 scale-110",
        )}
      />

      {/* Planeta com animação de giro contínuo e aceleração no toque */}
      <div
        className={cn(
          "relative flex items-center justify-center transition-transform duration-300",
          // Giro contínuo lento e contemplativo em repouso (~2.5x mais lento, permitindo reconhecer a esfera e os anéis orbitais)
          "animate-[spin_24s_linear_infinite]",
          // Quando clicado ou com hover ativo, acelera o giro estilo disco de vinil do MOVE (mantido conforme aprovação do usuário)
          "group-hover:animate-[spin_2.2s_linear_infinite]",
          isPressed && "animate-[spin_0.8s_linear_infinite] scale-110",
        )}
      >
        <GoplayPlanetIcon
          size={variant === "header" ? 24 : 22}
          isSpinningFast={isPressed}
        />
      </div>

      {/* Badge discreto com mini estrela MOVE */}
      <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 pointer-events-none">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-tr from-gold to-amber-500 border border-background shadow-xs" />
      </span>
    </button>
  )
}
