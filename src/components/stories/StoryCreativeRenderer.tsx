/**
 * GoPlay Creative Stories — Fase 2.4
 * Camada somente-leitura dos elementos criativos para o visualizador
 * (StoryViewerModal). Renderiza para QUALQUER usuário a partir do JSONB
 * persistido em stories.elements — sem depender do dispositivo do autor.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import { type StoryCreativeElement } from "./story-elements"
import { ElementVisual } from "./StoryCreativeLayer"

interface StoryCreativeRendererProps {
  elements: StoryCreativeElement[] | null
}

/**
 * Mede a largura real do frame da mídia e escala os elementos por ela.
 * Isolado em um componente próprio para o efeito de resize não tocar
 * na árvore do viewer (temporização e mídia ficam 100% intocadas).
 */
export function StoryCreativeRenderer({
  elements,
}: StoryCreativeRendererProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [frameW, setFrameW] = useState(0)

  const measure = useCallback(() => {
    const w = frameRef.current?.clientWidth ?? 0
    setFrameW((prev) => (prev !== w ? w : prev))
  }, [])

  useEffect(() => {
    measure()
    const el = frameRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  if (!elements || elements.length === 0) return null

  return (
    <div
      ref={frameRef}
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
      aria-hidden="true"
    >
      {frameW > 0 &&
        elements.map((el) => (
          <div
            key={el.id}
            className="absolute"
            style={{
              left: `${el.x * 100}%`,
              top: `${el.y * 100}%`,
              transform: `translate(-50%, -50%) rotate(${el.rotationDeg}deg) scale(${el.scale})`,
              zIndex: 10 + el.layerOrder,
            }}
          >
            <ElementVisual el={el} frameW={frameW} />
          </div>
        ))}
    </div>
  )
}
