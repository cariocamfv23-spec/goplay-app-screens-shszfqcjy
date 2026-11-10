import React, { useEffect, useState, useMemo } from "react"
import { resolveRingSportArt } from "./ring-sport-family"
import { GoplayIcon } from "@/components/GoplayIcon"
import { cn } from "@/lib/utils"
import { STORY_PORTAL_OPENING_DURATION_MS } from "@/lib/story-timing"

interface StoryPortalOpeningProps {
  sport?: string | null
  active: boolean
  thumbUrl?: string | null
  authorName?: string
  onComplete?: () => void
}

/**
 * Fases da abertura Portal Opening 2.0 (Duração total 4500ms):
 *
 * - ETAPA 1 (0ms - 900ms): PORTAL — Entrada visual com fundo escuro premium e iluminação Roxo Serenity (rgba(124,111,232,...))
 * - ETAPA 2 (900ms - 1800ms): IDENTIDADE GOPLAY — Símbolo oficial GoPlay em tamanho central destacado (SVG oficial preservado)
 * - ETAPA 3 (1800ms - 2800ms): UNIVERSO ESPORTIVO — Anéis orbitais roxos e dourados com movimento suave e perceptível + arte da modalidade esportiva oficial (ring-sport-*)
 * - ETAPA 4 (2800ms - 3800ms): EXPANSÃO — Expansão progressiva do portal com partículas douradas discretas e sensação de profundidade 3D
 * - ETAPA 5 (3800ms - 4500ms): REVELAÇÃO — O portal expande até preencher a tela e faz transição suave para a foto/vídeo do Story (disparando onComplete)
 */
export type PortalStage = "idle" | "stage1_portal" | "stage2_identity" | "stage3_sport" | "stage4_expansion" | "stage5_reveal"

export function StoryPortalOpening({
  sport,
  active,
  thumbUrl,
  authorName,
  onComplete,
}: StoryPortalOpeningProps) {
  const [stage, setStage] = useState<PortalStage>("idle")

  const sportArtDef = useMemo(() => {
    return resolveRingSportArt(sport)
  }, [sport])

  const SportArtComponent = sportArtDef.Art

  useEffect(() => {
    if (!active) {
      setStage("idle")
      return
    }

    // Acessibilidade: prefers-reduced-motion ("Remover animações")
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (prefersReducedMotion) {
      const timer = setTimeout(() => {
        onComplete?.()
      }, 50)
      return () => clearTimeout(timer)
    }

    // Cronograma cinematográfico das 5 etapas encadeadas:
    // Total: 4500ms (STORY_PORTAL_OPENING_DURATION_MS)
    // Etapa 1: 0ms
    // Etapa 2: 900ms
    // Etapa 3: 1800ms
    // Etapa 4: 2800ms
    // Etapa 5: 3800ms
    // Conclusão: 4500ms -> onComplete()
    setStage("stage1_portal")

    const tStage2 = setTimeout(() => {
      setStage("stage2_identity")
    }, 900)

    const tStage3 = setTimeout(() => {
      setStage("stage3_sport")
    }, 1800)

    const tStage4 = setTimeout(() => {
      setStage("stage4_expansion")
    }, 2800)

    const tStage5 = setTimeout(() => {
      setStage("stage5_reveal")
    }, 3800)

    const tComplete = setTimeout(() => {
      onComplete?.()
    }, STORY_PORTAL_OPENING_DURATION_MS)

    return () => {
      clearTimeout(tStage2)
      clearTimeout(tStage3)
      clearTimeout(tStage4)
      clearTimeout(tStage5)
      clearTimeout(tComplete)
    }
  }, [active, onComplete])

  if (!active || stage === "idle") {
    return null
  }

  const isStage1 = stage === "stage1_portal"
  const isStage2 = stage === "stage2_identity"
  const isStage3 = stage === "stage3_sport"
  const isStage4 = stage === "stage4_expansion"
  const isStage5 = stage === "stage5_reveal"

  return (
    <div
      aria-label="Abrindo Portal GoPlay 2.0"
      className={cn(
        "absolute inset-0 z-50 pointer-events-none flex items-center justify-center overflow-hidden select-none transition-opacity duration-700 ease-out",
        isStage5 ? "opacity-0" : "opacity-100",
      )}
      style={{
        backgroundColor: "#07070c",
      }}
    >
      {/* =================================================================== */}
      {/* ETAPA 1 & Fundo: Iluminação Roxo Serenity e Dourado Soft          */}
      {/* =================================================================== */}
      <div
        className={cn(
          "absolute rounded-full pointer-events-none transition-all duration-1000 ease-out",
          isStage1 && "w-[120vw] h-[120vw] scale-75 opacity-70",
          isStage2 && "w-[140vw] h-[140vw] scale-90 opacity-85",
          isStage3 && "w-[160vw] h-[160vw] scale-100 opacity-95",
          isStage4 && "w-[200vw] h-[200vw] scale-125 opacity-100",
          isStage5 && "w-[260vw] h-[260vw] scale-150 opacity-0",
        )}
        style={{
          background:
            "radial-gradient(circle, rgba(124,111,232,0.65) 0%, rgba(124,111,232,0.38) 28%, rgba(245,158,11,0.22) 52%, rgba(7,7,12,0.95) 75%)",
          filter: "blur(32px)",
        }}
      />

      {/* Halo de pulso central Serenity */}
      <div
        className={cn(
          "absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full pointer-events-none transition-all duration-1000 ease-out",
          isStage1 && "scale-75 opacity-50",
          (isStage2 || isStage3) && "scale-100 opacity-80",
          isStage4 && "scale-140 opacity-100",
          isStage5 && "scale-200 opacity-0",
        )}
        style={{
          background:
            "radial-gradient(circle, rgba(124,111,232,0.5) 0%, rgba(245,158,11,0.25) 45%, transparent 70%)",
          filter: "blur(20px)",
        }}
      />

      {/* =================================================================== */}
      {/* ETAPA 3 & 4: Anéis Orbitais Roxos e Dourados em Grande Escala       */}
      {/* =================================================================== */}
      {/* Anel Orbital 1: Roxo Serenity sólido com glow */}
      <div
        className={cn(
          "absolute rounded-full border-2 border-purple-400/60 pointer-events-none transition-all duration-1000 ease-out",
          isStage1 && "w-44 h-44 scale-75 opacity-30",
          isStage2 && "w-60 h-60 scale-90 opacity-60 border-purple-400/70",
          isStage3 &&
            "w-72 h-72 sm:w-84 sm:h-84 scale-100 opacity-90 border-purple-400/90 shadow-[0_0_40px_rgba(124,111,232,0.8)]",
          isStage4 &&
            "w-[90vw] h-[90vw] max-w-[420px] max-h-[420px] scale-115 opacity-100 border-purple-300 shadow-[0_0_60px_rgba(124,111,232,1)]",
          isStage5 && "w-[160vw] h-[160vw] scale-150 opacity-0",
        )}
      />

      {/* Anel Orbital 2: Dourado pontilhado com rotação elegante */}
      <div
        className={cn(
          "absolute rounded-full border-2 border-dashed border-amber-400/70 pointer-events-none transition-all duration-1000 ease-out",
          isStage1 && "w-56 h-56 scale-75 opacity-20 rotate-0",
          isStage2 && "w-72 h-72 scale-90 opacity-50 rotate-15",
          isStage3 &&
            "w-80 h-80 sm:w-96 sm:h-96 scale-100 opacity-85 rotate-45 border-amber-300 shadow-[0_0_35px_rgba(245,158,11,0.6)]",
          isStage4 &&
            "w-[110vw] h-[110vw] max-w-[480px] max-h-[480px] scale-120 opacity-100 rotate-90 border-amber-200 shadow-[0_0_50px_rgba(245,158,11,0.8)]",
          isStage5 && "w-[180vw] h-[180vw] scale-160 opacity-0 rotate-180",
        )}
      />

      {/* Anel Orbital 3: Aura externa Roxo Serenity com traço fino */}
      <div
        className={cn(
          "absolute rounded-full border border-purple-300/40 pointer-events-none transition-all duration-1000 ease-out",
          (isStage1 || isStage2) && "w-80 h-80 scale-50 opacity-0",
          isStage3 &&
            "w-96 h-96 sm:w-[440px] sm:h-[440px] scale-100 opacity-60",
          isStage4 &&
            "w-[130vw] h-[130vw] max-w-[540px] max-h-[540px] scale-120 opacity-80 border-purple-300/70",
          isStage5 && "w-[200vw] h-[200vw] scale-150 opacity-0",
        )}
        style={{
          boxShadow: "0 0 30px rgba(124,111,232,0.4)",
        }}
      />

      {/* =================================================================== */}
      {/* ETAPA 4: Partículas Douradas Discretas com Profundidade 3D          */}
      {/* =================================================================== */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(
          (deg, i) => {
            const rad = (deg * Math.PI) / 180
            // Distância dinâmica conforme o estágio
            let dist = 60
            if (isStage1) dist = 50
            if (isStage2) dist = 90
            if (isStage3) dist = 140
            if (isStage4) dist = 185
            if (isStage5) dist = 260

            const x = Math.cos(rad) * dist
            const y = Math.sin(rad) * dist

            const isGold = i % 2 === 0
            const particleSize = isGold
              ? "w-2.5 h-2.5 sm:w-3 sm:h-3"
              : "w-2 h-2 sm:w-2.5 sm:h-2.5"

            return (
              <div
                key={deg}
                className={cn(
                  "absolute rounded-full transition-all duration-700 ease-out",
                  particleSize,
                  isGold
                    ? "bg-amber-300 shadow-[0_0_12px_rgba(245,158,11,1)]"
                    : "bg-purple-300 shadow-[0_0_10px_rgba(168,85,247,1)]",
                  isStage1 && "opacity-20 scale-50",
                  isStage2 && "opacity-60 scale-75",
                  isStage3 && "opacity-85 scale-100",
                  isStage4 && "opacity-100 scale-125",
                  isStage5 && "opacity-0 scale-150",
                )}
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                }}
              />
            )
          },
        )}
      </div>

      {/* =================================================================== */}
      {/* NÚCLEO CENTRAL CINEMATOGRÁFICO                                      */}
      {/* =================================================================== */}
      <div
        className={cn(
          "relative z-10 flex flex-col items-center justify-center transition-all duration-700 ease-out",
          isStage1 && "scale-80 opacity-70",
          isStage2 && "scale-100 opacity-100",
          isStage3 && "scale-105 opacity-100",
          isStage4 && "scale-115 opacity-100",
          isStage5 && "scale-140 opacity-0",
        )}
      >
        {/* ================================================================= */}
        {/* ETAPA 2: Símbolo Oficial GoPlay Destacado (140-160px)              */}
        {/* ================================================================= */}
        <div
          className={cn(
            "relative flex items-center justify-center transition-all duration-700 ease-out",
            isStage2 || isStage1
              ? "opacity-100 scale-100"
              : "opacity-0 scale-90 pointer-events-none hidden",
          )}
        >
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 p-3 rounded-full bg-gradient-to-tr from-purple-600/50 via-amber-400/40 to-purple-500/50 shadow-[0_0_50px_rgba(124,111,232,0.85)] flex items-center justify-center backdrop-blur-md border border-amber-400/50">
            <div className="w-full h-full rounded-full bg-zinc-950/80 flex items-center justify-center p-4">
              <GoplayIcon className="w-full h-full drop-shadow-[0_0_18px_rgba(245,158,11,0.8)]" />
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ETAPA 3 & 4: Universo Esportivo (Anéis + Arte Oficial da Modalidade) */}
        {/* ================================================================= */}
        <div
          className={cn(
            "relative flex flex-col items-center justify-center transition-all duration-700 ease-out",
            isStage3 || isStage4 || isStage5
              ? "opacity-100 scale-100"
              : "opacity-0 scale-90 pointer-events-none hidden",
          )}
        >
          {/* Card / Brasão Esportivo Grande com Thumbnail de Fundo */}
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 rounded-full p-[4px] bg-gradient-to-tr from-purple-500 via-amber-400 to-purple-600 shadow-[0_0_55px_rgba(124,111,232,0.9)] flex items-center justify-center">
            <div className="w-full h-full rounded-full overflow-hidden bg-zinc-950 flex items-center justify-center relative">
              {thumbUrl ? (
                <img
                  src={thumbUrl}
                  alt="Story Thumbnail"
                  className="w-full h-full object-cover filter brightness-75 contrast-110"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-purple-950/80 text-amber-300 font-black text-2xl">
                  GP
                </div>
              )}

              {/* Overlay Serenity profundo */}
              <div className="absolute inset-0 bg-gradient-to-b from-purple-950/40 via-black/40 to-purple-950/70 backdrop-blur-[2px]" />

              {/* Brasão Esportivo Central Grande (ring-sport-*) */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black/75 backdrop-blur-md border-2 border-amber-400/80 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.7)]">
                  <SportArtComponent
                    size={48}
                    className="drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]"
                  />
                </div>
              </div>
            </div>

            {/* Selo GoPlay Oficial e Nome da Modalidade */}
            <div className="absolute -bottom-3.5 bg-zinc-900/95 border border-amber-400/90 rounded-full px-3 py-1 shadow-xl flex items-center gap-1.5 backdrop-blur-md">
              <div className="w-4 h-4 flex items-center justify-center">
                <GoplayIcon className="w-full h-full" />
              </div>
              <span className="text-[11px] font-black tracking-wider uppercase text-amber-300">
                {sportArtDef.label}
              </span>
            </div>
          </div>
        </div>

        {/* Identificação Textual Elegante e Nítida */}
        <div className="mt-7 text-center px-6">
          <p className="text-sm sm:text-base font-bold text-white tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            {authorName || "Atleta GoPlay"}
          </p>
          <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-0.5 rounded-full bg-purple-950/60 border border-purple-400/40">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <p className="text-[11px] text-amber-200/90 font-semibold tracking-wider uppercase">
              {isStage1 && "Conectando ao Portal GoPlay..."}
              {isStage2 && "Identidade Oficial GoPlay"}
              {isStage3 && `Modalidade • ${sportArtDef.label}`}
              {isStage4 && "Expandindo Universo Esportivo..."}
              {isStage5 && "Abertura Concluída"}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
