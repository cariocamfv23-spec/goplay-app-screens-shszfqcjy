const fs = await import("node:fs")
const path = await import("node:path")

const assetsDir = path.join(process.cwd(), "src/assets")
const files = [
  "screenshot20261107154615chatgpt-ba174.jpg",
  "screenshot20261107154621chatgpt-77931.jpg",
  "screenshot20261107154627chatgpt-228ce.jpg",
]

const result = files.map((f) => {
  const p = path.join(assetsDir, f)
  const exists = fs.existsSync(p)
  let size = 0
  let width = 0
  let height = 0
  if (exists) {
    const buf = fs.readFileSync(p)
    size = buf.length
    for (let i = 0; i < buf.length - 8; i++) {
      if (buf[i] === 0xff && (buf[i + 1] === 0xc0 || buf[i + 1] === 0xc2)) {
        height = buf.readUInt16BE(i + 5)
        width = buf.readUInt16BE(i + 7)
        break
      }
    }
  }
  return { file: f, exists, size, width, height }
})

export const INVENTORY = result
