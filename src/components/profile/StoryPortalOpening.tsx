import React, { useEffect, useState } from "react"
import {
  resolveRingSportArt,
  GoplayGoldReliefSymbol,
} from "./ring-sport-family"
import { cn } from "@/lib/utils"

interface StoryPortalOpeningProps {
  sport?: string | null
  active: boolean
  thumbUrl?: string | null
  authorName?: string
  onComplete?: () => void
}

/**
 * StoryPortalOpening
 *
 * Efeito cinematográfico de abertura do Story (~1 segundo):
 * 1. Ativação: pulso luminoso nas cores Roxo Serenity (#7C6FE8 / violet-500) e Dourado Soft (#F59E0B / amber-400).
 * 2. Expansão: anéis orbitais concêntricos com rotação e partículas douradas discretas.
 * 3. Revelação: o núcleo / thumbnail cresce suavemente até ocupar a tela (escala e fade sincronizados).
 * 4. Ao término da animação (1s), dispara `onComplete`, liberando a mídia e o temporizador do Story.
 * Respeita prefers-reduced-motion executando completion imediato.
 */
export function StoryPortalOpening({
  sport,
  active,
  thumbUrl,
  authorName,
  onComplete,
}: StoryPortalOpeningProps) {
  const [phase, setPhase] = useState<"idle" | "pulse" | "expand" | "reveal">(
    "idle",
  )

  const sportArtDef = React.useMemo(() => {
    return resolveRingSportArt(sport)
  }, [sport])

  const SportArtComponent = sportArtDef.Art

  useEffect(() => {
    if (!active) {
      setPhase("idle")
      return
    }

    // Se o usuário prefere movimento reduzido, conclui quase que imediatamente
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReducedMotion) {
      const timer = setTimeout(() => {
        onComplete?.()
      }, 50)
      return () => clearTimeout(timer)
    }

    // Cronograma da animação (total ~1000ms):
    // 0ms -> pulse (0-300ms)
    // 300ms -> expand (300-750ms)
    // 750ms -> reveal (750-1000ms)
    // 1000ms -> onComplete
    setPhase("pulse")

    const tExpand = setTimeout(() => {
      setPhase("expand")
    }, 280)

    const tReveal = setTimeout(() => {
      setPhase("reveal")
    }, 720)

    const tComplete = setTimeout(() => {
      onComplete?.()
    }, 1000)

    return () => {
      clearTimeout(tExpand)
      clearTimeout(tReveal)
      clearTimeout(tComplete)
    }
  }, [active, onComplete])

  if (!active || phase === "idle") {
    return null
  }

  return (
    <div
      aria-label="Abrindo Portal GoPlay"
      className={cn(
        "absolute inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden transition-opacity duration-300",
        phase === "reveal" ? "opacity-0" : "opacity-100",
      )}
      style={{
        backgroundColor: "rgba(10, 10, 15, 0.92)",
        backdropFilter: "blur(12px)",
      }}
    >
      {/* 1. Fundo com gradiente radial Serenity + Dourado */}
      <div
        className={cn(
          "absolute w-[220vw] h-[220vw] max-w-[900px] max-h-[900px] rounded-full pointer-events-none transition-transform duration-700 ease-out",
          phase === "pulse" && "scale-75 opacity-70",
          phase === "expand" && "scale-125 opacity-100",
          phase === "reveal" && "scale-150 opacity-0",
        )}
        style={{
          background:
            "radial-gradient(circle, rgba(124,111,232,0.45) 0%, rgba(245,158,11,0.25) 38%, rgba(13,12,29,0) 70%)",
          filter: "blur(24px)",
        }}
      />

      {/* 2. Anéis Orbitais Consecutivos (GoPlay Serenity & Gold) */}
      <div
        className={cn(
          "absolute rounded-full border border-purple-400/40 pointer-events-none transition-all duration-700 ease-out",
          phase === "pulse" && "w-32 h-32 scale-90 opacity-60",
          phase === "expand" &&
            "w-64 h-64 scale-110 opacity-90 border-purple-400/70",
          phase === "reveal" && "w-96 h-96 scale-125 opacity-0",
        )}
        style={{
          boxShadow:
            "0 0 30px rgba(124,111,232,0.5), inset 0 0 20px rgba(124,111,232,0.3)",
        }}
      />

      <div
        className={cn(
          "absolute rounded-full border-2 border-dashed border-amber-400/50 pointer-events-none transition-all duration-700 ease-out",
          phase === "pulse" && "w-44 h-44 scale-95 opacity-50 rotate-12",
          phase === "expand" &&
            "w-80 h-80 scale-105 opacity-80 rotate-45 border-amber-300/80",
          phase === "reveal" &&
            "w-[120vw] h-[120vw] scale-125 opacity-0 rotate-90",
        )}
        style={{
          boxShadow: "0 0 25px rgba(245,158,11,0.4)",
        }}
      />

      {/* 3. Partículas Douradas Discretas (estrelas em órbita) */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
          const rad = (deg * Math.PI) / 180
          const dist = phase === "expand" ? 110 : 60
          const x = Math.cos(rad) * dist
          const y = Math.sin(rad) * dist
          return (
            <div
              key={deg}
              className={cn(
                "absolute rounded-full transition-all duration-500 ease-out",
                i % 2 === 0
                  ? "w-2 h-2 bg-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.9)]"
                  : "w-1.5 h-1.5 bg-purple-300 shadow-[0_0_6px_rgba(168,85,247,0.9)]",
                phase === "reveal" && "opacity-0 scale-150",
              )}
              style={{
                transform: `translate(${x}px, ${y}px)`,
                opacity: phase === "pulse" ? 0.4 : 0.85,
              }}
            />
          )
        })}
      </div>

      {/* 4. Núcleo Central: Miniatura da thumb + Brasão da Modalidade ring-sport */}
      <div
        className={cn(
          "relative z-10 flex flex-col items-center justify-center transition-all duration-700 ease-out",
          phase === "pulse" && "scale-90 opacity-90",
          phase === "expand" && "scale-110 opacity-100",
          phase === "reveal" && "scale-125 opacity-0",
        )}
      >
        <div className="relative w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-purple-500 via-amber-400 to-purple-600 shadow-[0_0_35px_rgba(124,111,232,0.7)] flex items-center justify-center">
          <div className="w-full h-full rounded-full overflow-hidden bg-zinc-950 flex items-center justify-center relative">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt="Story Thumbnail"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-purple-950/60 text-amber-200 font-bold text-lg">
                GP
              </div>
            )}

            {/* Overlay sutil sobre a thumb */}
            <div className="absolute inset-0 bg-purple-950/30 backdrop-blur-[1px]" />

            {/* Ícone da modalidade ring-sport no centro do portal */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/60 flex items-center justify-center shadow-lg transform transition-transform group-hover:scale-105">
                <SportArtComponent size={28} />
              </div>
            </div>
          </div>

          {/* Selo GoPlay Dourado no rodapé do anel */}
          <div className="absolute -bottom-2 bg-zinc-900 border border-amber-400/80 rounded-full px-2 py-0.5 shadow-md flex items-center gap-1">
            <GoplayGoldReliefSymbol size={12} />
            <span className="text-[9px] font-black tracking-wider uppercase text-amber-300">
              {sportArtDef.label}
            </span>
          </div>
        </div>

        {authorName && (
          <div className="mt-4 text-center px-4">
            <p className="text-xs font-semibold text-white/90 drop-shadow">
              {authorName}
            </p>
            <p className="text-[10px] text-amber-300/80 font-medium tracking-wide">
              Portal GoPlay Ativado
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
