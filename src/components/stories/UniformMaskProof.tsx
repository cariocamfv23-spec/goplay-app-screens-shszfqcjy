/**
 * GoPlay Motion Avatar — Etapa 2A
 * PROVA VISUAL DAS MÁSCARAS (/debug/avatar-mask)
 *
 * Mostra, para o frame selecionado:
 * 1. sprite original;
 * 2. máscara ISOLADA de cada peça (cores de diagnóstico contrastantes);
 * 3. sobreposição de TODAS as máscaras sobre o personagem (vazamento fica
 *    visível como mancha colorida em pele/bola/chuteiras/sombras);
 * 4. resultado recolorido com PROOF_TARGET (vermelho vivo);
 * 5. sementes (critério de cor antes do flood fill) — evidencia o que a
 *    janela de cor atinge e o que a ancoragem excluiu;
 * 6. comparação das 16 frames recoloridas (galeria de prova);
 * 7. HOTFIX meiões: galeria DEDICADA da máscara de meiões (amarelo) nas 16
 *    frames + AUDITORIA DE PIXELS REAL do asset (uniform-socks-audit.ts):
 *    bounding boxes normalizados por frame/perna, última linha de ouro denso
 *    e pixels de máscara abaixo do piso 0.83 (chuteira fora).
 *
 * Vazou cor para pele, bola, chuteiras ou sombras? NÃO recolorir — reportar.
 */

import { useEffect, useState } from "react"
import {
  PROOF_TARGET,
  SHEET_FRAMES,
  getOriginalFrameImageData,
  getPieceMask,
  getPieceSeed,
  getUniformCalibration,
  recolorWithMask,
  type UniformPieceKey,
} from "./uniform-recolor"
import { auditSocksAllFrames } from "./uniform-socks-audit"
import { authoredSocksMaskForFrame } from "./uniform-socks-masks"

const PIECES: UniformPieceKey[] = ["shirt", "shorts", "socks"]

/** Hex do amarelo de diagnóstico — mesma cor da máscara de meiões. */
const SOCKS_PROOF_HEX = "#facc15"

const PIECE_LABEL: Record<UniformPieceKey, string> = {
  shirt: "Camisa",
  shorts: "Calção",
  socks: "Meiões",
}

/** Diagnóstico: cores BEM contrastantes entre si e com o uniforme real. */
const PIECE_TINT: Record<UniformPieceKey, [number, number, number]> = {
  shirt: [224, 32, 32], // vermelho vivo
  shorts: [32, 160, 224], // azul ciano
  socks: [250, 204, 21], // amarelo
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

function Cell({
  canvas,
  label,
}: {
  canvas: HTMLCanvasElement | null
  label?: string
}) {
  const ref = (node: HTMLDivElement | null) => {
    if (node) {
      node.replaceChildren()
      if (canvas) node.appendChild(canvas)
    }
  }
  return (
    <div>
      {label && (
        <p className="mb-1 text-xs font-semibold text-zinc-400">{label}</p>
      )}
      <div
        ref={ref}
        className="h-40 w-40 rounded-lg border border-white/10 bg-[repeating-conic-gradient(#27272a_0%_25%,#3f3f46_0%_50%)] bg-[length:16px_16px]"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  )
}

export default function UniformMaskProof() {
  const [frame, setFrame] = useState(0)
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null)
  const [masksOnly, setMasksOnly] =
    useState<Record<UniformPieceKey, HTMLCanvasElement | null>>({
      shirt: null,
      shorts: null,
      socks: null,
    })
  const [overlays, setOverlays] =
    useState<Record<UniformPieceKey, HTMLCanvasElement | null>>({
      shirt: null,
      shorts: null,
      socks: null,
    })
  const [seeds, setSeeds] =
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
  const [allFrames, setAllFrames] = useState<HTMLCanvasElement[] | null>(null)
  const [socksFrames, setSocksFrames] = useState<HTMLCanvasElement[] | null>(
    null,
  )
  const [socksAudit, setSocksAudit] = useState<string>("")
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
        setOriginal(imageDataToCanvas(orig))

        const nextMasks = { ...masksOnly }
        const nextOverlays = { ...overlays }
        const nextSeeds = { ...seeds }
        const nextRecolors = { ...recolors }
        for (const piece of PIECES) {
          const [{ mask, w, h }, seedRes] = await Promise.all([
            getPieceMask(frame, piece),
            getPieceSeed(frame, piece),
          ])
          if (cancelled) return
          const tint = PIECE_TINT[piece]
          nextMasks[piece] = imageDataToCanvas(
            maskToImageData(mask, w, h, tint),
          )
          nextSeeds[piece] = imageDataToCanvas(
            maskToImageData(seedRes.mask, w, h, tint),
          )

          // Sobreposição: original + máscara 55% opaca por cima.
          const ov = new ImageData(
            new Uint8ClampedArray(orig.data),
            orig.width,
            orig.height,
          )
          for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
            if (!mask[i]) continue
            ov.data[p] = ov.data[p] * 0.45 + tint[0] * 0.55
            ov.data[p + 1] = ov.data[p + 1] * 0.45 + tint[1] * 0.55
            ov.data[p + 2] = ov.data[p + 2] * 0.45 + tint[2] * 0.55
          }
          nextOverlays[piece] = imageDataToCanvas(ov)

          // Recolor de prova (vermelho vivo) da peça isolada.
          const rec = new ImageData(
            new Uint8ClampedArray(orig.data),
            orig.width,
            orig.height,
          )
          recolorWithMask(rec.data, mask, PROOF_TARGET)
          nextRecolors[piece] = imageDataToCanvas(rec)
        }
        if (cancelled) return
        setMasksOnly(nextMasks)
        setOverlays(nextOverlays)
        setSeeds(nextSeeds)
        setRecolors(nextRecolors)

        // Comparação das 16 frames com as 3 peças recoloridas em cores de
        // diagnóstico (cada peça numa cor diferente, vazamento fica óbvio).
        const gallery: HTMLCanvasElement[] = []
        for (let f = 0; f < SHEET_FRAMES; f++) {
          const base = await getOriginalFrameImageData(f)
          for (const piece of PIECES) {
            const { mask } = await getPieceMask(f, piece)
            recolorWithMask(
              base.data,
              mask,
              `#${PIECE_TINT[piece].map((c) => c.toString(16).padStart(2, "0")).join("")}`,
            )
          }
          gallery.push(imageDataToCanvas(base))
        }
        if (cancelled) return
        setAllFrames(gallery)

        // HOTFIX 0.0.1350: galeria DEDICADA da máscara AUTORADA de meiões —
        // o meião em amarelo sobre o personagem nas 16 frames; joelho,
        // canela (pele) e CHUTEIRA devem ficar visíveis FORA da máscara.
        // Mesma fonte da recoloração real (authoredSocksMaskForFrame).
        const socksGallery: HTMLCanvasElement[] = []
        for (let f = 0; f < SHEET_FRAMES; f++) {
          const base = await getOriginalFrameImageData(f)
          const sockMask = authoredSocksMaskForFrame(
            f,
            base.width,
            base.height,
            base.data,
          )
          recolorWithMask(base.data, sockMask, SOCKS_PROOF_HEX)
          socksGallery.push(imageDataToCanvas(base))
        }
        if (cancelled) return
        setSocksFrames(socksGallery)

        // HOTFIX meiões (fechamento): auditoria de pixels REAL do asset —
        // bounding boxes da máscara por frame/perna, última linha de ouro
        // denso e pixels de máscara abaixo do piso 0.83 (chuteira fora).
        const audit = await auditSocksAllFrames()
        if (cancelled) return
        setSocksAudit(audit.summary)

        const pct = (n: number) => `${(n * 100).toFixed(1)}%`
        setEvidence(
          [
            `modo: ${cal.mode.toUpperCase()}`,
            `pixels opacos (frame 0): ${cal.opaquePixels.toLocaleString("pt-BR")}`,
            ...cal.pieces.map(
              (p) =>
                `${PIECE_LABEL[p.piece]}: ${p.pixels.toLocaleString("pt-BR")} px marcados (${pct(p.pctOfOpaque)} dos opacos do frame)`,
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
  }, [frame]) // eslint-disable-line react-hooks/exhaustive-deps

  const frameButtons = Array.from({ length: SHEET_FRAMES }, (_, i) => i)

  return (
    <div className="min-h-screen bg-zinc-950 p-4 text-zinc-100">
      <h1 className="text-lg font-bold">
        Prova de máscaras do uniforme — Motion Avatar 2A
      </h1>
      <p className="mt-1 text-sm text-zinc-400">
        Máscaras por âncora + flood fill. Vazou cor em pele, bola, chuteiras ou
        sombras? NÃO recolorir — reportar o vazamento.
      </p>

      <div className="mt-3 flex flex-wrap gap-1">
        {frameButtons.map((i) => (
          <button
            key={i}
            type="button"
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
            <Cell canvas={original} label={`Frame ${frame} — original`} />
            {PIECES.map((piece) => (
              <Cell
                key={piece}
                canvas={masksOnly[piece]}
                label={`${PIECE_LABEL[piece]} — máscara isolada`}
              />
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PIECES.map((piece) => (
              <Cell
                key={piece}
                canvas={overlays[piece]}
                label={`${PIECE_LABEL[piece]} — sobreposta ao personagem`}
              />
            ))}
            <Cell
              canvas={recolors.shirt}
              label={`Camisa recolorida (${PROOF_TARGET})`}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PIECES.map((piece) => (
              <Cell
                key={piece}
                canvas={seeds[piece]}
                label={`${PIECE_LABEL[piece]} — sementes (antes do flood fill)`}
              />
            ))}
            <Cell
              canvas={recolors.shorts}
              label={`Calção recolorido (${PROOF_TARGET})`}
            />
          </div>

          <h2 className="mt-6 text-sm font-bold">
            HOTFIX 0.0.1350 — máscara AUTORADA dos meiões (amarelo) nas 16
            frames: o joelho e a canela (pele) devem ficar FORA da máscara, a
            CHUTEIRA fora, e o tecido do MEIÃO coberto. É a MESMA máscara que a
            recoloração usa (sem critério de cor).
          </h2>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {(socksFrames ?? []).map((c, i) => (
              <Cell key={i} canvas={c} label={`#${i}`} />
            ))}
          </div>
          {(socksFrames ?? []).length === 0 && (
            <p className="mt-1 text-xs text-zinc-500">carregando…</p>
          )}
          {socksAudit && (
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
              {socksAudit}
            </pre>
          )}

          <h2 className="mt-6 text-sm font-bold">
            Comparação das 16 frames — 3 peças em cores de diagnóstico
          </h2>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {(allFrames ?? []).map((c, i) => (
              <Cell key={i} canvas={c} label={`#${i}`} />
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
