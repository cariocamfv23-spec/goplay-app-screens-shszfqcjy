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
 * - Flip 3D frente-e-verso (~4s por face, 8s por ciclo completo), estilo
 *   carta de baralho — ritmo mais frequente a pedido do usuário;
 * - Respeita prefers-reduced-motion ("Remover animações"): o flip pausa
 *   e a carta fica parada na FRENTE — sem afetar a bola girante pós-
 *   "Olá, Carioca" (que gira via requestAnimationFrame em JavaScript).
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
      </span>
    </span>
  )
}
