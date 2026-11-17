/**
 * GoPlay Motion Avatar — Etapa 2A
 * Sprite do futebolista com recoloração de uniforme: duas camadas em render
 * time — o sheet ORIGINAL (baixa, base) e, sobre ele, os frames recoloridos
 * quando há uniform configurado. A animação nunca é refeita: só a cor dos
 * pixels da máscara muda, preservando luminosidade (HSL), alfa e contornos.
 *
 * - Cache de frames recoloridos por combinação de cores (uniform-recolor.ts):
 *   trocar uma cor não reprocessa os 16 frames (só a primeira vez);
 * - Frame 0 exibido imediatamente: prévia instantânea ao abrir o seletor;
 * - rAF com acumulador de tempo (mesmo padrão do StoryAvatarSprite), pausa
 *   quando fora da tela/aba oculta, respeita prefers-reduced-motion;
 * - SEM uniform: componente degrada para o sprite original (Etapa 1).
 */

import { useEffect, useRef, useState } from "react"
import { getRecoloredFrames, loadSheetWithMasks } from "./uniform-recolor"

export interface UniformColors {
  /** Cor da camisa em hex (#rrggbb) ou "original". */
  shirt: string
  /** Cor do calção em hex ou "original". */
  shorts: string
  /** Cor dos meiões em hex ou "original". */
  socks: string
}

interface StoryAvatarUniformSpriteProps {
  src: string
  cols: number
  rows: number
  frameCount: number
  fps: number
  cellAspect: number
  widthPx: number
  /** Uniforme atual; undefined/null/original = sprite original da Etapa 1. */
  uniform?: UniformColors | null
  staticFrame?: boolean
  paused?: boolean
  className?: string
}

export function isUniformActive(u?: UniformColors | null): boolean {
  if (!u) return false
  const vals = [u.shirt, u.shorts, u.socks]
  return vals.some((v) => typeof v === "string" && v && v !== "original")
}

export function StoryAvatarUniformSprite({
  src,
  cols,
  rows,
  frameCount,
  fps,
  cellAspect,
  widthPx,
  uniform,
  staticFrame = false,
  paused = false,
  className,
}: StoryAvatarUniformSpriteProps) {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [visible, setVisible] = useState(true)
  const [frames, setFrames] = useState<HTMLCanvasElement[] | null>(null)
  const frameRef = useRef(0)
  const elRef = useRef<HTMLDivElement>(null)
  const uniformOn = isUniformActive(uniform)
  // Primitivas de cor estáveis: o useEffect de preparação depende delas (e não
  // do objeto `uniform`, que muda de identidade a cada render do seletor).
  const shirtColor = uniform?.shirt ?? "original"
  const shortsColor = uniform?.shorts ?? "original"
  const socksColor = uniform?.socks ?? "original"

  // prefers-reduced-motion: apenas o frame 0 estático.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReducedMotion(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  // Story fora da tela: pausa (mesmo padrão da PoC).
  useEffect(() => {
    const el = elRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => setVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.01 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === "visible")
    onVis()
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  // Pré-processa os frames recoloridos UMA VEZ por combinação de cores. Os
  // frames anteriores permanecem em tela até o novo lote chegar (sem
  // cintilação ao trocar de cor no seletor).
  useEffect(() => {
    if (!uniformOn) {
      setFrames(null)
      return
    }
    let cancelled = false
    getRecoloredFrames(shirtColor, shortsColor, socksColor)
      .then((f) => {
        if (!cancelled) setFrames(f)
      })
      .catch(() => {
        if (!cancelled) setFrames(null)
      })
    return () => {
      cancelled = true
    }
  }, [uniformOn, shirtColor, shortsColor, socksColor])

  const animating =
    !staticFrame &&
    !reducedMotion &&
    !paused &&
    visible &&
    (frames !== null || !uniformOn)

  const [displayFrame, setDisplayFrame] = useState(0)

  useEffect(() => {
    if (reducedMotion || staticFrame) {
      setDisplayFrame(0)
      return
    }
    if (!animating) return
    if (uniformOn && !frames) return // aguarda os frames recoloridos
    let cancelled = false
    let raf = 0
    let last = performance.now()
    let acc = 0
    const frameDur = 1000 / Math.max(1, fps)

    const tick = (now: number) => {
      if (cancelled) return
      acc += now - last
      last = now
      let changed = false
      while (acc >= frameDur) {
        acc -= frameDur
        frameRef.current = (frameRef.current + 1) % frameCount
        changed = true
      }
      if (changed) setDisplayFrame(frameRef.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [
    animating,
    reducedMotion,
    staticFrame,
    frameCount,
    fps,
    uniformOn,
    frames,
  ])

  const heightPx = widthPx / (cellAspect || 1)
  const f = displayFrame
  const col = f % cols
  const row = Math.floor(f / cols)
  const posX = cols > 1 ? (col / (cols - 1)) * 100 : 0
  const posY = rows > 1 ? (row / (rows - 1)) * 100 : 0

  // Com uniform: desenha o frame recolorido num canvas — o mesmo nó persiste
  // entre frames e trocas de cor (sem recriar elemento, sem cintilação).
  if (uniformOn && frames) {
    const canvas = frames[f] ?? frames[0]
    return (
      <div
        ref={elRef}
        role="img"
        aria-label="Motion Avatar"
        className={className}
        style={{ width: widthPx, height: heightPx }}
      >
        <UniformCanvas canvas={canvas} width={widthPx} height={heightPx} />
      </div>
    )
  }

  // Sem uniform (ou enquanto os frames recolored carregam): sprite original.
  return (
    <div
      ref={elRef}
      role="img"
      aria-label="Motion Avatar"
      className={className}
      style={{
        width: widthPx,
        height: heightPx,
        backgroundImage: `url(${src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${posX}% ${posY}%`,
        imageRendering: "auto",
      }}
    />
  )
}

/** Export interno para os testes (T1–T10) e prova visual. */
export { loadSheetWithMasks as debugLoadSheetWithMasks }

/** Canvas estável: redesenha sem recriar o nó quando o frame muda. */
function UniformCanvas({
  canvas,
  width,
  height,
}: {
  canvas: HTMLCanvasElement
  width: number
  height: number
}) {
  const nodeRef = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    const ctx = node.getContext("2d")
    if (!ctx) return
    ctx.clearRect(0, 0, node.width, node.height)
    ctx.drawImage(canvas, 0, 0)
  }, [canvas])
  return (
    <canvas
      ref={nodeRef}
      width={canvas.width}
      height={canvas.height}
      className="h-full w-full"
      style={{ width, height, imageRendering: "auto" }}
    />
  )
}
