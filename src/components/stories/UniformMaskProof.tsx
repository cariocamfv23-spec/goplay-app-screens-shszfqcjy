/**
 * GoPlay Motion Avatar — Etapa 2A
 * PROVA VISUAL DAS MÁSCARAS (/debug/avatar-mask): cada peça isolada sobre o
 * frame original, com a recoloração de prova (PROOF_TARGET) e evidências
 * numéricas da calibração. O usuário valida aqui se a máscara vaza (bola, pele,
 * chuteiras, sombras) ANTES de recolorir de verdade.
 */

import { useEffect, useMemo, useState } from "react"
import {
  PROOF_TARGET,
  SHEET_FRAMES,
  getOriginalFrameImageData,
  getPieceMask,
  getUniformCalibration,
  recolorWithMask,
  type UniformPieceKey,
} from "./uniform-recolor"

const PIECES: UniformPieceKey[] = ["shirt", "shorts", "socks"]

const PIECE_LABEL: Record<UniformPieceKey, string> = {
  shirt: "Camisa",
  shorts: "Calção",
  socks: "Meiões",
}

function maskToImageData(
  mask: Uint8Array,
  w: number,
  h: number,
  tint: [number, number, number],
): ImageData {
  const out = new ImageData(w, h)
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    if (!mask[i]) continue
    out.data[p] = tint[0]
    out.data[p + 1] = tint[1]
    out.data[p + 2] = tint[2]
    out.data[p + 3] = 255
  }
  return out
}

function imageDataToCanvas(img: ImageData): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = img.width
  c.height = img.height
  c.getContext("2d")!.putImageData(img, 0, 0)
  return c
}

function Cell({ canvas }: { canvas: HTMLCanvasElement | null }) {
  const ref = (node: HTMLDivElement | null) => {
    if (node) {
      node.replaceChildren()
      if (canvas) node.appendChild(canvas)
    }
  }
  return (
    <div
      ref={ref}
      className="h-40 w-40 rounded-lg border border-white/10 bg-[repeating-conic-gradient(#27272a_0%_25%,#3f3f46_0%_50%)] bg-[length:16px_16px]"
      style={{ imageRendering: "pixelated" }}
    />
  )
}

export default function UniformMaskProof() {
  const [frame, setFrame] = useState(0)
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null)
  const [overlays, setOverlays] =
    useState<Record<UniformPieceKey, HTMLCanvasElement | null>>({
      shirt: null,
      shorts: null,
      socks: null,
    })
  const [recolors, setRecolors] =
    useState<Record<UniformPieceKey, HTMLCanvasElement | null>>({
      shirt: null,
      shorts: null,
      socks: null,
    })
  const [evidence, setEvidence] = useState<string>("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [orig, cal] = await Promise.all([
          getOriginalFrameImageData(frame),
          getUniformCalibration(),
        ])
        if (cancelled) return
        const origCanvas = imageDataToCanvas(orig)
        setOriginal(origCanvas)
        const nextOverlays: typeof overlays = {
          shirt: null,
          shorts: null,
          socks: null,
        }
        const nextRecolors: typeof recolors = {
          shirt: null,
          shorts: null,
          socks: null,
        }
        for (const piece of PIECES) {
          const { mask, w, h } = await getPieceMask(frame, piece)
          if (cancelled) return
          const tint =
            piece === "shirt"
              ? [224, 32, 32]
              : piece === "shorts"
                ? [32, 160, 224]
                : [250, 204, 21]
          nextOverlays[piece] = imageDataToCanvas(
            maskToImageData(mask, w, h, tint as [number, number, number]),
          )
          const recolored = new ImageData(
            new Uint8ClampedArray(orig.data),
            orig.width,
            orig.height,
          )
          recolorWithMask(recolored.data, mask, PROOF_TARGET)
          nextRecolors[piece] = imageDataToCanvas(recolored)
        }
        if (cancelled) return
        setOverlays(nextOverlays)
        setRecolors(nextRecolors)
        const pct = (n: number) => `${(n * 100).toFixed(1)}%`
        setEvidence(
          [
            `modo: ${cal.mode.toUpperCase()}`,
            `célula ${cal.cellW}×${cal.cellH}`,
            `uniforme: ${cal.evidence.garmentPixels.toLocaleString("pt-BR")} px (${pct(cal.evidence.garmentPctOfOpaque)} dos opacos)`,
            ...cal.evidence.pieces.map(
              (p) =>
                `${PIECE_LABEL[p.piece]}: ${p.pixels.toLocaleString("pt-BR")} px (${pct(p.pctOfGarment)} do uniforme), matiz ${p.hueMean.toFixed(0)}°±${p.hueStd.toFixed(0)}, S ${p.sP5.toFixed(2)}–${p.sP95.toFixed(2)}`,
            ),
            ...cal.evidence.runs.map(
              (r, i) =>
                `run ${i + 1}: y ${r.start.toFixed(2)}–${r.end.toFixed(2)} (${r.pixels.toLocaleString("pt-BR")} px)`,
            ),
          ].join("\n"),
        )
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [frame])

  const frameButtons = useMemo(
    () => Array.from({ length: SHEET_FRAMES }, (_, i) => i),
    [],
  )

  return (
    <div className="min-h-screen bg-zinc-950 p-4 text-zinc-100">
      <h1 className="text-lg font-bold">
        Prova de máscaras do uniforme — Motion Avatar 2A
      </h1>
      <p className="mt-1 text-sm text-zinc-400">
        Cada peça isolada sobre o frame original + recoloração de prova (
        {PROOF_TARGET}). Vazou cor para pele, bola, chuteiras ou sombras? NÃO
        recolorir — reportar o vazamento.
      </p>
      <div className="mt-3 flex flex-wrap gap-1">
        {frameButtons.map((i) => (
          <button
            key={i}
            onClick={() => setFrame(i)}
            className={`h-7 w-7 rounded text-xs ${
              i === frame
                ? "bg-primary text-primary-foreground"
                : "bg-zinc-800 text-zinc-300"
            }`}
          >
            {i}
          </button>
        ))}
      </div>
      {error ? (
        <p className="mt-4 text-sm text-red-400">Erro: {error}</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="mb-1 text-xs font-semibold text-zinc-400">
                Frame {frame} — original
              </p>
              <Cell canvas={original} />
            </div>
            {PIECES.map((piece) => (
              <div key={piece}>
                <p className="mb-1 text-xs font-semibold text-zinc-400">
                  {PIECE_LABEL[piece]} — máscara isolada
                </p>
                <Cell canvas={overlays[piece]} />
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PIECES.map((piece) => (
              <div key={piece}>
                <p className="mb-1 text-xs font-semibold text-zinc-400">
                  {PIECE_LABEL[piece]} — recolorida ({PROOF_TARGET})
                </p>
                <Cell canvas={recolors[piece]} />
              </div>
            ))}
          </div>
          <pre className="mt-4 whitespace-pre-wrap rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
            {evidence || "calibrando…"}
          </pre>
        </>
      )}
    </div>
  )
}
