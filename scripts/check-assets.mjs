import fs from "fs"
import path from "path"

const assetsDir = path.join(process.cwd(), "src/assets")
const files = fs.readdirSync(assetsDir)
for (const f of files) {
  const full = path.join(assetsDir, f)
  const stat = fs.statSync(full)
  console.log(`${f} -> ${stat.size} bytes`)
}
