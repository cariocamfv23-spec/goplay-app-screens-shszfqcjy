import React from "react"
import { cn } from "@/lib/utils"
import {
  GoplayGoldReliefSymbol,
  resolveRingSportArt,
  type RingSportArtDefinition,
} from "./ring-sport-family"

/**
 * RingFlipCard — carta de baralho elegante exclusiva dos SEPARADORES entre
 * os Stories no rail da Home (SportSeparator3D).
 *
 * - FRENTE: arte da modalidade da família nova (traço Dourado Soft,
 *   detalhes Roxo Serenity);
 * - VERSO: símbolo oficial GoPlay em relevo dourado;
 * - Flip 3D frente-e-verso (~2.75s por face, ciclo 5.5s), estilo carta
 *   de baralho — ritmo mais rápido a pedido do usuário;
 * - MAGIA (pedido "algo realmente fantástico"): aura dourada pulsante,
 *   faíscas Dourado Soft flutuando e reflexo de luz varrendo a superfície
 *   na virada (carta plástica premium) — definidos em main.css;
 * - Respeita prefers-reduced-motion ("Remover animações"): o flip, o
 *   float, a aura, as faíscas e a varredura de luz pausam — sem afetar a
 *   bola girante pós-"Olá, Carioca" (giro via requestAnimationFrame).
 */

interface RingFlipCardProps {
  /** Modalidade cadastrada no perfil do atleta. */
  sport?: string | null
  /** Tamanho do quadro da carta em pixels. */
  size?: number
  /** Desabilita o flip (uso estático / testes). */
  disabled?: boolean
  className?: string
}

export function RingFlipCard({
  sport,
  size = 20,
  disabled = false,
  className,
}: RingFlipCardProps) {
  const artDef: RingSportArtDefinition = resolveRingSportArt(sport)
  const { Art } = artDef
  const label = artDef.label

  return (
    <span
      className={cn(
        "ring-flip-scene inline-flex items-center justify-center",
        disabled && "ring-flip-paused",
        className,
      )}
      style={{ width: size, height: size }}
      title={label}
    >
      {/* MAGIA: aura/glow dourado suave ao redor da carta */}
      <span className="ring-flip-aura" aria-hidden="true" />

      {/* MAGIA: faíscas Dourado Soft flutuando sutilmente */}
      <span
        className="ring-flip-spark"
        aria-hidden="true"
        style={{ width: 2, height: 2, left: "18%", bottom: "10%" }}
      />
      <span
        className="ring-flip-spark"
        aria-hidden="true"
        style={{ width: 1.5, height: 1.5, left: "62%", bottom: "22%" }}
      />
      <span
        className="ring-flip-spark"
        aria-hidden="true"
        style={{ width: 1.5, height: 1.5, left: "40%", bottom: "2%" }}
      />

      <span className="ring-flip-inner">
        {/* FRENTE — arte da modalidade */}
        <span className="ring-flip-face ring-flip-front">
          <Art size={size} className="w-full h-full" title={label} />
        </span>
        {/* VERSO — símbolo GoPlay em relevo dourado */}
        <span
          className="ring-flip-face ring-flip-back flex items-center justify-center rounded-full"
          style={{
            background:
              "radial-gradient(circle at 32% 28%, #4c1d95 0%, #2e1065 55%, #1f0f38 100%)",
            boxShadow:
              "inset 0 0 0 1px rgba(251,191,36,0.55), 0 0 6px rgba(251,191,36,0.35)",
          }}
        >
          <GoplayGoldReliefSymbol size={Math.round(size * 0.82)} />
        </span>
        {/* MAGIA: reflexo de luz varrendo a superfície na virada */}
        <span className="ring-flip-sheen" aria-hidden="true" />
      </span>
    </span>
  )
}
