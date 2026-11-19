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
import {
  auditSocksAllFrames,
  type SocksHardCheckFrame,
} from "./uniform-socks-audit"
import type { SocksCoverageAllFrames } from "./uniform-socks-fabric"
import { SOCKS_BOOT_CEILING } from "./uniform-socks-masks"
import { getLastRecolorInvocation } from "./uniform-recolor"
import { measureSocksCoverageAllFrames } from "./uniform-socks-fabric"
import { proveSocksIdentity, type SocksIdentityProof } from "./uniform-identity"
import { authoredSocksMaskForFrame } from "./uniform-socks-produce"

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
  const [socksCoverage, setSocksCoverage] =
    useState<SocksCoverageAllFrames | null>(null)
  const [socksAuditFrames, setSocksAuditFrames] =
    useState<SocksHardCheckFrame[] | null>(null)
  const [socksAuditPassed, setSocksAuditPassed] = useState<boolean | null>(null)
  const [identity, setIdentity] = useState<SocksIdentityProof | null>(null)
  const [evidence, setEvidence] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const [recolorInfo, setRecolorInfo] = useState<string | null>(null)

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
        setSocksAuditFrames(audit.frames)
        setSocksAuditPassed(audit.hardCheckPassed)
        const coverage = await measureSocksCoverageAllFrames()
        if (cancelled) return
        setSocksCoverage(coverage)

        // 0.0.1362 — PROVA DE IDENTIDADE: o que o RENDER DE PRODUÇÃO usa
        // (getRecoloredFrames — a MESMA função do editor/seletor/animação,
        // com o Caminho B e o cache LRU) vs o que esta validação aplica
        // (máscara da construção única sobre o buffer original). Divergência
        // em 1 px que seja = IDENTIDADE FALHOU, visível frame a frame.
        const identityProof = await proveSocksIdentity()
        if (cancelled) return
        setIdentity(identityProof)

        const inv = getLastRecolorInvocation()
        setRecolorInfo(
          inv
            ? [
                `última recoloração de PRODUÇÃO: ${inv.at}`,
                `cores: camisa ${inv.shirt} · calção ${inv.shorts} · meiões ${inv.socks}`,
                `máscara camisa: ${inv.source.shirt}`,
                `máscara calção: ${inv.source.shorts}`,
                `máscara meiões: ${inv.source.socks}`,
                `pixels de meiões marcados na produção: ${
                  inv.maskPixels.socks >= 0
                    ? inv.maskPixels.socks.toLocaleString("pt-BR")
                    : "—"
                }`,
              ].join("\n")
            : "nenhuma recoloração de produção nesta sessão ainda — toque no controle MEIÕES no editor para registrá-la aqui.",
        )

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
          {socksAuditPassed === false && (
            <div className="mt-2 rounded-lg border-2 border-red-500 bg-red-950/40 p-3">
              <p className="text-sm font-bold text-red-300">
                ⚠ VERIFICAÇÃO FALHOU — máscara de meiões tocou pixels de
                CHUTEIRA (
                {socksAuditFrames?.reduce(
                  (a, fr) =>
                    a +
                    fr.legs.reduce((b, lg) => b + lg.bootViolationPixels, 0),
                  0,
                )}{" "}
                px). Corrigir os polígonos em uniform-socks-masks.ts até zerar
                os 32 (16 frames × 2 pernas).
              </p>
              {socksAuditFrames?.map((fr) =>
                fr.legs
                  .filter((lg) => lg.bootViolationPixels > 0)
                  .map((lg, li) => (
                    <p
                      key={`${fr.frame}-${li}`}
                      className="mt-1 text-xs text-red-200"
                    >
                      frame {fr.frame} · perna {lg.side}:{" "}
                      {lg.bootViolationPixels} px violados (máscara até y{" "}
                      {lg.bbox ? lg.bbox.y1.toFixed(3) : "—"}, chuteira desde y{" "}
                      {lg.bootFlareY === null ? "—" : lg.bootFlareY.toFixed(3)})
                    </p>
                  )),
              )}
            </div>
          )}
          {socksAuditPassed === true && (
            <p className="mt-2 rounded-lg border border-emerald-600 bg-emerald-950/40 p-3 text-sm font-bold text-emerald-300">
              ✓ VERIFICAÇÃO DURA PASSOU: 0 px de chuteira dentro da máscara em
              32/32 (16 frames × 2 pernas). Nenhum fallback silencioso: pernas
              sem região autorada NÃO são recoloridas.
            </p>
          )}
          {socksAudit && (
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
              {socksAudit}
            </pre>
          )}

          <h2 className="mt-6 text-sm font-bold">
            HOTFIX 0.0.1352 — COBERTURA do tecido do meião (px roxos dentro da
            máscara autorada): deve cobrir a barra do calção → topo da chuteira
            (era 371 px no frame 0 quando a máscara cobria chuteira e não o
            tecido).
          </h2>
          {socksCoverage === null ? (
            <p className="mt-1 text-xs text-zinc-500">carregando…</p>
          ) : socksCoverage.coveragePassed ? (
            <p className="mt-2 rounded-lg border border-emerald-600 bg-emerald-950/40 p-3 text-sm font-bold text-emerald-300">
              ✓ COBERTURA INTEGRAL (condição b): 0 px de tecido do meião sem cor
              no miolo em 32/32 (16 frames × 2 pernas) — nenhuma metade
              faltando.
            </p>
          ) : (
            <div className="mt-2 rounded-lg border-2 border-red-500 bg-red-950/40 p-3">
              <p className="text-sm font-bold text-red-300">
                ⚠ COBERTURA FALHOU (condição b) — {socksCoverage.totalUncovered}{" "}
                px de tecido do meião SEM cor no miolo: metade do meião fica sem
                recolorir. Alargar os polígonos em uniform-socks-masks.ts.
              </p>
              {socksCoverage.frames.map((fr) =>
                fr.legs
                  .filter((lg) => lg.uncovered > 0)
                  .map((lg, li) => (
                    <p
                      key={`${fr.frame}-${li}`}
                      className="mt-1 text-xs text-red-200"
                    >
                      frame {fr.frame} · perna {lg.side}: {lg.uncovered} px
                      descobertos (tecido{" "}
                      {lg.fabricTop === null ? "—" : lg.fabricTop.toFixed(3)}–
                      {lg.fabricBottom === null
                        ? "—"
                        : lg.fabricBottom.toFixed(3)}
                      , máscara cobre {lg.covered}/{lg.fabricRows})
                    </p>
                  )),
              )}
            </div>
          )}
          {socksCoverage && (
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-zinc-900 p-3 text-xs text-zinc-300">
              {socksCoverage.summary}
            </pre>
          )}

          <h2 className="mt-6 text-sm font-bold">
            VERIFICAÇÃO POR FRAME/PERNA — as DUAS condições lado a lado
          </h2>
          {socksAuditFrames && socksCoverage && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-160 border-collapse text-xs">
                <thead>
                  <tr className="text-zinc-400">
                    <th className="border border-zinc-800 px-2 py-1">frame</th>
                    <th className="border border-zinc-800 px-2 py-1">perna</th>
                    <th className="border border-zinc-800 px-2 py-1">
                      (a) 0 px de chuteira
                    </th>
                    <th className="border border-zinc-800 px-2 py-1">
                      (b) cobertura integral
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {socksAuditFrames.flatMap((fr, fi) =>
                    fr.legs.map((lg, li) => {
                      const covLeg = socksCoverage.frames[fi]?.legs[li]
                      const a = lg.bootViolationPixels === 0
                      const b = covLeg ? covLeg.passed : false
                      return (
                        <tr key={`${fr.frame}-${li}`}>
                          <td className="border border-zinc-800 px-2 py-1">
                            {fr.frame}
                          </td>
                          <td className="border border-zinc-800 px-2 py-1">
                            {lg.side === "esquerda" ? "E" : "D"}
                          </td>
                          <td
                            className={`border border-zinc-800 px-2 py-1 font-bold ${
                              a ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {a
                              ? "✓ chuteira: 0 px fora"
                              : `✗ chuteira: ${lg.bootViolationPixels} px fora`}
                          </td>
                          <td
                            className={`border border-zinc-800 px-2 py-1 font-bold ${
                              b ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {covLeg
                              ? covLeg.fabricRows === 0
                                ? "✓ sem tecido medido"
                                : `✓ cobertura: ${(covLeg.coveredPct! * 100).toFixed(0)}%`
                              : "—"}
                            {!b &&
                              covLeg !== undefined &&
                              ` · ✗ ${covLeg?.uncovered ?? 0} px sem cor`}
                          </td>
                        </tr>
                      )
                    }),
                  )}
                </tbody>
              </table>
            </div>
          )}
          {socksAuditFrames &&
            socksCoverage &&
            socksAuditFrames.length === SHEET_FRAMES && (
              <p
                className={`mt-2 rounded-lg border p-3 text-sm font-bold ${
                  socksAuditPassed && socksCoverage.coveragePassed
                    ? "border-emerald-600 bg-emerald-950/40 text-emerald-300"
                    : "border-red-500 bg-red-950/40 text-red-300"
                }`}
              >
                {socksAuditPassed && socksCoverage.coveragePassed
                  ? "✓ PRONTO — 32/32 entradas (16 frames × 2 pernas) com chuteira 0 px E cobertura integral do tecido do meião."
                  : "✗ NÃO PRONTO — alguma das 32 entradas (16 frames × 2 pernas) falhou: corrigir os polígonos até as duas condições ficarem verdes em todas."}
              </p>
            )}

          {/* 0.0.1362 — PROVA DE IDENTIDADE: banner único + comparação
              visual por frame (verificação vs PRODUÇÃO real). */}
          {identity === null ? (
            <p className="mt-6 text-xs text-zinc-500">
              provando identidade (render de produção vs verificação)…
            </p>
          ) : (
            <>
              <h2 className="mt-6 text-sm font-bold">
                PROVA DE IDENTIDADE — render de PRODUÇÃO (getRecoloredFrames, o
                MESMO que o editor/animação usam) vs VERIFICAÇÃO (máscara da
                construção única sobre o buffer original)
              </h2>
              <p
                className={`mt-2 rounded-lg border p-3 text-sm font-bold ${
                  identity.ok
                    ? "border-emerald-600 bg-emerald-950/40 text-emerald-300"
                    : "border-red-500 bg-red-950/40 text-red-300"
                }`}
              >
                {identity.ok
                  ? "✓ IDENTIDADE OK — os 16 frames do render de produção são bit a bit o que esta validação aplica: o que o editor pinta É o que o painel valida (meião, nunca chuteira)."
                  : `✗ IDENTIDADE FALHOU — ${identity.totalDiffFrames} frame(s) divergem (${identity.totalDiffPixels} px). O debug valida UMA coisa e o render pinta OUTRA: corrigir o render até zerar.`}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
                {identity.frames.map((fr) => (
                  <div key={fr.frame}>
                    <div
                      className={`rounded-lg border-2 p-0.5 ${
                        fr.diffPixels === 0
                          ? "border-emerald-600"
                          : "border-red-500"
                      }`}
                    >
                      <Cell
                        canvas={fr.verification}
                        label={`#${fr.frame} verificação`}
                      />
                      <Cell
                        canvas={fr.production}
                        label={`#${fr.frame} produção`}
                      />
                    </div>
                    <p
                      className={`mt-0.5 text-center text-[10px] font-bold ${
                        fr.diffPixels === 0
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {fr.diffPixels === 0
                        ? "idênticos"
                        : `${fr.diffPixels} px divergentes`}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          <h2 className="mt-6 text-sm font-bold">
            CAMINHO REAL — o que a recoloração de PRODUÇÃO usou na última
            recoloração
          </h2>
          <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-zinc-900 p-3 text-xs text-amber-200">
            {recolorInfo || "carregando…"}
          </pre>
          <p className="mt-1 text-xs text-zinc-500">
            Painel 5 do briefing (0.0.1351): o texto acima é preenchido pela
            PRÓPRIA função de produção (getRecoloredFrames →
            authoredSocksMaskForFrame) — o que ele diz é o que o app executou.
          </p>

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
