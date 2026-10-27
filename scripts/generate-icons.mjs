import fs from "fs"
import path from "path"
import { decodePng, encodePng, encodeIco } from "./png-codec.mjs"
import { decodeJpeg } from "./jpeg-decoder.mjs"

const projectRoot = process.cwd()

// Official logo image sent by user in this task
// Check scripts/logo-oficial.jpg, public/src/logo-oficial.jpg or fallback to src/assets/img-20261026-wa0054-bb02e.jpg
const candidateSourcePaths = [
  path.join(projectRoot, "scripts/logo-oficial.jpg"),
  path.join(projectRoot, "public/src/logo-oficial.jpg"),
  path.join(projectRoot, "src/assets/img-20261026-wa0054-bb02e.jpg"),
]
let sourcePath = candidateSourcePaths.find((p) => fs.existsSync(p))
if (!sourcePath) {
  throw new Error(
    `Official logo image not found in: ${candidateSourcePaths.join(", ")}`,
  )
}
const sourceBuf = fs.readFileSync(sourcePath)
const src = decodeJpeg(sourceBuf, { tolerantDecoding: true })

console.log(
  `Source official logo loaded: ${src.width}x${src.height} (${src.data.length} bytes RGBA)`,
)

// Also save official logo as reference asset in scripts/ and public/src/
fs.mkdirSync(path.join(projectRoot, "public/src"), { recursive: true })
fs.writeFileSync(
  path.join(projectRoot, "public/src/logo-oficial.jpg"),
  sourceBuf,
)
fs.writeFileSync(path.join(projectRoot, "scripts/logo-oficial.jpg"), sourceBuf)

// Step 1: Find tight bounding box of the non-white content
// In the source image, background is white (r > 240, g > 240, b > 240)
let minX = src.width,
  maxX = 0,
  minY = src.height,
  maxY = 0

for (let y = 0; y < src.height; y++) {
  for (let x = 0; x < src.width; x++) {
    const idx = (y * src.width + x) * 4
    const r = src.data[idx]
    const g = src.data[idx + 1]
    const b = src.data[idx + 2]
    const a = src.data[idx + 3]
    // Consider pixel content if not transparent and not near pure white
    const isWhite = r > 242 && g > 242 && b > 242
    if (a > 20 && !isWhite) {
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
}

console.log(
  `Content bounding box: [${minX}, ${minY}] to [${maxX}, ${maxY}] (size: ${maxX - minX + 1}x${maxY - minY + 1})`,
)

const bboxWidth = maxX - minX + 1
const bboxHeight = maxY - minY + 1
const bboxCenterX = (minX + maxX) / 2
const bboxCenterY = (minY + maxY) / 2
const bboxMaxDim = Math.max(bboxWidth, bboxHeight)

// Bilinear sample from source (with white clamped outside boundaries)
function sampleSrc(sx, sy) {
  if (sx < 0 || sx >= src.width - 1 || sy < 0 || sy >= src.height - 1) {
    if (sx < -1 || sx >= src.width || sy < -1 || sy >= src.height) {
      return [255, 255, 255, 255]
    }
    const clX = Math.max(0, Math.min(src.width - 1, Math.round(sx)))
    const clY = Math.max(0, Math.min(src.height - 1, Math.round(sy)))
    const idx = (clY * src.width + clX) * 4
    return [
      src.data[idx],
      src.data[idx + 1],
      src.data[idx + 2],
      src.data[idx + 3],
    ]
  }
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const x1 = x0 + 1
  const y1 = y0 + 1
  const dx = sx - x0
  const dy = sy - y0

  const i00 = (y0 * src.width + x0) * 4
  const i10 = (y0 * src.width + x1) * 4
  const i01 = (y1 * src.width + x0) * 4
  const i11 = (y1 * src.width + x1) * 4

  const out = [0, 0, 0, 0]
  for (let c = 0; c < 4; c++) {
    const top = src.data[i00 + c] * (1 - dx) + src.data[i10 + c] * dx
    const bot = src.data[i01 + c] * (1 - dx) + src.data[i11 + c] * dx
    out[c] = Math.round(top * (1 - dy) + bot * dy)
  }
  return out
}

/**
 * Render standard icon (with white background)
 * @param {number} targetDim 512, 192, 180, 48
 * @param {number} contentRatio fraction of targetDim occupied by content (e.g. 0.65 for any, 0.70 for maskable)
 */
export function renderWhiteBgIcon(targetDim, contentRatio) {
  const buf = Buffer.alloc(targetDim * targetDim * 4)
  const targetContentSize = targetDim * contentRatio
  const scale = targetContentSize / bboxMaxDim
  const targetCenter = (targetDim - 1) / 2

  for (let ty = 0; ty < targetDim; ty++) {
    for (let tx = 0; tx < targetDim; tx++) {
      const sx = (tx - targetCenter) / scale + bboxCenterX
      const sy = (ty - targetCenter) / scale + bboxCenterY

      const pixel = sampleSrc(sx, sy)
      const outIdx = (ty * targetDim + tx) * 4

      const a = pixel[3] / 255
      buf[outIdx] = Math.round(pixel[0] * a + 255 * (1 - a))
      buf[outIdx + 1] = Math.round(pixel[1] * a + 255 * (1 - a))
      buf[outIdx + 2] = Math.round(pixel[2] * a + 255 * (1 - a))
      buf[outIdx + 3] = 255
    }
  }
  return buf
}

/**
 * Render monochrome / badge icon with transparency:
 * Dark/purple/gold logo becomes solid silhouette with transparent background
 * @param {number} targetDim
 * @param {number} contentRatio
 * @param {'white'|'dark'} colorMode
 */
export function renderTransparentSilhouetteIcon(
  targetDim,
  contentRatio,
  colorMode = "white",
) {
  const buf = Buffer.alloc(targetDim * targetDim * 4)
  const targetContentSize = targetDim * contentRatio
  const scale = targetContentSize / bboxMaxDim
  const targetCenter = (targetDim - 1) / 2

  const rVal = colorMode === "white" ? 255 : 30
  const gVal = colorMode === "white" ? 255 : 30
  const bVal = colorMode === "white" ? 255 : 30

  for (let ty = 0; ty < targetDim; ty++) {
    for (let tx = 0; tx < targetDim; tx++) {
      const sx = (tx - targetCenter) / scale + bboxCenterX
      const sy = (ty - targetCenter) / scale + bboxCenterY

      const pixel = sampleSrc(sx, sy)
      const outIdx = (ty * targetDim + tx) * 4

      const whiteness = (pixel[0] + pixel[1] + pixel[2]) / 3
      let alpha = 0
      if (whiteness < 240) {
        if (whiteness <= 210) {
          alpha = 255
        } else {
          alpha = Math.round((1 - (whiteness - 210) / 30) * 255)
        }
      }

      buf[outIdx] = rVal
      buf[outIdx + 1] = gVal
      buf[outIdx + 2] = bVal
      buf[outIdx + 3] = alpha
    }
  }
  return buf
}

export function generateAllIcons() {
  const publicDir = path.join(projectRoot, "public")

  // 1. icon-512-v3.png, icon-512-v2.png and legacy icon-512.png (512x512, 65% content, white bg)
  console.log("Generating icon-512-v3.png (512x512, 65% content, white bg)...")
  const buf512 = renderWhiteBgIcon(512, 0.65)
  const encoded512 = encodePng(512, 512, buf512)
  fs.writeFileSync(path.join(publicDir, "icon-512-v3.png"), encoded512)
  fs.writeFileSync(path.join(publicDir, "icon-512-v2.png"), encoded512)
  fs.writeFileSync(path.join(publicDir, "icon-512.png"), encoded512)

  // 2. icon-192-v3.png, icon-192-v2.png and legacy icon-192.png (192x192, 65% content, white bg)
  console.log("Generating icon-192-v3.png (192x192, 65% content, white bg)...")
  const buf192 = renderWhiteBgIcon(192, 0.65)
  const encoded192 = encodePng(192, 192, buf192)
  fs.writeFileSync(path.join(publicDir, "icon-192-v3.png"), encoded192)
  fs.writeFileSync(path.join(publicDir, "icon-192-v2.png"), encoded192)
  fs.writeFileSync(path.join(publicDir, "icon-192.png"), encoded192)

  // 3. apple-touch-icon-v3.png (180x180, 65% content, white bg)
  console.log(
    "Generating apple-touch-icon-v3.png (180x180, 65% content, white bg)...",
  )
  const bufApple180 = renderWhiteBgIcon(180, 0.65)
  const encodedApple180 = encodePng(180, 180, bufApple180)
  fs.writeFileSync(
    path.join(publicDir, "apple-touch-icon-v3.png"),
    encodedApple180,
  )
  fs.writeFileSync(
    path.join(publicDir, "apple-touch-icon.png"),
    encodedApple180,
  )

  // 4. icon-512-maskable-v3.png, icon-512-maskable-v2.png and legacy icon-512-maskable.png (512x512, 70% content, white bg)
  console.log(
    "Generating icon-512-maskable-v3.png (512x512, 70% content, white bg)...",
  )
  const buf512Maskable = renderWhiteBgIcon(512, 0.7)
  const encoded512Maskable = encodePng(512, 512, buf512Maskable)
  fs.writeFileSync(
    path.join(publicDir, "icon-512-maskable-v3.png"),
    encoded512Maskable,
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-512-maskable-v2.png"),
    encoded512Maskable,
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-512-maskable.png"),
    encoded512Maskable,
  )

  // 5. icon-192-maskable-v3.png, icon-192-maskable-v2.png and legacy icon-192-maskable.png (192x192, 70% content, white bg)
  console.log(
    "Generating icon-192-maskable-v3.png (192x192, 70% content, white bg)...",
  )
  const buf192Maskable = renderWhiteBgIcon(192, 0.7)
  const encoded192Maskable = encodePng(192, 192, buf192Maskable)
  fs.writeFileSync(
    path.join(publicDir, "icon-192-maskable-v3.png"),
    encoded192Maskable,
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-192-maskable-v2.png"),
    encoded192Maskable,
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-192-maskable.png"),
    encoded192Maskable,
  )

  // 6. favicon-v3.png, favicon-v2.png and legacy favicon.png (48x48, 68% content, white bg) + favicon.ico (16, 32, 48)
  console.log("Generating favicon-v3.png & favicon.ico...")
  const bufFavicon = renderWhiteBgIcon(48, 0.68)
  const encodedFavicon48 = encodePng(48, 48, bufFavicon)
  fs.writeFileSync(path.join(publicDir, "favicon-v3.png"), encodedFavicon48)
  fs.writeFileSync(path.join(publicDir, "favicon-v2.png"), encodedFavicon48)
  fs.writeFileSync(path.join(publicDir, "favicon.png"), encodedFavicon48)

  const bufFavicon16 = renderWhiteBgIcon(16, 0.68)
  const encodedFavicon16 = encodePng(16, 16, bufFavicon16)
  const bufFavicon32 = renderWhiteBgIcon(32, 0.68)
  const encodedFavicon32 = encodePng(32, 32, bufFavicon32)

  const encodedIco = encodeIco([
    { width: 16, height: 16, pngBuffer: encodedFavicon16 },
    { width: 32, height: 32, pngBuffer: encodedFavicon32 },
    { width: 48, height: 48, pngBuffer: encodedFavicon48 },
  ])
  fs.writeFileSync(path.join(publicDir, "favicon.ico"), encodedIco)

  // 7. icon-monochrome-v3.png, icon-monochrome-v2.png and legacy icon-monochrome.png (512x512, 65% content, transparent silhouette)
  console.log(
    "Generating icon-monochrome-v3.png (512x512, 65% content, transparent silhouette)...",
  )
  const bufMono = renderTransparentSilhouetteIcon(512, 0.65, "white")
  const encodedMono = encodePng(512, 512, bufMono)
  fs.writeFileSync(path.join(publicDir, "icon-monochrome-v3.png"), encodedMono)
  fs.writeFileSync(path.join(publicDir, "icon-monochrome-v2.png"), encodedMono)
  fs.writeFileSync(path.join(publicDir, "icon-monochrome.png"), encodedMono)

  // 8. notification-badge-v3.png, notification-badge-v2.png and legacy notification-badge.png (96x96, 70% content, transparent silhouette)
  console.log(
    "Generating notification-badge-v3.png (96x96, 70% content, transparent silhouette)...",
  )
  const bufBadge = renderTransparentSilhouetteIcon(96, 0.7, "white")
  const encodedBadge = encodePng(96, 96, bufBadge)
  fs.writeFileSync(
    path.join(publicDir, "notification-badge-v3.png"),
    encodedBadge,
  )
  fs.writeFileSync(
    path.join(publicDir, "notification-badge-v2.png"),
    encodedBadge,
  )
  fs.writeFileSync(path.join(publicDir, "notification-badge.png"), encodedBadge)

  // 9. icon-maskable-source-v3.png and icon-maskable-source.png (512x512, 70% content, white bg)
  console.log(
    "Generating icon-maskable-source-v3.png (512x512, 70% content, white bg)...",
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-maskable-source-v3.png"),
    encoded512Maskable,
  )
  fs.writeFileSync(
    path.join(publicDir, "icon-maskable-source.png"),
    encoded512Maskable,
  )

  console.log("All icon files (legacy + v2 + v3) generated successfully!")
}

// Auto-run if executed directly via node scripts/generate-icons.mjs
if (process.argv[1] && process.argv[1].endsWith("generate-icons.mjs")) {
  generateAllIcons()
}
