import { cn } from "@/lib/utils"
import { RingFlipCard } from "@/components/profile/RingFlipCard"

interface SportSeparator3DProps {
  sport?: string
  className?: string
  index?: number
}

/**
 * SportSeparator3D — separador ENTRE os Stories no rail da Home.
 *
 * Renderiza a FAMÍLIA NOVA de artes de modalidade (ring-sport-art.tsx /
 * ring-sport-art-2.tsx): traço Dourado Soft com detalhes Roxo Serenity,
 * estilo linha premium — exibida na FRENTE de uma carta que faz flip 3D
 * frente-e-verso (~2.75s por face, ciclo ~5.5s); o VERSO é o símbolo
 * GoPlay em relevo dourado (RingFlipCard), com aura dourada, faíscas
 * flutuantes e reflexo de luz na virada.
 *
 * NÃO afeta: a bola girante pós-"Olá, Carioca" (HomeSportSpinningIcons,
 * giro via requestAnimationFrame em JS) nem o GoplayPlanetIcon.
 */
export function SportSeparator3D({
  sport,
  className,
  index = 0,
}: SportSeparator3DProps) {
  // Se nenhuma modalidade for informada, mantém o espaçamento do rail
  if (!sport)
    return (
      <div className="flex flex-col justify-center h-full pb-4 opacity-30 pointer-events-none select-none">
        <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
      </div>
    )

  return (
    <div
      className={cn(
        "flex flex-col justify-center h-full pb-3 select-none pointer-events-none relative z-10",
        className,
      )}
    >
      {/* Carta flip 3D — um pouco maior ainda a pedido do usuário (34→40px) */}
      <div
        className="relative w-[40px] h-[40px] flex items-center justify-center will-change-transform"
        data-separator-index={index}
      >
        <RingFlipCard sport={sport} size={40} />
      </div>
    </div>
  )
}
