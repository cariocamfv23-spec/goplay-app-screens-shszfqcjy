/**
 * GoPlay Creative Stories — Fase 2.4
 * Camada DOM leve de elementos criativos, compartilhada entre o editor
 * (CreateStoryDialog) e o visualizador (StoryViewerModal).
 *
 * - Coordenadas 0..1 relativas ao frame da mídia ⇒ responsivo;
 * - fontPx na referência de 420px escalado pela largura real;
 * - transform CSS (translate + rotate + scale) no WRAPPER — sem canvas;
 * - no editor: um wrapper por elemento com gestos diretos (arrastar 1 dedo,
 *   pinça 2 dedos para escala, 2 dedos girando para rotação) — sem menus;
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

/** Ref compartilhada que indica QUEM possui o gesto multitouch ativo. */
export type StoryGestureLockRef = React.MutableRefObject<string | null>

interface ElementVisualProps {
  el: StoryCreativeElement
  frameW: number
  /** Desenha as alças de seleção (somente editor). */
  selected?: boolean
}

export function ElementVisual({ el, frameW, selected }: ElementVisualProps) {
  const scaleFactor = frameW / STORY_REFERENCE_WIDTH || 1

  // A foto NÃO é desenhada como elemento sobreposto: ela é a própria mídia de
  // fundo, transformada por gestos diretos (StoryPhotoLayer no editor e estilo
  // equivalente no visualizador). Aqui apenas ignoramos o elemento photo.
  if (el.type === "photo") return null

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
    // O scale do elemento é aplicado pelo WRAPPER (transform CSS), igual no
    // editor e no visualizador — aqui só o tamanho base escalado pelo frame.
    const size = STORY_STICKER_BASE_PX * scaleFactor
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
  const size = STORY_EMOJI_BASE_PX * scaleFactor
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
/* Editor: wrapper com gestos (drag 1 dedo / pinça + rotação 2 dedos)  */
/* ------------------------------------------------------------------ */

interface EditableElementLayerProps {
  elements: StoryCreativeElement[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, patch: Partial<StoryCreativeElement>) => void
  onEditRequest: (id: string) => void
  onBringForward: (id: string) => void
  onSendBackward: (id: string) => void
  onDelete: (id: string) => void
  /** Trava compartilhada com StoryPhotoLayer (quem dono do gesto multitouch). */
  gestureLockRef?: StoryGestureLockRef
}

/** Distância mínima (px) entre dois toques para ativar gesto multitouch. */
const PINCH_MIN_DISTANCE = 24
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_RADIUS_PX = 40

const clampXY = (v: number) => Math.min(1.08, Math.max(-0.08, v))

/**
 * Editor: camada editável dos elementos criativos (texto/figurinha/emoji).
 *
 * - A RAIZ é pointer-events-none: toques em área livre ATRAVESSAM esta camada
 *   e chegam à foto (StoryPhotoLayer) — arrastar/pinçar a foto funciona em
 *   qualquer ponto livre do quadro;
 * - Cada elemento tem wrapper pointer-events-auto e os eventos sobem para a
 *   raiz, que administra o gesto multi-ponteiro (Pointer Events — funciona no
 *   Android/Chrome e no desktop): 1 dedo arrasta; 2 dedos fazem pinça
 *   (escala) + rotação simultâneas, sem menus de direção;
 * - Duplo toque em texto abre a edição.
 */
export function EditableElementLayer({
  elements,
  selectedId,
  onSelect,
  onChange,
  onEditRequest,
  onBringForward,
  onSendBackward,
  onDelete,
  gestureLockRef,
}: EditableElementLayerProps) {
  const frameRef = React.useRef<HTMLDivElement>(null)
  // estado de gesto em refs para não re-renderizar a cada move
  const gestureRef = useRef<{
    id: string
    pointers: Map<number, { x: number y: number }>
    startX: number
    startY: number
    elX: number
    elY: number
    startDist: number
    startAngle: number
    startScale: number
    startRot: number
  } | null>(null)
  const lastTapRef = useRef({ time: 0, x: 0, y: 0, id: "" })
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

  const clearGesture = () => {
    gestureRef.current = null
    if (gestureLockRef && gestureLockRef.current === gestureRef.current?.id) {
      gestureLockRef.current = null
    }
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement
    // Botões da mini-toolbar (excluir etc.): não iniciam gesto.
    if (target.closest("[data-no-gesture]")) return
    const elWrap = target.closest("[data-el-id]") as HTMLElement | null
    const elId = elWrap?.dataset.elId
    if (!elId) return
    const el = elements.find((x) => x.id === elId)
    if (!el) return

    e.stopPropagation()
    try {
      frameRef.current?.setPointerCapture?.(e.pointerId)
    } catch {
      /* captura indisponível: gestos seguem por bubbling */
    }

    let g = gestureRef.current
    if (!g || g.id !== elId) {
      g = {
        id: elId,
        pointers: new Map(),
        startX: e.clientX,
        startY: e.clientY,
        elX: el.x,
        elY: el.y,
        startDist: 0,
        startAngle: 0,
        startScale: el.scale,
        startRot: el.rotationDeg,
      }
      gestureRef.current = g
    }
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (g.pointers.size === 1) {
      // Trava o gesto para esta camada (foto ignora novos ponteiros).
      if (gestureLockRef) gestureLockRef.current = elId
      onSelect(elId)

      // Duplo toque em texto: abre a edição (padrão Instagram).
      const now = Date.now()
      const lt = lastTapRef.current
      const isDoubleTap =
        lt.id === elId &&
        now - lt.time < DOUBLE_TAP_MS &&
        Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < DOUBLE_TAP_RADIUS_PX
      lastTapRef.current = { time: now, x: e.clientX, y: e.clientY, id: elId }
      if (isDoubleTap && el.type === "text") {
        clearGesture()
        onEditRequest(elId)
      }
    } else if (g.pointers.size === 2) {
      // pinça/rotação: captura a referência dos dois dedos
      const [p0, p1] = Array.from(g.pointers.values())
      g.startDist = Math.max(1, Math.hypot(p1.x - p0.x, p1.y - p0.y))
      g.startAngle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI
      g.startScale = el.scale
      g.startRot = el.rotationDeg
      g.elX = el.x
      g.elY = el.y
      g.startX = (p0.x + p1.x) / 2
      g.startY = (p0.y + p1.y) / 2
      lastTapRef.current = { time: 0, x: 0, y: 0, id: "" }
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    const g = gestureRef.current
    if (!g || !g.pointers.has(e.pointerId)) return
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const w = rect.width || 1
    const h = rect.height || 1

    if (g.pointers.size >= 2) {
      const [p0, p1] = Array.from(g.pointers.values())
      if (!p0 || !p1) return
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y)
      const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI
      if (g.startDist < PINCH_MIN_DISTANCE) {
        // pinça iniciada com dedos muito próximos: recalibra a referência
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
      const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
      const next = {
        scale,
        rotationDeg: Math.round(rot * 10) / 10,
        x: clampXY(g.elX + (mid.x - g.startX) / w),
        y: clampXY(g.elY + (mid.y - g.startY) / h),
      }
      g.elX = next.x
      g.elY = next.y
      onChange(g.id, next)
      return
    }

    // 1 dedo (ou mouse): arrastar
    const next = {
      x: clampXY(g.elX + (e.clientX - g.startX) / w),
      y: clampXY(g.elY + (e.clientY - g.startY) / h),
    }
    g.elX = next.x
    g.elY = next.y
    onChange(g.id, next)
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    const g = gestureRef.current
    if (!g) return
    g.pointers.delete(e.pointerId)
    if (g.pointers.size === 0) {
      if (gestureLockRef && gestureLockRef.current === g.id) {
        gestureLockRef.current = null
      }
      gestureRef.current = null
      return
    }
    // voltou de 2 para 1 dedo: recalibra a referência de arraste
    // (g.elX/g.elY já guardam a última posição aplicada)
    const remaining = Array.from(g.pointers.values())[0]
    g.startX = remaining.x
    g.startY = remaining.y
    g.startDist = 0
    g.startAngle = 0
  }

  return (
    <div
      ref={frameRef}
      className="pointer-events-none absolute inset-0"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {frameW > 0 &&
        elements.map((el) => {
          if (el.type === "photo") return null
          const selected = el.id === selectedId
          return (
            <div
              key={el.id}
              data-el-id={el.id}
              className="pointer-events-auto absolute touch-none select-none"
              style={{
                left: `${el.x * 100}%`,
                top: `${el.y * 100}%`,
                transform: `translate(-50%, -50%) rotate(${el.rotationDeg}deg) scale(${el.scale})`,
                zIndex: 10 + el.layerOrder,
              }}
            >
              <ElementVisual el={el} frameW={frameW} selected={selected} />
              {selected && (
                <div
                  data-no-gesture="true"
                  className="absolute -bottom-11 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/80 px-2 py-1 backdrop-blur"
                >
                  {el.type === "text" && (
                    <button
                      type="button"
                      aria-label="Editar texto"
                      className="h-7 w-7 rounded-full text-xs text-white hover:bg-white/20"
                      onClick={() => onEditRequest(el.id)}
                    >
                      ✎
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Trazer para frente"
                    className="h-7 w-7 rounded-full text-[10px] text-white hover:bg-white/20"
                    onClick={() => onBringForward(el.id)}
                  >
                    ⇧
                  </button>
                  <button
                    type="button"
                    aria-label="Enviar para trás"
                    className="h-7 w-7 rounded-full text-[10px] text-white hover:bg-white/20"
                    onClick={() => onSendBackward(el.id)}
                  >
                    ⇩
                  </button>
                  <button
                    type="button"
                    aria-label="Excluir elemento"
                    className="h-7 w-7 rounded-full text-xs text-red-400 hover:bg-red-500/20"
                    onClick={() => onDelete(el.id)}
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
