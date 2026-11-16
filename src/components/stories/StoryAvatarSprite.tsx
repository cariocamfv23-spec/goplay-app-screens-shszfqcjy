/**
 * GoPlay Motion Avatar — Etapa 1 (PoC)
 * Renderer do sprite sheet animado (canal alfa verdadeiro) para os elementos
 * type="avatar" dos Stories. Padrão da Visual Library: background-position em
 * rAF — sem <canvas>, sem GIF, sem CSS que apenas mova o objeto inteiro.
 *
 * - Reprodução contínua via requestAnimationFrame com acumulador de tempo
 *   (fps do elemento) e loop;
 * - rAF cancelado na desmontagem; pausa quando fora da tela (Intersection-
 *   Observer) e quando a aba está oculta (visibilitychange) — e RETOMA quando
 *   o story volta a ficar visível/na tela (sem loop duplicado: existe no
 *   máximo UM rAF por instância, guardado em ref e sempre cancelado antes);
 * - prefers-reduced-motion: mostra apenas o frame 0 estático;
 * - Sem interferir no progresso/tempo do Story: o componente é 100% passivo
 *   (pointer-events-none no pai) e nunca trava o rAF do viewer.
 */

import { useEffect, useRef, useState } from "react"

interface StoryAvatarSpriteProps {
  /** URL estática do sprite sheet. */
  src: string
  /** Colunas da grade de frames. */
  cols: number
  /** Linhas da grade de frames. */
  rows: number
  /** Total de frames usados (row-major). */
  frameCount: number
  /** FPS de reprodução. */
  fps: number
  /** Proporção largura/altura de cada frame (1 = quadrado). */
  cellAspect: number
  /** Largura renderizada em px (já escalada pelo frame do story). */
  widthPx: number
  /** Frame estático (reduced-motion) ou índice inicial. */
  staticFrame?: boolean
  /** A reprodução deve estar pausada (ex.: story fora da tela). */
  paused?: boolean
  className?: string
}

export function StoryAvatarSprite({
  src,
  cols,
  rows,
  frameCount,
  fps,
  cellAspect,
  widthPx,
  staticFrame = false,
  paused = false,
  className,
}: StoryAvatarSpriteProps) {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [visible, setVisible] = useState(true)
  const [sheetLoaded, setSheetLoaded] = useState(false)
  const frameRef = useRef(0)
  const elRef = useRef<HTMLDivElement>(null)

  // prefers-reduced-motion: apenas o frame 0 estático.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReducedMotion(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  // Story fora da tela: pausa a reprodução (não reinicia do zero ao voltar).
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

  // Aba oculta: pausa (visibilitychange), retomando ao voltar.
  useEffect(() => {
    const onVis = () => {
      setVisible(document.visibilityState === "visible")
    }
    onVis()
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  useEffect(() => {
    // Pré-carrega o sheet para conhecer a proporção real e evitar flash.
    const img = new Image()
    img.onload = () => setSheetLoaded(true)
    img.src = src
  }, [src])

  const animating = !staticFrame && !reducedMotion && !paused && visible

  /** Frame atual exibido (estado para re-render em cada troca de frame). */
  const [displayFrame, setDisplayFrame] = useState(0)

  useEffect(() => {
    if (reducedMotion || staticFrame) {
      setDisplayFrame(0)
      return
    }
    if (!animating || !sheetLoaded) return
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
    // Loop único por instância: recriado apenas quando algo que afeta a
    // reprodução muda; o cleanup anterior sempre cancela o rAF pendente.
  }, [
    animating,
    sheetLoaded,
    reducedMotion,
    staticFrame,
    cols,
    frameCount,
    fps,
  ])

  const heightPx = widthPx / (cellAspect || 1)
  const f = displayFrame
  const col = f % cols
  const row = Math.floor(f / cols)
  // background-size é (cols*100)% x (rows*100)%: com position em %, o frame
  // p da grade fica em p/(n-1)*100 (0% = primeiro frame, 100% = último).
  const posX = cols > 1 ? (col / (cols - 1)) * 100 : 0
  const posY = rows > 1 ? (row / (rows - 1)) * 100 : 0

  return (
    <div
      ref={elRef}
      role="img"
      aria-label="Motion Avatar"
      className={className}
      style={{
        width: widthPx,
        height: heightPx,
        backgroundImage: sheetLoaded ? `url(${src})` : undefined,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
        backgroundPosition: `${posX}% ${posY}%`,
        imageRendering: "auto",
      }}
    />
  )
}
