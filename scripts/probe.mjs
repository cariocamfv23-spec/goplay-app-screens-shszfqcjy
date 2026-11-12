/**
 * GOPLAY VISUAL LIBRARY 4.0 — verificação dos PNGs individuais.
 * Confirma, para cada PNG de src/assets/sportart3d/:
 *   • dimensões 512×512;
 *   • BORDA (anel externo de 2px) com alfa = 0 (fundo realmente transparente);
 *   • CENTRO do objeto opaco (alfa > 200 em alguma janela central);
 *   • contagem de pixels com resíduo verde (canal G dominante sobre R e B,
 *     alfa > 0) — franja de croma que não deveria existir.
 * Uso: node scripts/probe.mjs
 */
import fs from "fs"
import path from "path"
import { decodePng } from "./png-codec.mjs"

const dir = path.resolve("src/assets/sportart3d")
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".png"))
  .sort()

let failures = 0
for (const f of files) {
  const png = decodePng(fs.readFileSync(path.join(dir, f)))
  const { width: w, height: h, data: d } = png
  // Borda: 2px externos
  let edgeOpaque = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isEdge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2
      if (isEdge && d[(y * w + x) * 4 + 3] > 0) edgeOpaque++
    }
  }
  // Centro: janela 40×40 no meio
  let centerMaxAlpha = 0
  for (let y = h / 2 - 20; y < h / 2 + 20; y++) {
    for (let x = w / 2 - 20; x < w / 2 + 20; x++) {
      const a = d[(y * w + x) * 4 + 3]
      if (a > centerMaxAlpha) centerMaxAlpha = a
    }
  }
  // Resíduo verde
  let greenResidue = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0 && d[i + 1] - Math.max(d[i], d[i + 2]) >= 8) greenResidue++
  }
  const ok = w === 512 && h === 512 && edgeOpaque === 0 && centerMaxAlpha > 200
  if (!ok) failures++
  console.log(
    `${ok ? "OK " : "FALHA"} ${f}: ${w}×${h}, bordaOpaca=${edgeOpaque}px, ` +
      `centroMaxAlfa=${centerMaxAlpha}, verdeResidual=${greenResidue}px`,
  )
}
console.log(
  failures === 0
    ? "\nTodos os PNGs passaram."
    : `\n${failures} PNG(s) com falha.`,
)
process.exit(failures === 0 ? 0 : 1)
