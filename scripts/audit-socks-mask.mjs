// Runner mínimo para auditar o asset real no node (sem canvas).
// Usa o decodificador PNG puro-JS já existente em scripts/png-codec.mjs.
// Rodar: node scripts/audit-socks-mask.mjs
import fs from "fs"
import path from "path"
import { decodePng } from "./png-codec.mjs"

const ASSET = path.join(
  process.cwd(),
  "src/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png",
)
const COLS = 4
const ROWS = 4
const FRAMES = 16

const sheet = decodePng(fs.readFileSync(ASSET))
const cellW = Math.floor(sheet.width / COLS)
const cellH = Math.floor(sheet.height / ROWS)

function rgbToHsv(r, g, b) {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d) % 6
    else if (max === gg) h = (bb - rr) / d + 2
    else h = (rr - gg) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, max === 0 ? 0 : d / max, max]
}

function getFrame(f) {
  const col = f % COLS
  const row = Math.floor(f / COLS)
  const out = new Uint8ClampedArray(cellW * cellH * 4)
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      const si = ((row * cellH + y) * sheet.width + col * cellW + x) * 4
      const di = (y * cellW + x) * 4
      out[di] = sheet.data[si]
      out[di + 1] = sheet.data[si + 1]
      out[di + 2] = sheet.data[si + 2]
      out[di + 3] = sheet.data[si + 3]
    }
  }
  return { data: out, w: cellW, h: cellH }
}

// ---------- Parte 1: perfil de matiz por faixa Y (frame 0) ----------
{
  const f = getFrame(0)
  console.log(`celula: ${cellW}x${cellH}`)
  console.log("y%   | matiz medio ponderado (S>=0.25, V>=0.15, apenas opacos)")
  for (let band = 0; band < 20; band++) {
    const y0 = Math.floor((band / 20) * f.h)
    const y1 = Math.floor(((band + 1) / 20) * f.h)
    let sin = 0
    let cosin = 0
    let n = 0
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < f.w; x++) {
        const p = (y * f.w + x) * 4
        if (f.data[p + 3] <= 24) continue
        const [h, s, v] = rgbToHsv(f.data[p], f.data[p + 1], f.data[p + 2])
        if (s < 0.25 || v < 0.15) continue
        const rad = (h * Math.PI) / 180
        sin += Math.sin(rad) * s
        cosin += Math.cos(rad) * s
        n++
      }
    }
    if (n === 0) {
      console.log(
        `${(band * 5).toString().padStart(3)}%  | (sem pixels saturados)`,
      )
      continue
    }
    let hue = (Math.atan2(sin / n, cosin / n) * 180) / Math.PI
    if (hue < 0) hue += 360
    console.log(
      `${(band * 5).toString().padStart(3)}%  | matiz=${hue.toFixed(0)}° n=${n}`,
    )
  }
}

// ---------- Parte 2: pixels quentes/dourados/pele por faixa Y (frames-chave) ----------
for (const f of [0, 4, 8, 12]) {
  const fr = getFrame(f)
  console.log(`\n=== frame ${f} — contagens por faixa Y ===`)
  for (let band = 0; band < 20; band++) {
    const y0 = Math.floor((band / 20) * fr.h)
    const y1 = Math.floor(((band + 1) / 20) * fr.h)
    let nHot = 0
    let nGold = 0
    let nSkinLike = 0
    for (let y = y0; y < y1; y++) {
      for (let x = 0; x < fr.w; x++) {
        const p = (y * fr.w + x) * 4
        if (fr.data[p + 3] <= 24) continue
        const [h, s, v] = rgbToHsv(fr.data[p], fr.data[p + 1], fr.data[p + 2])
        if (v < 0.2) continue
        if (h >= 15 && h <= 80 && s >= 0.3) {
          nHot++
          if (s >= 0.5) nGold++
        }
        if (h >= 5 && h <= 55 && s >= 0.15 && s < 0.55) nSkinLike++
      }
    }
    console.log(
      `${(band * 5).toString().padStart(3)}-${((band + 1) * 5).toString().padStart(3)}% | quentes=${String(nHot).padStart(4)} ouro(S>=.5)=${String(nGold).padStart(4)} peleLike=${String(nSkinLike).padStart(4)}`,
    )
  }
}

// ---------- Parte 3: última linha de ouro denso e primeira pele, por frame ----------
console.log("\n=== por frame: ultima linha com ouro denso (S>=0.5) ===")
for (let f = 0; f < FRAMES; f++) {
  const fr = getFrame(f)
  let lastGoldRow = -1
  for (let y = 0; y < fr.h; y++) {
    let gold = 0
    for (let x = 0; x < fr.w; x++) {
      const p = (y * fr.w + x) * 4
      if (fr.data[p + 3] <= 24) continue
      const [h, s, v] = rgbToHsv(fr.data[p], fr.data[p + 1], fr.data[p + 2])
      if (v >= 0.2 && h >= 15 && h <= 80 && s >= 0.5) gold++
    }
    if (gold >= 6) lastGoldRow = y
  }
  let firstSkinRowBelow60 = -1
  for (let y = Math.floor(0.6 * fr.h); y < fr.h; y++) {
    let skin = 0
    for (let x = 0; x < fr.w; x++) {
      const p = (y * fr.w + x) * 4
      if (fr.data[p + 3] <= 24) continue
      const [h, s, v] = rgbToHsv(fr.data[p], fr.data[p + 1], fr.data[p + 2])
      if (v >= 0.2 && h >= 5 && h <= 55 && s >= 0.15 && s < 0.55) skin++
    }
    if (skin >= 8) {
      firstSkinRowBelow60 = y
      break
    }
  }
  console.log(
    `frame ${String(f).padStart(2)}: ultimaLinhaOuro=${
      lastGoldRow < 0
        ? "-"
        : `${lastGoldRow} (${((lastGoldRow / fr.h) * 100).toFixed(1)}%)`
    } primeiraPeleAbaixo60=${
      firstSkinRowBelow60 < 0
        ? "-"
        : `${firstSkinRowBelow60} (${((firstSkinRowBelow60 / fr.h) * 100).toFixed(1)}%)`
    }`,
  )
}
