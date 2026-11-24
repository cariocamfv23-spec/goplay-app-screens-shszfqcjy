/**
 * GoPlay Motion Avatar — Sprite com despill (CAMINHO A, Natação Lote 2).
 *
 * Wrapper do StoryAvatarSprite que, quando `despill` é true, troca o src
 * pela versão limpa (chroma-key em render time) antes de renderizar.
 * Somente o avatar "natacao" usa despill — nenhum outro avatar passa por
 * este pipeline (futebolista, basquete, volei, tenis, atletismo,
 * artes-marciais renderizam o PNG original intacto).
 *
 * A animação (rAF, fps, pausas) permanece 100% no StoryAvatarSprite — aqui
 * só resolvemos o src limpo; enquanto processa, mostra o frame 0 do
 * ORIGINAL (raro: alguns ms) e depois troca pela versão limpa.
 */

import { useEffect, useState } from "react"
import { StoryAvatarSprite } from "./StoryAvatarSprite"
import { getCleanNatacaoSheetAsync } from "./natacao-despill"

interface StoryAvatarSpriteDespillProps {
  src: string
  cols: number
  rows: number
  frameCount: number
  fps: number
  cellAspect: number
  widthPx: number
  staticFrame?: boolean
  paused?: boolean
  /** Ativa o pipeline de limpeza de chroma (SOMENTE natação). */
  despill?: boolean
  className?: string
}

export function StoryAvatarSpriteDespill({
  src,
  despill = false,
  ...rest
}: StoryAvatarSpriteDespillProps) {
  const [cleanSrc, setCleanSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!despill) {
      setCleanSrc(null)
      return
    }
    let cancelled = false
    getCleanNatacaoSheetAsync(src).then((clean) => {
      if (!cancelled) setCleanSrc(clean)
    })
    return () => {
      cancelled = true
    }
  }, [despill, src])

  if (!despill) {
    return <StoryAvatarSprite src={src} {...rest} />
  }

  return <StoryAvatarSprite src={cleanSrc ?? src} {...rest} />
}
