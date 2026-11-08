import React, { useRef, useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { GoplayIcon } from "@/components/GoplayIcon"
import { resolveSportIcon } from "@/components/HomeSportSpinningIcons"

export type MotionRingVariant = "story" | "story-unread" | "my-story" | "gallery" | "live"

interface MotionRingsProps {
  /**
   * Modalidade esportiva do atleta (para exibir o ícone correspondente).
   */
  sport?: string
  /**
   * Variante visual que afeta cores e intensidade da animação.
   */
  variant?: MotionRingVariant
  /**
   * Tamanho do núcleo central circular em pixels (padrão: 64px para Stories).
   */
  size?: number
  /**
   * Se os anéis devem animar. Se falso ou se o usuário ativou prefers-reduced-motion, os anéis ficam estáticos.
   */
  animated?: boolean
  /**
   * Elemento ou imagem do núcleo central (ex: avatar do atleta).
   */
  children?: React.ReactNode
  /**
   * Classes extras para o contêiner raiz.
   */
  className?: string
  /**
   * Callback ao tocar no núcleo.
   */
  onClick?: () => void
}

/**
 * MotionRings - Sistema compartilhado de anéis orbitais concêntricos GoPlay.
 * Reutiliza fielmente a linguagem visual cinematográfica da Motion Gallery:
 * - Anel externo: Roxo Serenity (#a855f7) com rotação horária suave
 * - Anel intermediário: Dourado Soft (#f59e0b) com rotação anti-horária
 * - Símbolo oficial GoPlay e Ícone da modalidade esportiva em movimento orbital coordenado
 * - Pausa automática fora da viewport via IntersectionObserver para alta performance
 * - Suporte completo a prefers-reduced-motion
 */

/**
 * Ícone da modalidade do atleta dentro do chip orbital dourado.
 * Segue a modalidade real cadastrada no perfil (futebol → bola, jiu-jítsu → luta/kimono,
 * natação → nadador etc.) e gira junto com o anel (sem animação própria, sem transform
 * inline — a órbita vem do anel pai).
 */
function SportChipIcon({
  icon: Icon,
  size,
}: {
  icon: React.ElementType
  size: number
}) {
  return (
    <span
      className="flex items-center justify-center pointer-events-none select-none"
      style={{ width: size, height: size }}
    >
      <Icon className="w-full h-full text-amber-200 drop-shadow" />
    </span>
  )
}

export function MotionRings({
  sport,
  variant = "story",
  size = 64,
  animated = true,
  children,
  className,
  onClick,
}: MotionRingsProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(true)

  // IntersectionObserver para pausar animações fora da área visível (PWA & battery safe)
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setIsVisible(entry.isIntersecting)
        }
      },
      { threshold: 0.1 },
    )

    observer.observe(el)
    return () => {
      observer.disconnect()
    }
  }, [])

  const sportIconDef = resolveSportIcon(sport)

  // Dimensões proporcionais ao núcleo (diâmetro do núcleo = `size`)
  // Para size=64: total do container ~ 84px (+10px de anel de cada lado)
  const ringOffset = Math.max(8, Math.round(size * 0.16))
  const outerDiameter = size + ringOffset * 2
  const chipSize = Math.max(16, Math.round(size * 0.28))

  const isUnread = variant === "story-unread"
  const isMyStory = variant === "my-story"

  // Configuração de animação respeitando visibilidade e prop
  const shouldAnimate = animated && isVisible

  return (
    <div
      ref={containerRef}
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center select-none cursor-pointer group",
        className,
      )}
      style={{ width: outerDiameter, height: outerDiameter }}
    >
      {/* 1. ANEL EXTERNO: ROXO SERENITY (#a855f7 / purple-500) */}
      <div
        className={cn(
          "absolute inset-0 rounded-full border pointer-events-none transition-all duration-300",
          isUnread
            ? "border-purple-400/80 shadow-[0_0_18px_rgba(168,85,247,0.55)]"
            : isMyStory
              ? "border-purple-500/40 border-dashed shadow-[0_0_12px_rgba(168,85,247,0.25)]"
              : "border-purple-500/35 shadow-[0_0_10px_rgba(168,85,247,0.2)]",
          shouldAnimate &&
            "motion-safe:animate-[spin_24s_linear_infinite] group-hover:[animation-duration:12s]",
        )}
        style={{
          background: isUnread
            ? "radial-gradient(circle, transparent 65%, rgba(147, 51, 234, 0.12) 85%, rgba(168, 85, 247, 0.28) 100%)"
            : "radial-gradient(circle, transparent 68%, rgba(147, 51, 234, 0.05) 88%, rgba(168, 85, 247, 0.15) 100%)",
        }}
      >
        {/* CHIP ORBITAL 1: Símbolo oficial GoPlay no Anel Roxo */}
        <div
          className={cn(
            "absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full flex items-center justify-center border transition-transform duration-300",
            isUnread
              ? "bg-gradient-to-br from-purple-700 via-purple-900 to-[#1f0f38] border-purple-300 shadow-[0_0_10px_rgba(192,132,252,0.85)]"
              : "bg-gradient-to-br from-purple-800 to-[#1f0f38] border-purple-400/70 shadow-[0_0_6px_rgba(192,132,252,0.5)]",
          )}
          style={{ width: chipSize, height: chipSize }}
          title="GoPlay Portal"
        >
          <GoplayIcon className="w-2.5 h-2.5 text-amber-300 drop-shadow" />
        </div>

        {/* CHIP ORBITAL SECUNDÁRIO (Brilho Serenity no fundo) */}
        {isUnread && (
          <div
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full flex items-center justify-center bg-purple-950/90 border border-purple-400/80 shadow-[0_0_8px_rgba(192,132,252,0.7)]"
            style={{ width: chipSize * 0.7, height: chipSize * 0.7 }}
          >
            <span className="text-[8px] text-purple-200">✦</span>
          </div>
        )}
      </div>

      {/* 2. ANEL INTERMEDIÁRIO: DOURADO SOFT (#f59e0b / amber-500) COM ROTAÇÃO REVERSA */}
      <div
        className={cn(
          "absolute rounded-full border pointer-events-none transition-all duration-300",
          isUnread
            ? "border-amber-400/90 shadow-[0_0_18px_rgba(245,158,11,0.55)]"
            : isMyStory
              ? "border-amber-400/40 border-dashed"
              : "border-amber-400/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]",
          shouldAnimate &&
            "animate-spin-reverse group-hover:[animation-duration:9s]",
        )}
        style={{
          inset: Math.max(3, Math.round(ringOffset * 0.35)),
          background: isUnread
            ? "radial-gradient(circle, transparent 68%, rgba(217, 119, 6, 0.08) 88%, rgba(245, 158, 11, 0.22) 100%)"
            : "radial-gradient(circle, transparent 70%, rgba(217, 119, 6, 0.04) 90%, rgba(245, 158, 11, 0.12) 100%)",
        }}
      >
        {/* CHIP ORBITAL 2: Ícone da Modalidade Esportiva no Anel Dourado */}
        {sport && (
          <div
            className={cn(
              "absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full flex items-center justify-center border transition-transform duration-300",
              isUnread
                ? "bg-gradient-to-br from-amber-500 via-amber-700 to-[#2c1a06] border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.85)]"
                : "bg-gradient-to-br from-amber-600 to-[#2c1a06] border-amber-300/80 shadow-[0_0_6px_rgba(251,191,36,0.5)]",
            )}
            style={{ width: chipSize, height: chipSize }}
            title={sport}
          >
            <SportChipIcon icon={sportIconDef.icon} size={chipSize * 0.62} />
          </div>
        )}

        {/* CHIP ORBITAL DOURADO SECUNDÁRIO (Para novos stories) */}
        {isUnread && (
          <div
            className="absolute -top-1 left-2 rounded-full flex items-center justify-center bg-amber-950/90 border border-amber-300/80 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
            style={{ width: chipSize * 0.7, height: chipSize * 0.7 }}
          >
            <span className="text-[8px] text-amber-200">⚡</span>
          </div>
        )}
      </div>

      {/* 3. AURA LUMINOSA RESIDUAL DO NÚCLEO */}
      <div
        className={cn(
          "absolute rounded-full pointer-events-none transition-opacity duration-300",
          isUnread
            ? "bg-gradient-to-tr from-purple-600/35 via-amber-400/25 to-purple-500/35 blur-sm opacity-100"
            : isMyStory
              ? "bg-gradient-to-tr from-purple-600/15 via-amber-400/10 to-purple-500/15 blur-sm opacity-60"
              : "bg-gradient-to-tr from-purple-600/15 via-amber-400/10 to-purple-500/15 blur-sm opacity-40 group-hover:opacity-80",
          shouldAnimate && isUnread && "motion-safe:animate-pulse",
        )}
        style={{
          width: size + 6,
          height: size + 6,
        }}
      />

      {/* 4. NÚCLEO CIRCULAR CENTRAL COM A FOTOGRAFIA ORIGINAL DO ATLETA */}
      <div
        className={cn(
          "relative z-10 rounded-full overflow-hidden flex items-center justify-center transition-all duration-300 border-2",
          isUnread
            ? "border-amber-300/90 shadow-[0_0_16px_rgba(245,158,11,0.5)] group-hover:scale-105 group-hover:border-amber-200"
            : isMyStory
              ? "border-purple-400/50 group-hover:scale-105"
              : "border-purple-500/40 group-hover:scale-105 group-hover:border-amber-400/70",
          shouldAnimate &&
            isUnread &&
            "motion-safe:animate-[pulse_3s_ease-in-out_infinite]",
        )}
        style={{ width: size, height: size }}
      >
        {children}
      </div>
    </div>
  )
}
