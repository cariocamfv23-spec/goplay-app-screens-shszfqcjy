/**
 * GoPlay Motion Avatar — Etapa 2A
 * Prova visual das máscaras: painel de depuração (acessível via ?avatarMask=1
 * ou ?debug=1 na URL) que renderiza, para cada uma das 3 peças, uma grade
 * 4×4 com os 16 frames recoloridos com uma cor de prova ALTA (vermelho vivo
 * para camisa, verde para calção, azul para meiões) sobre a imagem original
 * de referência — vazamento aparece como cor errada em pele/bola/chuteira.
 */

import { useEffect, useState } from "react"
import {
  getOriginalFrameImageData,
  loadSheetWithMasks,
  recolorWithMask,
} from "./uniform-recolor"
import spriteUrl from "@/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png"

const COLS = 4
const ROWS = 4
const FRAMES = 16

const PROOF_COLORS: Record<string, string> = {
  shirt: "#ff0000",
  shorts: "#00ff00",
  socks: "#0066ff",
}

export function UniformMaskProof() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await loadSheetWithMasks()
        if (!cancelled) setReady(true)
      } catch (e) {
        if (!cancelled) setError(String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="p-4 text-sm text-red-500">
        Falha ao carregar o sprite sheet: {error}
      </div>
    )
  }

  if (!ready) {
    return <div className="p-4 text-sm text-muted-foreground">Carregando…</div>
  }

  return (
    <div className="space-y-6 p-4">
      {Object.entries(PROOF_COLORS).map(([piece, color]) => (
        <MaskProofRow key={piece} piece={piece} color={color} />
      ))}
    </div>
  )
}

function MaskProofRow({ piece, color }: { piece: string color: string }) {
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const sheet = await loadSheetWithMasks()
      const mask =
        piece === "shirt"
          ? sheet.shirtMask
          : piece === "shorts"
            ? sheet.shortsMask
            : sheet.socksMask
      const { width, height } = sheet
      const cellW = Math.floor(width / COLS)
      const cellH = Math.floor(height / ROWS)
      const out = document.createElement("canvas")
      out.width = cellW * COLS
      out.height = cellH * ROWS
      const octx = out.getContext("2d")!
      for (let f = 0; f < FRAMES; f++) {
        const col = f % COLS
        const row = Math.floor(f / COLS)
        const c = document.createElement("canvas")
        c.width = cellW
        c.height = cellH
        const cctx = c.getContext("2d")!
        cctx.drawImage(
          sheet.canvas,
          col * cellW,
          row * cellH,
          cellW,
          cellH,
          0,
          0,
          cellW,
          cellH,
        )
        const img = cctx.getImageData(0, 0, cellW, cellH)
        // A máscara foi construída no sheet INTEIRO: desloca para o frame.
        const shifted = shiftMaskToFrame(
          mask,
          width,
          height,
          f,
          COLS,
          ROWS,
          cellW,
          cellH,
        )
        recolorWithMask(img.data, shifted, color)
        cctx.putImageData(img, 0, 0)
        octx.drawImage(c, col * cellW, row * cellH)
      }
      if (!cancelled) setCanvasEl(out)
    })()
    return () => {
      cancelled = true
    }
  }, [piece, color])

  const label =
    piece === "shirt" ? "Camisa" : piece === "shorts" ? "Calção" : "Meiões"
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">
        Prova da máscara — {label} (cor de prova {color})
      </h3>
      {canvasEl ? (
        <canvas
          ref={(node) => {
            if (node && canvasEl) {
              const ctx = node.getContext("2d")
              ctx?.drawImage(canvasEl, 0, 0)
            }
          }}
          width={canvasEl.width}
          height={canvasEl.height}
          className="max-w-full rounded-lg border border-border"
          style={{ imageRendering: "pixelated" }}
        />
      ) : (
        <p className="text-xs text-muted-foreground">Renderizando…</p>
      )}
    </div>
  )
}

/** Extrai a sub-máscara de um frame a partir da máscara do sheet inteiro. */
function shiftMaskToFrame(
  mask: Uint8Array,
  sheetW: number,
  _sheetH: number,
  frame: number,
  cols: number,
  rows: number,
  cellW: number,
  cellH: number,
): Uint8Array {
  const out = new Uint8Array(cellW * cellH)
  const col = frame % cols
  const row = Math.floor(frame / cols)
  for (let y = 0; y < cellH; y++) {
    const sheetRow = (row * cellH + y) * sheetW
    const outRow = y * cellW
    for (let x = 0; x < cellW; x++) {
      out[outRow + x] = mask[sheetRow + col * cellW + x]
    }
  }
  return out
}

export { spriteUrl as PROOF_SPRITE_URL }
