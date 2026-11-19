/**
 * GoPlay Stories — manipulação direta da foto no editor (padrão Instagram).
 *
 * Gestos diretos, sem menus de direção:
 * - 1 dedo (ou mouse): arrasta a foto livremente no quadro;
 * - 2 dedos: pinça = escala, e o movimento angular dos dedos = rotação;
 * - Duplo toque / duplo clique: enquadra automaticamente (reset ao quadro);
 * - Duplo toque só dispara no 1º dedo — o POUSAR do 2º dedo nunca reseta;
 * - Mouse: roda do mouse = escala.
 *
 * Enquadramento "fit" (estilo WhatsApp/Instagram): a foto aparece COMPLETA
 * dentro do quadro 9:16 (object-contain) — nada é cortado. As laterais vazias
 * mostram a própria foto desfocada (fundo blur), igual no visualizador.
 *
 * O DOWN do 1º dedo vem do handler React; os MOVES/UPS (e o DOWN do 2º dedo,
 * mesmo pousando sobre uma figurinha) são processados em listeners de WINDOW —
 * é isso que garante a pinça de dois dedos em qualquer posição.
 *
 * A transformação é persistida no elemento type="photo" (story-elements.ts) —
 * x/y do centro normalizados 0..1 relativos ao frame, scale e rotationDeg — e é
 * respeitada pelo StoryViewerModal/StoryCreativeRenderer ao publicar/visualizar.
 */

import React, { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { type StoryGestureLockRef } from "./StoryCreativeLayer"

/** Transformação da foto: posição do centro, escala e rotação. */
export interface PhotoTransform {
  /** Posição do centro da foto, normalizada 0..1 relativa ao frame. */
  x: number
  y: number
  /** Multiplicador de tamanho em relação ao ajuste inicial (fit: foto completa). */
  scale: number
  /** Rotação em graus (-180..180). */
  rotationDeg: number
}

/** Transformação padrão: centrada, sem zoom e sem rotação. */
export const DEFAULT_PHOTO_TRANSFORM: PhotoTransform = {
  x: 0.5,
  y: 0.5,
  scale: 1,
  rotationDeg: 0,
}

const MIN_SCALE = 0.5
const MAX_SCALE = 4
const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_RADIUS_PX = 40
/** Ângulo mínimo entre dedos para começar a girar (evita tremor no início). */
const ROTATE_START_DIST = 24

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v))

const wrapRotation = (deg: number) => {
  let d = deg
  while (d > 180) d -= 360
  while (d < -180) d += 360
  return Math.round(d * 10) / 10
}

/** Ponto na tela (px), usado para rastrear dedos/mouse do gesto. */
interface GesturePoint {
  x: number
  y: number
}

interface GestureState {
  /** Ponteiros ativos (dedos / mouse). */
  pointers: Map<number, GesturePoint>
  /** Referência capturada quando o gesto virou ativo (1 ponteiro ou 2). */
  startPos: PhotoTransform
  startDist: number
  startAngle: number
  startMid: GesturePoint
  /** Ponto do primeiro toque (base do arraste de 1 dedo). */
  dragOrigin: GesturePoint | null
  lastTapTime: number
  lastTapX: number
  lastTapY: number
}

const freshGesture = (): GestureState => ({
  pointers: new Map(),
  startPos: { ...DEFAULT_PHOTO_TRANSFORM },
  startDist: 0,
  startAngle: 0,
  startMid: { x: 0, y: 0 },
  dragOrigin: null,
  lastTapTime: 0,
  lastTapX: 0,
  lastTapY: 0,
})

interface StoryPhotoLayerProps {
  /** URL da foto/vídeo de fundo manipulável. */
  src: string
  /** true quando a mídia é vídeo (elemento <video> em vez de <img>). */
  isVideo?: boolean
  transform: PhotoTransform
  onChange: (t: PhotoTransform) => void
  /** Desabilita gestos (durante a publicação, por exemplo). */
  disabled?: boolean
  /** Trava compartilhada com EditableElementLayer (quem é dono do gesto multitouch). */
  gestureLockRef?: StoryGestureLockRef
  /** Chamado quando um gesto começa (para desselecionar elementos, p. ex.). */
  onGestureStart?: () => void
  /**
   * true quando há um elemento (figurinha/texto) SELECIONADO: a foto recua
   * e não disputa o gesto — arrastar no quadro move o elemento selecionado.
   */
  paused?: boolean
}

/**
 * Camada da foto dentro do quadro de edição. Ocupa o quadro inteiro e absorve
 * os gestos sobre ele — os elementos de texto/figurinha ficam em uma camada
 * ACIMA desta (EditableElementLayer), então continuam selecionáveis.
 */
export function StoryPhotoLayer({
  src,
  isVideo = false,
  transform,
  onChange,
  disabled = false,
  gestureLockRef,
  onGestureStart,
  paused = false,
}: StoryPhotoLayerProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const gestureRef = useRef<GestureState>(freshGesture())
  const transformRef = useRef(transform)
  transformRef.current = transform
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled || paused
  const onGestureStartRef = useRef(onGestureStart)
  onGestureStartRef.current = onGestureStart
  const [dragging, setDragging] = useState(false)

  /** Duplo toque: enquadra automaticamente (reset ao quadro). */
  const fitToFrame = useCallback(() => {
    onChangeRef.current({ ...DEFAULT_PHOTO_TRANSFORM })
  }, [])

  /** Captura a referência da pinça a partir dos dois ponteiros atuais. */
  const capturePinchReference = useCallback((g: GestureState) => {
    const pts = Array.from(g.pointers.values())
    const [p0, p1] = pts
    if (!p0 || !p1) return
    g.startDist = Math.hypot(p1.x - p0.x, p1.y - p0.y)
    g.startAngle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI
    g.startMid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
    g.startPos = { ...transformRef.current }
    g.dragOrigin = { ...g.startMid }
  }, [])

  /** DOWN: registra o ponteiro e decide o modo do gesto (drag vs pinça). */
  const processPointerDown = useCallback(
    (
      pointerId: number,
      clientX: number,
      clientY: number,
      target: EventTarget | null,
    ) => {
      if (disabledRef.current) return
      const g = gestureRef.current
      // Foto é nova no gesto? Se a trava pertence a um elemento, não participa.
      const isFresh = g.pointers.size === 0
      if (
        isFresh &&
        gestureLockRef?.current &&
        gestureLockRef.current !== "photo"
      ) {
        return
      }

      try {
        frameRef.current?.setPointerCapture?.(pointerId)
      } catch {
        /* captura indisponível: gestos seguem por bubbling */
      }
      g.pointers.set(pointerId, { x: clientX, y: clientY })

      // ---- Duplo toque: enquadra automaticamente ----
      const now = Date.now()
      const distFromLastTap = Math.hypot(
        clientX - g.lastTapX,
        clientY - g.lastTapY,
      )
      if (
        g.pointers.size === 1 &&
        now - g.lastTapTime < DOUBLE_TAP_MS &&
        distFromLastTap < DOUBLE_TAP_RADIUS_PX
      ) {
        fitToFrame()
        g.lastTapTime = 0
        g.pointers.clear()
        g.dragOrigin = null
        setDragging(false)
        return
      }
      g.lastTapTime = now
      g.lastTapX = clientX
      g.lastTapY = clientY

      if (g.pointers.size === 1) {
        g.startPos = { ...transformRef.current }
        g.dragOrigin = { x: clientX, y: clientY }
        g.startDist = 0
        g.startAngle = 0
        if (gestureLockRef) gestureLockRef.current = "photo"
        setDragging(true)
        onGestureStartRef.current?.()
      } else if (g.pointers.size === 2) {
        capturePinchReference(g)
        setDragging(false)
        onGestureStartRef.current?.()
      }
      void target
    },
    [capturePinchReference, fitToFrame, gestureLockRef],
  )

  /** MOVE: pinça (2 dedos) ou arraste (1 dedo), relativo ao frame. */
  const processPointerMove = useCallback(
    (pointerId: number, clientX: number, clientY: number) => {
      if (disabledRef.current) return
      const g = gestureRef.current
      if (!g.pointers.has(pointerId)) return
      g.pointers.set(pointerId, { x: clientX, y: clientY })

      const frame = frameRef.current
      if (!frame) return
      const rect = frame.getBoundingClientRect()
      const w = rect.width || 1
      const h = rect.height || 1

      // ---- 2 dedos: pinça = escala + rotação; centro da pinça também move ----
      if (g.pointers.size >= 2) {
        const pts = Array.from(g.pointers.values())
        const [p0, p1] = pts
        if (!p0 || !p1) return
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y)
        const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI
        const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }
        if (g.startDist < ROTATE_START_DIST) {
          // Dedos chegaram muito juntos: recalibra a referência
          capturePinchReference(g)
          if (g.startDist < ROTATE_START_DIST) return
        }
        const scale = clamp(
          g.startPos.scale * (dist / g.startDist),
          MIN_SCALE,
          MAX_SCALE,
        )
        const rotationDeg = wrapRotation(
          g.startPos.rotationDeg + (angle - g.startAngle),
        )
        onChangeRef.current({
          x: clamp(g.startPos.x + (mid.x - g.startMid.x) / w, 0, 1),
          y: clamp(g.startPos.y + (mid.y - g.startMid.y) / h, 0, 1),
          scale,
          rotationDeg,
        })
        return
      }

      // ---- 1 dedo (ou mouse): arrastar ----
      const origin = g.dragOrigin
      if (!origin) return
      const t = g.startPos
      onChangeRef.current({
        ...t,
        x: clamp(t.x + (clientX - origin.x) / w, 0, 1),
        y: clamp(t.y + (clientY - origin.y) / h, 0, 1),
      })
    },
    [capturePinchReference],
  )

  /** UP/CANCEL: remove o ponteiro e recalibra se sobrou 1 dedo. */
  const processPointerUp = useCallback(
    (pointerId: number) => {
      const g = gestureRef.current
      if (!g.pointers.has(pointerId)) return
      g.pointers.delete(pointerId)
      if (gestureLockRef?.current === "photo" && g.pointers.size === 0) {
        gestureLockRef.current = null
      }
      if (g.pointers.size === 0) {
        setDragging(false)
        g.dragOrigin = null
        g.startDist = 0
        g.startAngle = 0
      } else if (g.pointers.size === 1) {
        // Voltou de 2 para 1 dedo: recalibra a referência de arraste
        const remaining = Array.from(g.pointers.values())[0]
        g.startPos = { ...transformRef.current }
        g.dragOrigin = { x: remaining.x, y: remaining.y }
        g.startDist = 0
        g.startAngle = 0
      }
    },
    [gestureLockRef],
  )

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled || paused) return
    e.stopPropagation()
    processPointerDown(e.pointerId, e.clientX, e.clientY, e.target)
  }
  const handlePointerMove = (e: React.PointerEvent) =>
    processPointerMove(e.pointerId, e.clientX, e.clientY)
  const handlePointerUp = (e: React.PointerEvent) =>
    processPointerUp(e.pointerId)

  /**
   * Listeners de WINDOW (montados uma vez): processam o DOWN do 2º dedo mesmo
   * pousado FORA desta camada (sobre uma figurinha, p. ex.) e todos os
   * MOVES/UPS do gesto ativo — a pinça de dois dedos funciona em qualquer
   * posição, inclusive com um dedo sobre a figurinha.
   */
  useEffect(() => {
    const onWindowPointerDown = (e: PointerEvent) => {
      if (disabledRef.current) return
      const g = gestureRef.current
      // Foto pausada (elemento selecionado): não inicia nem entra em gesto.
      if (paused) return
      // Só participa o 2º dedo de um gesto de foto já ativo.
      if (!g || g.pointers.size !== 1 || g.pointers.has(e.pointerId)) return
      if (gestureLockRef?.current !== "photo") return
      const target = e.target as HTMLElement | null
      // Controles (toolbar/botões/inputs) nunca entram no gesto.
      if (
        target?.closest("button, [data-no-gesture], input, select, textarea")
      ) {
        return
      }
      processPointerDown(e.pointerId, e.clientX, e.clientY, e.target)
    }

    const onWindowPointerMove = (e: PointerEvent) =>
      processPointerMove(e.pointerId, e.clientX, e.clientY)

    const onWindowPointerUp = (e: PointerEvent) => processPointerUp(e.pointerId)

    window.addEventListener("pointerdown", onWindowPointerDown, true)
    window.addEventListener("pointermove", onWindowPointerMove)
    window.addEventListener("pointerup", onWindowPointerUp)
    window.addEventListener("pointercancel", onWindowPointerUp)
    return () => {
      window.removeEventListener("pointerdown", onWindowPointerDown, true)
      window.removeEventListener("pointermove", onWindowPointerMove)
      window.removeEventListener("pointerup", onWindowPointerUp)
      window.removeEventListener("pointercancel", onWindowPointerUp)
    }
  }, [
    paused,
    disabled,
    gestureLockRef,
    processPointerDown,
    processPointerMove,
    processPointerUp,
  ])

  // ---- Mouse: roda = escala (listener nativo não-passivo p/ preventDefault) ----
  useEffect(() => {
    const el = frameRef.current
    if (!el || disabled) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const t = transformRef.current
      const factor = e.deltaY < 0 ? 1.06 : 1 / 1.06
      onChangeRef.current({
        ...t,
        scale: clamp(t.scale * factor, MIN_SCALE, MAX_SCALE),
      })
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [disabled])

  // ---- Duplo clique (mouse): enquadra automaticamente ----
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (disabled || paused) return
    e.preventDefault()
    fitToFrame()
  }

  return (
    <div
      ref={frameRef}
      className={cn(
        "absolute inset-0 overflow-hidden touch-none",
        disabled || paused
          ? "cursor-default"
          : dragging
            ? "cursor-grabbing"
            : "cursor-grab",
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
    >
      {/* Fundo do modo "fit": a própria foto desfocada preenche o quadro
          INTEIRO atrás da foto nítida (estilo WhatsApp/redes sociais) — sem
          NENHUMA faixa preta.
          Implementação: DIV com background-image "cover" EXPANDIDO para fora
          do quadro (inset negativo de 64px). Assim o degradê natural do filtro
          de blur nas bordas acontece FORA do quadro visível — antes, um <img>
          com inset-0 + filter + scale-125 deixava a borda do raster sem
          pintura em alguns Androids (faixa preta no topo). Sem transform de
          escala: o layer é rasterizado uma única vez e cobre sempre. */}
      {!isVideo && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute select-none"
          style={{
            top: -120,
            left: -120,
            right: -120,
            bottom: -120,
            backgroundColor: "#101013",
            backgroundImage: `url("${src}")`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(28px) brightness(0.65) saturate(1.15)",
            transform: "translateZ(0)",
          }}
        />
      )}
      <div
        className="absolute left-1/2 top-1/2 h-full w-full will-change-transform"
        style={{
          transform: `translate(calc(-50% + ${(transform.x - 0.5) * 100}%), calc(-50% + ${(transform.y - 0.5) * 100}%)) rotate(${transform.rotationDeg}deg) scale(${transform.scale})`,
        }}
      >
        {isVideo ? (
          <video
            src={src}
            muted
            playsInline
            className="pointer-events-none h-full w-full select-none object-contain"
          />
        ) : (
          <img
            src={src}
            alt=""
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-contain"
          />
        )}
      </div>
    </div>
  )
}
