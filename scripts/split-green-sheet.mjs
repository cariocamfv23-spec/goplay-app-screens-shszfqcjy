/**
 * GOPLAY SPORTS VISUAL LIBRARY 4.0 — ETAPA FINAL (ANTI-VERDE)
 * Divide a folha verde (sprite sheet 4×4 com fundo verde croma) em 15 PNGs
 * individuais JÁ TRANSPARENTES: o chroma-key é aplicado AQUI, no arquivo
 * (fundo removido de fato), com despill/franja — nada de chroma-key em
 * runtime. Mesma técnica dos ícones PWA: geração de PNG com script Node
 * FORA do vite build, sem dependências novas (codecs artesanais de
 * scripts/png-codec.mjs).
 *
 * O processamento espelha 1:1 o chroma-key validado em render time de
 * src/components/sportart3d/sport-art-image.tsx (0.0.1321):
 *   1. chroma-key por pixel (greenness = g − max(r, b)) com limiar de
 *      dominância: fundo → alpha 0; franja → alpha parcial + despill;
 *      contaminação fraca dentro do objeto → só despill;
 *   2. varredura anti-resíduo a partir das bordas (flood fill) que zera
 *      qualquer verde remanescente conectado à borda da célula;
 *   3. recorte da caixa do objeto (trim), redimensionamento bilinear e
 *      centralização — o PNG final comporta-se como os PNGs da Etapa A
 *      (objeto isolado, object-fit contain).
 *
 * NOMES DE ARQUIVO INÉDITOS (sufixo "-vl4c"): o Chrome/PWA cacheia assets
 * por URL — reutilizar a mesma URL com conteúdo novo não atualiza.
 *
 * Uso: node scripts/split-green-sheet.mjs [--sheet <caminho>] [--out <dir>]
 * [--force]  (sem --force: pula PNGs já existentes — idempotente).
 */
import fs from "fs"
import path from "path"
import { decodePng, encodePng } from "./png-codec.mjs"

const args = process.argv.slice(2)
const argVal = (flag) => {
  const i = args.indexOf(flag)
  return i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : null
}
const FORCE = args.includes("--force")
const SHEET =
  argVal("--sheet") ||
  path.resolve(
    "src/assets/51631db86e95f4999053ad8367c63952cdd113407ff2e3e10e715380aca91ee9-d30b9.png",
  )
const OUT_DIR = argVal("--out") || path.resolve("src/assets/sportart3d")

const TARGET = 512 // tamanho final de cada PNG (headroom p/ telas 2x–3x)
const OBJECT_MARGIN = 0.94 // mesma margem do caminho em render time

/**
 * Ordem célula → nome de arquivo (linha por linha, pulando a célula 8 =
 * {linha 2, coluna 4} — Futebol duplicado, VAGA de Handebol).
 * MEDALHA = célula {4,2} → r=3, c=1 (verificada contra a folha).
 */
const CELLS = [
  // Linha 1
  { r: 0, c: 0, name: "volei" },
  { r: 0, c: 1, name: "natacao" },
  { r: 0, c: 2, name: "corrida" },
  { r: 0, c: 3, name: "ciclismo" },
  // Linha 2 (célula [1][3] PULADA: Futebol duplicado → vaga de Handebol)
  { r: 1, c: 0, name: "judo" },
  { r: 1, c: 1, name: "boxe" },
  { r: 1, c: 2, name: "musculacao" },
  // Linha 3
  { r: 2, c: 0, name: "rugby" },
  { r: 2, c: 1, name: "arco" },
  { r: 2, c: 2, name: "atletismo" },
  { r: 2, c: 3, name: "crossfit" },
  // Linha 4 — conquistas
  { r: 3, c: 0, name: "trofeu" },
  { r: 3, c: 1, name: "medalha" },
  { r: 3, c: 2, name: "performance" },
  { r: 3, c: 3, name: "lideranca" },
]

/* ------------- chroma-key (espelho do runtime 0.0.1318) -------------- */

function applyChromaKey(d) {
  const SOLID = 18
  const FEATHER = 8
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]
    const g = d[i + 1]
    const b = d[i + 2]
    const greenness = g - Math.max(r, b)
    if (greenness >= SOLID) {
      d[i + 3] = 0
    } else if (greenness > FEATHER) {
      // Franja de transição: alpha parcial (feathering) + despill.
      const t = (greenness - FEATHER) / (SOLID - FEATHER)
      d[i + 3] = Math.round(d[i + 3] * (1 - t))
      const m = Math.max(r, b)
      d[i + 1] = Math.min(g, m)
    } else if (greenness > 0) {
      // Contaminação verde fraca dentro do objeto: só despill.
      const m = Math.max(r, b)
      d[i + 1] = Math.min(g, m)
    }
  }
}

function sweepEdgeGreenResidue(d, w, h) {
  const visited = new Uint8Array(w * h)
  const stack = []
  const pushIfGreen = (x, y) => {
    const p = y * w + x
    if (visited[p]) return
    visited[p] = 1
    const i = p * 4
    if (d[i + 3] === 0) return
    if (d[i + 1] - Math.max(d[i], d[i + 2]) >= 8) stack.push(p)
  }
  for (let x = 0; x < w; x++) {
    pushIfGreen(x, 0)
    if (h > 1) pushIfGreen(x, h - 1)
  }
  for (let y = 0; y < h; y++) {
    pushIfGreen(0, y)
    if (w > 1) pushIfGreen(w - 1, y)
  }
  while (stack.length > 0) {
    const p = stack.pop()
    const i = p * 4
    d[i + 3] = 0
    const x = p % w
    const y = (p / w) | 0
    if (x > 0) pushIfGreen(x - 1, y)
    if (x < w - 1) pushIfGreen(x + 1, y)
    if (y > 0) pushIfGreen(x, y - 1)
    if (y < h - 1) pushIfGreen(x, y + 1)
  }
}

function alphaBoundingBox(d, w, h) {
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/** Redimensiona RGBA por interpolação bilinear. */
function resizeRgba(src, sw, sh, dw, dh) {
  const out = Buffer.alloc(dw * dh * 4)
  const xRatio = sw / dw
  const yRatio = sh / dh
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(sh - 1, Math.max(0, (y + 0.5) * yRatio - 0.5))
    const y0 = Math.floor(sy)
    const y1 = Math.min(sh - 1, y0 + 1)
    const fy = sy - y0
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(sw - 1, Math.max(0, (x + 0.5) * xRatio - 0.5))
      const x0 = Math.floor(sx)
      const x1 = Math.min(sw - 1, x0 + 1)
      const fx = sx - x0
      const o = (y * dw + x) * 4
      for (let ch = 0; ch < 4; ch++) {
        const p00 = src[(y0 * sw + x0) * 4 + ch]
        const p01 = src[(y0 * sw + x1) * 4 + ch]
        const p10 = src[(y1 * sw + x0) * 4 + ch]
        const p11 = src[(y1 * sw + x1) * 4 + ch]
        const top = p00 + (p01 - p00) * fx
        const bot = p10 + (p11 - p10) * fx
        out[o + ch] = Math.max(
          0,
          Math.min(255, Math.round(top + (bot - top) * fy)),
        )
      }
    }
  }
  return out
}

/** Relatório: alfa real + resíduo verde (canal G dominante) por PNG. */
function reportCell(d, w, h) {
  let opaque = 0
  let transparent = 0
  let partial = 0
  let greenResidue = 0
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]
    if (a === 0) transparent++
    else if (a === 255) opaque++
    else partial++
    if (a > 0 && d[i + 1] - Math.max(d[i], d[i + 2]) >= 8) greenResidue++
  }
  const total = w * h
  return {
    transparentPct: ((transparent / total) * 100).toFixed(1),
    opaquePct: ((opaque / total) * 100).toFixed(1),
    partialPct: ((partial / total) * 100).toFixed(1),
    greenResiduePx: greenResidue,
  }
}

function main() {
  if (!fs.existsSync(SHEET)) {
    console.error(`Folha verde não encontrada: ${SHEET}`)
    process.exit(1)
  }
  const png = decodePng(fs.readFileSync(SHEET))
  console.log(
    `Folha carregada: ${png.width}×${png.height} (${path.basename(SHEET)})`,
  )
  fs.mkdirSync(OUT_DIR, { recursive: true })

  const cw = Math.floor(png.width / 4)
  const chh = Math.floor(png.height / 4)
  let count = 0
  for (const cell of CELLS) {
    const outPath = path.join(OUT_DIR, `goplay-${cell.name}-4a-vl4c.png`)
    if (!FORCE && fs.existsSync(outPath)) {
      count++
      continue
    }
    const cellBuf = Buffer.alloc(cw * chh * 4)
    for (let y = 0; y < chh; y++) {
      const srcStart = ((cell.r * chh + y) * png.width + cell.c * cw) * 4
      png.data.copy(cellBuf, y * cw * 4, srcStart, srcStart + cw * 4)
    }

    // 1. Chroma-key por pixel + despill/feather (idêntico ao runtime).
    applyChromaKey(cellBuf)

    // 2. Varredura anti-resíduo a partir das bordas da célula.
    sweepEdgeGreenResidue(cellBuf, cw, chh)

    // 3. Trim do objeto + redimensionamento + centralização (contain).
    const box = alphaBoundingBox(cellBuf, cw, chh)
    let framed
    if (box) {
      // Escala fit (mesma do caminho em render time) — sem upscale.
      const fit = Math.min(
        (TARGET * OBJECT_MARGIN) / box.w,
        (TARGET * OBJECT_MARGIN) / box.h,
        1,
      )
      const dw = Math.max(1, Math.round(box.w * fit))
      const dh = Math.max(1, Math.round(box.h * fit))
      // Recorta o objeto, redimensiona (bilinear) e centraliza no 512×512.
      const cropped = Buffer.alloc(box.w * box.h * 4)
      for (let y = 0; y < box.h; y++) {
        const srcStart = ((box.y + y) * cw + box.x) * 4
        cellBuf.copy(cropped, y * box.w * 4, srcStart, srcStart + box.w * 4)
      }
      const scaled = resizeRgba(cropped, box.w, box.h, dw, dh)
      framed = Buffer.alloc(TARGET * TARGET * 4)
      const dx = Math.floor((TARGET - dw) / 2)
      const dy = Math.floor((TARGET - dh) / 2)
      for (let y = 0; y < dh; y++) {
        const srcStart = y * dw * 4
        scaled.copy(
          framed,
          ((y + dy) * TARGET + dx) * 4,
          srcStart,
          srcStart + dw * 4,
        )
      }
    } else {
      framed = resizeRgba(cellBuf, cw, chh, TARGET, TARGET)
    }
    const finalBuf = framed

    const rep = reportCell(finalBuf, TARGET, TARGET)
    fs.writeFileSync(outPath, encodePng(TARGET, TARGET, finalBuf))
    const kb = (fs.statSync(outPath).size / 1024).toFixed(0)
    console.log(
      `  ok goplay-${cell.name}-4a-vl4c.png  512×512  ${kb}KB  ` +
        `transparente ${rep.transparentPct}% · opaco ${rep.opaquePct}% · ` +
        `parcial ${rep.partialPct}% · verde residual ${rep.greenResiduePx}px`,
    )
    count++
  }
  console.log(`Concluído: ${count} PNGs em ${OUT_DIR}`)
}

main()
