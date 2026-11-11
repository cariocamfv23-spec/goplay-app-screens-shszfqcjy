/**
 * GoPlay Creative Stories — Fase 2.4
 * Camada DOM leve de elementos criativos, compartilhada entre o editor
 * (CreateStoryDialog) e o visualizador (StoryViewerModal).
 *
 * - Coordendas 0..1 relativas ao frame da mídia ⇒ responsivo;
 * - fontPx na referência de 420px escalado pela largura real;
 * - transform CSS (translate + rotate + scale) — sem canvas, sem blur;
 * - no editor: um wrapper controla drag/pinch/rotate/resize gestual;
 * - no viewer: camada somente-leitura (pointer-events: none).
 */

import React, { useCallback, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import {
  STORY_EMOJI_BASE_PX,
  STORY_REFERENCE_WIDTH,
  STORY_STICKER_BASE_PX,
  STORY_TEXT_FONTS,
  type StoryCreativeElement,
  type StoryTextStyles,
} from "./story-elements"
import { getStickerById } from "./story-stickers"

const BASE_ROTATE_STEP = 3

interface ElementVisualProps {
  el: StoryCreativeElement
  frameW: number
  /** Desenha as alças de seleção (somente editor). */
  selected?: boolean
}

export function ElementVisual({ el, frameW, selected }: ElementVisualProps) {
  const scaleFactor = frameW / STORY_REFERENCE_WIDTH || 1

  if (el.type === "text") {
    const s: StoryTextStyles = el.styles ?? {
      fontFamily: STORY_TEXT_FONTS[0].css,
      fontPx: 28,
      color: "#ffffff",
      bgColor: null,
      outlineColor: "rgba(0,0,0,0.55)",
      bold: true,
      italic: false,
      underline: false,
      align: "center",
    }
    const fontPx = s.fontPx * scaleFactor
    const hasBg = Boolean(s.bgColor)
    const outlineStyle = s.outlineColor
      ? {
          WebkitTextStrokeWidth: "1.5px",
          WebkitTextStrokeColor: s.outlineColor,
          paintOrder: "stroke fill",
        }
      : undefined
    return (
      <div
        className={cn(
          "max-w-[78vw] whitespace-pre-wrap break-words leading-tight",
          selected && "outline-2 outline-dashed outline-white/70",
        )}
        style={{
          fontFamily: s.fontFamily,
          fontSize: `${fontPx}px`,
          color: s.color,
          background: s.bgColor ?? undefined,
          padding: hasBg ? `${fontPx * 0.25}px ${fontPx * 0.5}px` : undefined,
          borderRadius: hasBg ? `${fontPx * 0.35}px` : undefined,
          fontWeight: s.bold ? 700 : 400,
          fontStyle: s.italic ? "italic" : undefined,
          textDecoration: s.underline ? "underline" : undefined,
          textAlign: s.align,
          textShadow: !s.outlineColor
            ? "0 1px 4px rgba(0,0,0,0.55)"
            : undefined,
          ...outlineStyle,
        }}
      >
        {el.content}
      </div>
    )
  }

  if (el.type === "sticker") {
    const size = STORY_STICKER_BASE_PX * el.scale * scaleFactor
    const sticker = getStickerById(el.content)
    if (!sticker) return null
    return (
      <div
        className={cn(
          "select-none",
          selected && "outline-2 outline-dashed outline-white/70",
        )}
        style={{ width: size, height: size }}
      >
        <sticker.Art size={size} className="drop-shadow-lg" />
      </div>
    )
  }

  // emoji
  const size = STORY_EMOJI_BASE_PX * el.scale * scaleFactor
  return (
    <div
      className={cn(
        "select-none leading-none",
        selected && "outline-2 outline-dashed outline-white/70",
      )}
      style={{ fontSize: `${size}px` }}
    >
      {el.content}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Editor: wrapper com gestos (drag / pinch-scale / rotate / resize)   */
/* ------------------------------------------------------------------ */

interface EditableElementLayerProps {
  elements: StoryCreativeElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, patch: Partial<StoryCreativeElement>) => void
  onEditRequest: (id: string) => void
}

/** Distância mínima (px) entre dois toques para ativar gesto multitouch. */
const PINCH_MIN_DISTANCE = 48

export function EditableElementLayer({
  elements,
  selectedId,
  onSelect,
  onChange,
  onEditRequest,
}: EditableElementLayerProps) {
  const frameRef = React.useRef<HTMLDivElement>(null)
  // estado de gesto em refs para não re-renderizar a cada move
  const gestureRef = useRef<{
    id: string
    startX: number
    startY: number
    elX: number
    elY: number
    mode: "drag" | "transform"
    startDist: number
    startAngle: number
    startScale: number
    startRot: number
  } | null>(null)
  const [frameW, setFrameW] = useState(0)

  const measure = useCallback(() => {
    const w = frameRef.current?.clientWidth ?? 0
    setFrameW((prev) => (prev !== w ? w : prev))
  }, [])

  React.useEffect(() => {
    measure()
    const el = frameRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  const beginGesture = (
    e: React.TouchEvent,
    el: StoryCreativeElement,
    mode: "drag" | "transform",
  ) => {
    const touches = e.touches
    const t0 = touches[0]
    const t1 = touches[1]
    const dist =
      mode === "transform" && t0 && t1
        ? Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)
        : 0
    const angle =
      mode === "transform" && t0 && t1
        ? (Math.atan2(t1.clientY - t0.clientY, t1.clientX - t0.clientX) * 180) /
          Math.PI
        : 0
    gestureRef.current = {
      id: el.id,
      startX: t0.clientX,
      startY: t0.clientY,
      elX: el.x,
      elY: el.y,
      mode,
      startDist: dist,
      startAngle: angle,
      startScale: el.scale,
      startRot: el.rotationDeg,
    }
  }

  const onTouchMove = (e: React.TouchEvent) => {
    const g = gestureRef.current
    if (!g) return
    const touches = e.touches
    const t0 = touches[0]
    if (!t0) return
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const w = rect.width || 1
    const h = rect.height || 1

    if (g.mode === "drag" || touches.length < 2) {
      const dx = (t0.clientX - g.startX) / w
      const dy = (t0.clientY - g.startY) / h
      onChange(g.id, {
        x: Math.min(1.08, Math.max(-0.08, g.elX + dx)),
        y: Math.min(1.08, Math.max(-0.08, g.elY + dy)),
      })
      return
    }
    const t1 = touches[1]
    if (!t1) return
    const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)
    const angle =
      (Math.atan2(t1.clientY - t0.clientY, t1.clientX - t0.clientX) * 180) /
      Math.PI
    if (g.startDist < PINCH_MIN_DISTANCE) {
      // pinch iniciado com dedos muito próximos: recalibra a referência
      g.startDist = dist
      g.startAngle = angle
      return
    }
    const scale = Math.min(
      4,
      Math.max(0.2, g.startScale * (dist / g.startDist)),
    )
    let rot = g.startRot + (angle - g.startAngle)
    if (rot > 180) rot -= 360
    if (rot < -180) rot += 360
    onChange(g.id, { scale, rotationDeg: Math.round(rot * 10) / 10 })
  }

  const endGesture = () => {
    gestureRef.current = null
  }

  return (
    <div
      ref={frameRef}
      className="absolute inset-0"
      onTouchStart={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onSelect(null)
      }}
    >
      {frameW > 0 &&
        elements.map((el) => {
          const selected = el.id === selectedId
          return (
            <div
              key={el.id}
              className="absolute touch-none select-none"
              style={{
                left: `${el.x * 100}%`,
                top: `${el.y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${el.rotationDeg}deg)`,
                zIndex: 10 + el.layerOrder,
              }}
              onTouchStart={(e) => {
                e.stopPropagation()
                onSelect(el.id)
                beginGesture(e, el, "drag")
              }}
              onTouchMove={onTouchMove}
              onTouchEnd={endGesture}
              onTouchCancel={endGesture}
              onMouseDown={(e) => {
                e.stopPropagation()
                onSelect(el.id)
                const startX = e.clientX
                const startY = e.clientY
                const startXel = el.x
                const startYel = el.y
                const frame = frameRef.current
                if (!frame) return
                const rect = frame.getBoundingClientRect()
                const w = rect.width || 1
                const h = rect.height || 1
                const onMove = (ev: MouseEvent) => {
                  onChange(el.id, {
                    x: Math.min(
                      1.08,
                      Math.max(-0.08, startXel + (ev.clientX - startX) / w),
                    ),
                    y: Math.min(
                      1.08,
                      Math.max(-0.08, startYel + (ev.clientY - startY) / h),
                    ),
                  })
                }
                const onUp = () => {
                  window.removeEventListener("mousemove", onMove)
                  window.removeEventListener("mouseup", onUp)
                }
                window.addEventListener("mousemove", onMove)
                window.addEventListener("mouseup", onUp)
              }}
            >
              <ElementVisual el={el} frameW={frameW} selected={selected} />
              {selected && (
                <div
                  className="absolute -bottom-11 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/80 px-2 py-1 backdrop-blur"
                  onTouchStart={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Girar"
                    className="h-7 w-7 rounded-full text-sm text-white hover:bg-white/20"
                    onClick={() =>
                      onChange(el.id, {
                        rotationDeg:
                          ((el.rotationDeg + BASE_ROTATE_STEP * 5 + 180) %
                            360) -
                          180,
                      })
                    }
                  >
                    ↻
                  </button>
                  <button
                    type="button"
                    aria-label="Aumentar"
                    className="h-7 w-7 rounded-full text-sm text-white hover:bg-white/20"
                    onClick={() =>
                      onChange(el.id, {
                        scale: Math.min(4, el.scale + 0.1),
                      })
                    }
                  >
                    ＋
                  </button>
                  <button
                    type="button"
                    aria-label="Diminuir"
                    className="h-7 w-7 rounded-full text-sm text-white hover:bg-white/20"
                    onClick={() =>
                      onChange(el.id, {
                        scale: Math.max(0.2, el.scale - 0.1),
                      })
                    }
                  >
                    －
                  </button>
                  <button
                    type="button"
                    aria-label="Editar texto"
                    className="h-7 w-7 rounded-full text-xs text-white hover:bg-white/20"
                    onClick={() => onEditRequest(el.id)}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    aria-label="Trazer para frente"
                    className="h-7 w-7 rounded-full text-[10px] text-white hover:bg-white/20"
                    onClick={() =>
                      onChange(el.id, {
                        layerOrder: 100000,
                      })
                    }
                  >
                    ⇧
                  </button>
                  <button
                    type="button"
                    aria-label="Enviar para trás"
                    className="h-7 w-7 rounded-full text-[10px] text-white hover:bg-white/20"
                    onClick={() =>
                      onChange(el.id, {
                        layerOrder: -1,
                      })
                    }
                  >
                    ⇩
                  </button>
                  <button
                    type="button"
                    aria-label="Excluir elemento"
                    className="h-7 w-7 rounded-full text-xs text-red-400 hover:bg-red-500/20"
                    onClick={() => onChange(el.id, { layerOrder: -999999 })}
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          )
        })}
    </div>
  )
}
