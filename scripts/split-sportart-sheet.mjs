/**
 * GOPLAY SPORTS VISUAL LIBRARY 4.0 — ETAPA B
 * Divide a folha única (sprite sheet 4×4) enviada pelo usuário em 15 PNGs
 * individuais, um por modalidade/conquista (a célula 8 — Futebol duplicado —
 * é PULADA). Cada célula é ampliada para 512px e recebe recorte elíptico
 * com feathering nas bordas para minimizar o halo do fundo violeta sólido.
 *
 * REGRAS DO PROJETO: processamento de imagem FORA do build (nunca dentro do
 * vite build), sem dependências novas — usa os codecs PNG artesanais já
 * existentes em scripts/png-codec.mjs.
 *
 * Uso: node scripts/split-sportart-sheet.mjs [--sheet <caminho>]
 */
import fs from "fs"
import path from "path"
import { decodePng, encodePng } from "./png-codec.mjs"

const args = process.argv.slice(2)
const sheetArgIdx = args.indexOf("--sheet")
const SHEET =
  sheetArgIdx >= 0 && args[sheetArgIdx + 1]
    ? path.resolve(args[sheetArgIdx + 1])
    : path.resolve("src/assets/sportart-sheet-approved.png")

const OUT_DIR = path.resolve("src/assets/sportart3d")
const TARGET = 512 // tamanho final de cada célula
const INSET = 2 // margem interna no recorte da célula (evita bleed da grade)

/**
 * Ordem célula → nome de arquivo (linha por linha, pulando a célula 8
 * = Futebol duplicado). Nomenclatura consumida por sport-art-image.tsx.
 */
const CELLS = [
  // Linha 1
  { r: 0, c: 0, name: "volei" },
  { r: 0, c: 1, name: "natacao" },
  { r: 0, c: 2, name: "corrida" },
  { r: 0, c: 3, name: "ciclismo" },
  // Linha 2 (célula [1][3] pulada: Futebol duplicado → tratada como vaga)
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

/**
 * Recorte elíptico com feathering: o alpha cai suavemente até 0 na borda,
 * removendo os cantos do fundo violeta sólido e minimizando o halo.
 */
function applyEllipticalFeather(
  rgba,
  w,
  h,
  insetRatio = 0.02,
  featherRatio = 0.1,
) {
  const cx = w / 2
  const cy = h / 2
  const rx = (w / 2) * (1 - insetRatio)
  const ry = (h / 2) * (1 - insetRatio)
  const featherPx = Math.min(rx, ry) * featherRatio
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      const nx = (x + 0.5 - cx) / rx
      const ny = (y + 0.5 - cy) / ry
      const d = Math.sqrt(nx * nx + ny * ny)
      let a = 0
      if (d < 1) {
        const theta = Math.atan2(y + 0.5 - cy, x + 0.5 - cx)
        // distância aproximada até a borda elíptica, em pixels
        const edgeDist =
          (1 - d) * Math.hypot(rx * Math.cos(theta), ry * Math.sin(theta))
        a = Math.max(0, Math.min(1, edgeDist / featherPx))
      }
      rgba[o + 3] = Math.min(rgba[o + 3], Math.round(a * 255))
    }
  }
}

function main() {
  if (!fs.existsSync(SHEET)) {
    console.error(`Folha não encontrada: ${SHEET}`)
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
    const sx = cell.c * cw + INSET
    const sy = cell.r * chh + INSET
    const sw = cw - INSET * 2
    const sh = chh - INSET * 2
    const cellBuf = Buffer.alloc(sw * sh * 4)
    for (let y = 0; y < sh; y++) {
      const srcStart = ((sy + y) * png.width + sx) * 4
      png.data.copy(cellBuf, y * sw * 4, srcStart, srcStart + sw * 4)
    }
    const scaled = resizeRgba(cellBuf, sw, sh, TARGET, TARGET)
    applyEllipticalFeather(scaled, TARGET, TARGET)
    const outPath = path.join(OUT_DIR, `${cell.name}.png`)
    fs.writeFileSync(outPath, encodePng(TARGET, TARGET, scaled))
    console.log(`  ok ${cell.name}.png (${TARGET}x${TARGET})`)
    count++
  }
  console.log(`Concluido: ${count} artes geradas em ${OUT_DIR}`)
}

main()
