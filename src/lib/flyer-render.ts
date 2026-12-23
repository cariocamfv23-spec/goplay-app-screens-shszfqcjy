// FLYER CREATOR 2.0 — renderizador de arte em Canvas 2D (client-side).
//
// ARTE = PREVIEW. O preview DOM da fase 1 foi aposentado: o componente de
// preview agora chama renderFlyerCanvas e mostra o próprio canvas em escala.
// Assim o PNG exportado é sempre idêntico ao que a pessoa viu, pixel a pixel.
//
// GARANTIAS da fase 2:
//  - o arquivo exportado (e o preview!) NÃO contém NENHUMA marca do Goplay:
//    sem "Goplay Design", sem marca d'água, sem selo de acervo. A arte é só
//    do conteúdo da pessoa. Identidade Goplay vive SOMENTE na interface do
//    editor, nunca na imagem.
//  - imagens (usuária e acervo) com crossOrigin="anonymous" a partir de
//    origens com CORS aberto, para o toBlob() não falhar por canvas tainted.
//  - 1080x1440 fixos, proporção 3:4.
//
// Este módulo é puro: nenhum texto de Goplay aparece na arte.

import {
  FLYER_CANVAS_HEIGHT,
  FLYER_CANVAS_WIDTH,
  type FlyerArtSpec,
  type FlyerFontKey,
  type FlyerInfoKey,
  type FlyerLayoutId,
} from "./flyer-types"
import { styleById } from "./flyer-styles"

export interface FlyerRenderAssets {
  bg: HTMLImageElement | null
  /** Escudo do time (enviado pela pessoa) — desenhado por cima da arte. */
  badge: HTMLImageElement | null
}

export interface FlyerRenderResult {
  blob: Blob
  width: number
  height: number
}

const CANVAS_W = FLYER_CANVAS_WIDTH
const CANVAS_H = FLYER_CANVAS_HEIGHT

const INSET = 64 // margem base do conteúdo (em px de canvas)
const DARK = "#0b0b10"

function fontStack(key: FlyerFontKey): string {
  switch (key) {
    case "impact":
      return `"Archivo Black", "Arial Black", "Inter", system-ui, sans-serif`
    case "serif":
      return `Georgia, "Times New Roman", serif`
    case "condensed":
      return `"Arial Narrow", "Helvetica Neue", Inter, system-ui, sans-serif`
    case "mono":
      return `"Courier New", ui-monospace, monospace`
    case "sans":
    default:
      return `"Inter", "Segoe UI", system-ui, sans-serif`
  }
}

function clampHex(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
}

function withAlpha(hex: string, alpha: number): string {
  const ok = /^#[0-9a-fA-F]{6}$/.test(hex)
  if (!ok) return hex
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function isLightColor(hex: string): boolean {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return false
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}

// --- desenha imagem cobrindo a área informada, com corte central (object-cover) ---
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  if (!iw || !ih) return
  const scale = Math.max(w / iw, h / ih)
  const dw = iw * scale
  const dh = ih * scale
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign,
): number {
  const lines = wrapText(ctx, text, maxWidth)
  let cursor = y
  ctx.textAlign = align
  for (const line of lines) {
    ctx.fillText(line, x, cursor)
    cursor += lineHeight
  }
  return cursor
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

// --- tratamentos visuais -----------------------------------------------------
function applyTreatments(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec,
  photo: HTMLImageElement | null,
  photoOpacity: number,
): void {
  const { treatments, palette } = spec
  const has = (t: string) => treatments.includes(t as never)

  if (photo && has("duotone")) {
    // duotone: foto em tons de accent sobre fundo escuro
    ctx.save()
    ctx.globalAlpha = photoOpacity
    ctx.filter = "grayscale(1) contrast(1.15)"
    drawImageCover(ctx, photo, 0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
    ctx.save()
    ctx.globalCompositeOperation = "multiply"
    ctx.fillStyle = palette.bg
    ctx.globalAlpha = 0.55
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    ctx.fillStyle = withAlpha(palette.accent, 0.28)
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
    return
  }

  if (photo && has("grayscale")) {
    ctx.save()
    ctx.globalAlpha = photoOpacity
    ctx.filter = "grayscale(1) contrast(1.3)"
    drawImageCover(ctx, photo, 0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
    return
  }

  if (photo) {
    ctx.save()
    ctx.globalAlpha = photoOpacity
    drawImageCover(ctx, photo, 0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
  }

  if (has("halftone")) {
    ctx.save()
    ctx.fillStyle = palette.text
    const light = isLightColor(palette.bg)
    ctx.globalAlpha = light ? 0.08 : 0.1
    const step = 14
    for (let y = 0; y < CANVAS_H; y += step) {
      for (let x = 0; x < CANVAS_W; x += step) {
        const r = ((x / CANVAS_W) * (y / CANVAS_H) * 2.4) % 2.4
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  if (has("stripes")) {
    ctx.save()
    ctx.strokeStyle = withAlpha(palette.accent, 0.14)
    ctx.lineWidth = 10
    for (let x = -CANVAS_H; x < CANVAS_W + CANVAS_H; x += 44) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + CANVAS_H, CANVAS_H)
      ctx.stroke()
    }
    ctx.restore()
  }

  if (has("energy-lines")) {
    ctx.save()
    for (let i = 0; i < 9; i++) {
      const y0 = (CANVAS_H / 9) * i + 40
      const grad = ctx.createLinearGradient(0, y0, CANVAS_W, y0 + 120)
      grad.addColorStop(0, withAlpha(palette.accent, 0))
      grad.addColorStop(0.5, withAlpha(palette.accent, 0.35))
      grad.addColorStop(1, withAlpha(palette.accent, 0))
      ctx.strokeStyle = grad
      ctx.lineWidth = 5 - (i % 3)
      ctx.beginPath()
      ctx.moveTo(-40, y0)
      ctx.lineTo(CANVAS_W + 40, y0 + 120)
      ctx.stroke()
    }
    ctx.restore()
  }

  if (has("glow")) {
    ctx.save()
    const glow = ctx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H * 0.32,
      60,
      CANVAS_W / 2,
      CANVAS_H * 0.32,
      CANVAS_W * 0.75,
    )
    glow.addColorStop(0, withAlpha(palette.accent, 0.3))
    glow.addColorStop(1, withAlpha(palette.accent, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
  }

  if (has("grain")) {
    // vinheta + granulação leve (perceptível, não dominante)
    ctx.save()
    const vg = ctx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H / 2,
      CANVAS_H * 0.3,
      CANVAS_W / 2,
      CANVAS_H / 2,
      CANVAS_H * 0.72,
    )
    vg.addColorStop(0, "rgba(0,0,0,0)")
    vg.addColorStop(
      1,
      isLightColor(palette.bg) ? "rgba(0,0,0,0.14)" : "rgba(0,0,0,0.32)",
    )
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
  }
}

// --- escudo do time -----------------------------------------------------------
const BADGE_SIZE = 168 // lado do quadrado do escudo, em px de canvas
const BADGE_MARGIN = 48

/** Desenha o escudo do time no canto superior DIREITO, com fundo circular
 * contrastante (anel branco sobre arte escura, escuro sobre arte clara) e
 * proporcão preservada (object-contain dentro do quadrado). */
function drawBadge(
  ctx: CanvasRenderingContext2D,
  badge: HTMLImageElement,
  scale = 1,
): void {
  // escala conversacional do escudo ("Coloque os escudos em destaque")
  const size = Math.round(BADGE_SIZE * Math.min(2, Math.max(0.6, scale)))
  const x = CANVAS_W - BADGE_MARGIN - size
  const y = BADGE_MARGIN

  // fundo circular — garante contraste sobre qualquer arte
  const ring = document.createElement("canvas")
  ring.width = size + 24
  ring.height = size + 24
  const rctx = ring.getContext("2d")
  if (!rctx) return
  rctx.fillStyle = "rgba(255,255,255,0.92)"
  rctx.beginPath()
  rctx.arc(ring.width / 2, ring.height / 2, ring.width / 2, 0, Math.PI * 2)
  rctx.fill()

  ctx.save()
  ctx.shadowColor = "rgba(0,0,0,0.35)"
  ctx.shadowBlur = 18
  ctx.drawImage(ring, x - 12, y - 12)
  ctx.restore()

  // object-contain: preserva a proporção original do arquivo enviado
  const iw = badge.naturalWidth || badge.width
  const ih = badge.naturalHeight || badge.height
  if (!iw || !ih) return
  const contain = Math.min(size / iw, size / ih)
  const dw = iw * contain
  const dh = ih * contain
  ctx.drawImage(badge, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh)
}

// --- glifos de informação (calendário, relógio, pin) -------------------------
function drawCalendarGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = s * 0.12
  const half = s / 2
  roundRect(ctx, cx - half, cy - half * 0.8, s, s * 1.6, s * 0.18)
  ctx.stroke()
  ctx.fillRect(cx - half, cy - half * 0.8, s, s * 0.34)
  ctx.beginPath()
  ctx.moveTo(cx - half * 0.35, cy - half * 1.05)
  ctx.lineTo(cx - half * 0.35, cy - half * 0.45)
  ctx.moveTo(cx + half * 0.35, cy - half * 1.05)
  ctx.lineTo(cx + half * 0.35, cy - half * 0.45)
  ctx.stroke()
  ctx.restore()
}

function drawClockGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = s * 0.13
  ctx.beginPath()
  ctx.arc(cx, cy, s / 2, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx, cy - s * 0.26)
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + s * 0.2, cy + s * 0.08)
  ctx.stroke()
  ctx.restore()
}

function drawPinGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
): void {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(cx, cy - s * 0.12, s * 0.34, Math.PI * 0.85, Math.PI * 0.15)
  ctx.lineTo(cx, cy + s * 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = "#0b0b10"
  ctx.beginPath()
  ctx.arc(cx, cy - s * 0.14, s * 0.13, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

interface FlyerInfoRow {
  icon: "date" | "time" | "location"
  text: string
}

function drawInfoRows(
  ctx: CanvasRenderingContext2D,
  rows: Array<FlyerInfoRow>,
  x: number,
  y: number,
  maxWidth: number,
  lineH: number,
  accent: string,
  textColor: string,
  bodyFont: FlyerFontKey,
  emphasized: FlyerInfoKey[] = [],
): void {
  const iconSize = 28
  ctx.save()
  ctx.textBaseline = "middle"
  rows.forEach((row, i) => {
    const rowY = y + i * lineH
    if (row.icon === "date") drawCalendarGlyph(ctx, x, rowY, iconSize, accent)
    if (row.icon === "time") drawClockGlyph(ctx, x, rowY, iconSize, accent)
    if (row.icon === "location") drawPinGlyph(ctx, x, rowY, iconSize, accent)
    // linha destacada pela edição conversacional ("Deixe o horário mais
    // destacado"): maior, em negrito e na cor de destaque
    const strong = emphasized.includes(row.icon)
    ctx.fillStyle = strong ? accent : textColor
    ctx.font = strong
      ? `700 40px ${fontStack(bodyFont)}`
      : `500 32px ${fontStack(bodyFont)}`
    drawWrapped(
      ctx,
      row.text,
      x + iconSize + 18,
      rowY,
      maxWidth - iconSize - 18,
      lineH,
      "left",
    )
  })
  ctx.restore()
}

// --- layouts ------------------------------------------------------------------
interface LayoutContext {
  spec: FlyerArtSpec
  photo: HTMLImageElement | null
  photoOpacity: number
}

function drawKicker(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec,
  x: number,
  y: number,
  align: CanvasTextAlign,
  color: string,
): void {
  if (!spec.kicker) return
  ctx.save()
  ctx.font = `800 34px ${fontStack(spec.typography.bodyFont)}`
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  const label = spec.kicker.toUpperCase()
  const textW = ctx.measureText(label).width
  const padX = 26
  const pillW = textW + padX * 2
  const pillH = 56
  let left = x - pillW / 2
  if (align === "left") left = x
  ctx.fillStyle = withAlpha(spec.palette.accent, 0.9)
  roundRect(ctx, left, y, pillW, pillH, 10)
  ctx.fill()
  ctx.fillStyle = isLightColor(spec.palette.accent) ? "#111111" : "#ffffff"
  ctx.fillText(label, left + pillW / 2, y + pillH / 2 + 1)
  ctx.restore()
}

/** headerTitle: o que vai no topo (título de matchup/fight; título do evento em cover-center). */
function drawLayout(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec & { photoOpacity?: number },
  photo: HTMLImageElement | null,
  photoOpacity: number,
): void {
  const palette = spec.palette
  const darkBg = !isLightColor(palette.bg)
  const textColor = palette.text
  const accent = palette.accent
  const titleFont = fontStack(spec.typography.titleFont)
  const bodyFont = fontStack(spec.typography.bodyFont)
  const italic = spec.typography.titleItalic ? "italic " : ""
  const maxW = CANVAS_W - INSET * 2
  // Escala conversacional dos textos principais (título e nomes dos times)
  // em todos os layouts ("Aumente o nome dos times"). 1 = padrão.
  const px = (n: number) =>
    Math.round(n * Math.min(2, Math.max(0.6, spec.titleScale ?? 1)))

  // pinta o fundo sólido por cima dos tratamentos, exceto onde a foto aparece
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  applyTreatments(ctx, spec, photo, photoOpacity)

  switch (spec.layout) {
    case "cover-center": {
      // foto cobrindo tudo, texto centralizado; scrim para leitura
      ctx.save()
      const g = ctx.createLinearGradient(0, CANVAS_H, 0, 0)
      g.addColorStop(0, darkBg ? "rgba(0,0,0,0.92)" : "rgba(255,255,255,0.9)")
      g.addColorStop(0.45, "rgba(0,0,0,0.2)")
      g.addColorStop(1, darkBg ? "rgba(0,0,0,0.75)" : "rgba(255,255,255,0.7)")
      ctx.fillStyle = g
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()

      drawKicker(ctx, spec, CANVAS_W / 2, INSET + 44, "center", accent)

      const isMatchup = spec.templateId !== "event"
      ctx.textAlign = "center"
      ctx.textBaseline = "alphabetic"
      const midY = CANVAS_H * 0.5
      if (isMatchup) {
        ctx.font = `${italic}800 ${px(92)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW)
        let y = midY - (linesA.length * px(100)) / 2 - 70
        for (const l of linesA) {
          ctx.fillText(l, CANVAS_W / 2, y)
          y += px(100)
        }
        ctx.font = `${italic}900 120px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", CANVAS_W / 2, midY + 40)
        ctx.font = `${italic}800 ${px(92)}px ${titleFont}`
        ctx.fillStyle = textColor
        let yb = midY + 120
        const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW)
        for (const l of linesB) {
          ctx.fillText(l, CANVAS_W / 2, yb)
          yb += px(100)
        }
      } else {
        ctx.font = `${italic}800 44px ${titleFont}`
        ctx.fillStyle = accent
        const catLines = wrapText(
          ctx,
          (spec.category || "").toUpperCase(),
          maxW,
        )
        let yc = midY - 210
        for (const l of catLines) {
          ctx.fillText(l, CANVAS_W / 2, yc)
          yc += 52
        }
        ctx.font = `${italic}900 ${px(96)}px ${titleFont}`
        ctx.fillStyle = textColor
        const titleLines = wrapText(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          maxW,
        )
        let yt = midY - 90
        for (const l of titleLines) {
          ctx.fillText(l, CANVAS_W / 2, yt)
          yt += px(104)
        }
      }

      // rodapé de info
      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      if (rows.length > 0) {
        const lineH = 56
        const boxH = rows.length * lineH + 44
        const boxY = CANVAS_H - INSET - boxH
        ctx.save()
        ctx.fillStyle = darkBg ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.6)"
        roundRect(ctx, INSET, boxY, CANVAS_W - INSET * 2, boxH, 24)
        ctx.fill()
        ctx.restore()
        drawInfoRows(
          ctx,
          rows,
          INSET + 36,
          boxY + 40,
          CANVAS_W - INSET * 2 - 72,
          lineH,
          accent,
          textColor,
          spec.typography.bodyFont,
          spec.emphasizedInfo ?? [],
        )
      }
      break
    }

    case "side-band": {
      // faixa vertical de acento à esquerda, conteúdo ancorado no rodapé
      ctx.save()
      ctx.fillStyle = withAlpha(palette.accent, 0.9)
      ctx.fillRect(0, 0, CANVAS_W * 0.3, CANVAS_H)
      ctx.restore()
      ctx.save()
      const g = ctx.createLinearGradient(0, 0, CANVAS_W, 0)
      g.addColorStop(0, darkBg ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.6)")
      g.addColorStop(0.4, "rgba(0,0,0,0)")
      ctx.fillStyle = g
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      const gb = ctx.createLinearGradient(0, CANVAS_H * 0.55, 0, CANVAS_H)
      gb.addColorStop(0, "rgba(0,0,0,0)")
      gb.addColorStop(1, darkBg ? "rgba(0,0,0,0.95)" : "rgba(255,255,255,0.9)")
      ctx.fillStyle = gb
      ctx.fillRect(0, CANVAS_H * 0.55, CANVAS_W, CANVAS_H * 0.45)
      ctx.restore()

      drawKicker(ctx, spec, INSET, INSET + 44, "left", accent)

      const left = INSET + 16
      const bottom = CANVAS_H - INSET - 200
      ctx.textAlign = "left"
      ctx.textBaseline = "alphabetic"
      if (spec.templateId === "event") {
        ctx.font = `${italic}800 46px ${titleFont}`
        ctx.fillStyle = accent
        const yAfterCat = drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          left,
          bottom - 60,
          CANVAS_W * 0.6,
          54,
          "left",
        )
        ctx.font = `${italic}900 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          left,
          yAfterCat + 60,
          CANVAS_W * 0.62,
          px(92),
          "left",
        )
      } else {
        ctx.font = `${italic}800 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        const yAfterA = drawWrapped(
          ctx,
          spec.teamA.toUpperCase(),
          left,
          bottom - 120,
          CANVAS_W * 0.6,
          px(88),
          "left",
        )
        ctx.font = `${italic}900 60px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", left, yAfterA + 8)
        ctx.font = `${italic}800 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          spec.teamB.toUpperCase(),
          left,
          yAfterA + 110,
          CANVAS_W * 0.6,
          px(88),
          "left",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      drawInfoRows(
        ctx,
        rows,
        INSET + 20,
        CANVAS_H - INSET - 130,
        CANVAS_W * 0.55,
        54,
        accent,
        textColor,
        spec.typography.bodyFont,
        spec.emphasizedInfo ?? [],
      )
      break
    }

    case "framed": {
      // moldura fina em volta, conteúdo centrado — elegância
      ctx.save()
      ctx.strokeStyle = withAlpha(palette.accent, 0.85)
      ctx.lineWidth = 6
      ctx.strokeRect(40, 40, CANVAS_W - 80, CANVAS_H - 80)
      ctx.strokeStyle = withAlpha(palette.text, 0.25)
      ctx.lineWidth = 2
      ctx.strokeRect(58, 58, CANVAS_W - 116, CANVAS_H - 116)
      ctx.restore()

      drawKicker(ctx, spec, CANVAS_W / 2, INSET + 40, "center", accent)

      ctx.textAlign = "center"
      ctx.textBaseline = "alphabetic"
      const midY = CANVAS_H * 0.48
      if (spec.templateId !== "event") {
        ctx.font = `${italic}800 ${px(82)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW - 120)
        let y = midY - (linesA.length * px(90)) / 2 - 80
        for (const l of linesA) {
          ctx.fillText(l, CANVAS_W / 2, y)
          y += px(90)
        }
        ctx.font = `${italic}900 64px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", CANVAS_W / 2, midY + 20)
        let yb = midY + 90
        ctx.font = `${italic}800 ${px(82)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW - 120)
        for (const l of linesB) {
          ctx.fillText(l, CANVAS_W / 2, yb)
          yb += px(90)
        }
      } else {
        ctx.font = `${italic}800 40px ${titleFont}`
        ctx.fillStyle = accent
        const yAfterCat = drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          CANVAS_W / 2,
          midY - 200,
          maxW - 120,
          48,
          "center",
        )
        ctx.font = `${italic}900 ${px(88)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          CANVAS_W / 2,
          yAfterCat + 80,
          maxW - 120,
          px(96),
          "center",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      if (rows.length > 0) {
        const lineH = 52
        const boxH = rows.length * lineH + 36
        const boxY = CANVAS_H - INSET - boxH - 24
        ctx.save()
        ctx.fillStyle = darkBg ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.55)"
        roundRect(ctx, INSET + 20, boxY, CANVAS_W - INSET * 2 - 40, boxH, 20)
        ctx.fill()
        ctx.restore()
        drawInfoRows(
          ctx,
          rows,
          INSET + 52,
          boxY + 36,
          CANVAS_W - INSET * 2 - 104,
          lineH,
          accent,
          textColor,
          spec.typography.bodyFont,
          spec.emphasizedInfo ?? [],
        )
      }
      break
    }

    case "diagonal-split": {
      // corte diagonal — metade accent, metade foto/fundo
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(CANVAS_W * 0.62, 0)
      ctx.lineTo(CANVAS_W * 0.34, CANVAS_H)
      ctx.lineTo(0, CANVAS_H)
      ctx.closePath()
      ctx.clip()
      ctx.fillStyle = withAlpha(palette.accent, 0.85)
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(CANVAS_W * 0.62, 0)
      ctx.lineTo(CANVAS_W, 0)
      ctx.lineTo(CANVAS_W, CANVAS_H)
      ctx.lineTo(CANVAS_W * 0.34, CANVAS_H)
      ctx.closePath()
      ctx.clip()
      if (photo) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, photoOpacity + 0.15)
        drawImageCover(ctx, photo, CANVAS_W * 0.3, 0, CANVAS_W * 0.7, CANVAS_H)
        ctx.restore()
      } else {
        ctx.fillStyle = palette.bg
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      }
      ctx.restore()
      // scrim diagonal para leitura
      ctx.save()
      const g = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H)
      g.addColorStop(0, "rgba(0,0,0,0.35)")
      g.addColorStop(0.5, "rgba(0,0,0,0)")
      g.addColorStop(1, "rgba(0,0,0,0.55)")
      ctx.fillStyle = g
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()

      drawKicker(ctx, spec, INSET, INSET + 44, "left", accent)

      ctx.textAlign = "left"
      ctx.textBaseline = "alphabetic"
      const left = INSET + 12
      if (spec.templateId !== "event") {
        ctx.font = `${italic}800 ${px(80)}px ${titleFont}`
        ctx.fillStyle = textColor
        const yAfterA = drawWrapped(
          ctx,
          spec.teamA.toUpperCase(),
          left,
          CANVAS_H * 0.36,
          CANVAS_W * 0.55,
          px(84),
          "left",
        )
        ctx.font = `${italic}900 56px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", left, yAfterA + 4)
        ctx.font = `${italic}800 ${px(80)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          spec.teamB.toUpperCase(),
          left,
          yAfterA + 96,
          CANVAS_W * 0.55,
          px(84),
          "left",
        )
      } else {
        ctx.font = `${italic}800 42px ${titleFont}`
        ctx.fillStyle = accent
        const yAfterCat = drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          left,
          CANVAS_H * 0.34,
          CANVAS_W * 0.55,
          48,
          "left",
        )
        ctx.font = `${italic}900 ${px(88)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          left,
          yAfterCat + 88,
          CANVAS_W * 0.55,
          px(96),
          "left",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      drawInfoRows(
        ctx,
        rows,
        INSET + 12,
        CANVAS_H - INSET - 130,
        CANVAS_W * 0.5,
        54,
        accent,
        textColor,
        spec.typography.bodyFont,
        spec.emphasizedInfo ?? [],
      )
      break
    }

    case "top-block": {
      // bloco sólido no topo com título, foto embaixo
      ctx.save()
      ctx.fillStyle = darkBg
        ? withAlpha(palette.accent, 0.14)
        : withAlpha(palette.accent, 0.08)
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H * 0.46)
      ctx.restore()

      drawKicker(ctx, spec, CANVAS_W / 2, INSET + 40, "center", accent)

      ctx.textAlign = "center"
      ctx.textBaseline = "alphabetic"
      if (spec.templateId !== "event") {
        ctx.font = `${italic}800 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW)
        let y = INSET + 190
        for (const l of linesA) {
          ctx.fillText(l, CANVAS_W / 2, y)
          y += px(88)
        }
        ctx.font = `${italic}900 56px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", CANVAS_W / 2, y + 20)
        ctx.font = `${italic}800 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        let yb = y + 100
        const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW)
        for (const l of linesB) {
          ctx.fillText(l, CANVAS_W / 2, yb)
          yb += px(88)
        }
      } else {
        ctx.font = `${italic}800 42px ${titleFont}`
        ctx.fillStyle = accent
        const yAfterCat = drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          CANVAS_W / 2,
          INSET + 160,
          maxW,
          48,
          "center",
        )
        ctx.font = `${italic}900 ${px(90)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          CANVAS_W / 2,
          yAfterCat + 80,
          maxW,
          px(98),
          "center",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      if (rows.length > 0) {
        const lineH = 54
        const boxH = rows.length * lineH + 40
        const boxY = CANVAS_H - INSET - boxH
        ctx.save()
        ctx.fillStyle = darkBg ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.7)"
        roundRect(ctx, INSET, boxY, CANVAS_W - INSET * 2, boxH, 24)
        ctx.fill()
        ctx.restore()
        drawInfoRows(
          ctx,
          rows,
          INSET + 36,
          boxY + 38,
          CANVAS_W - INSET * 2 - 72,
          lineH,
          accent,
          textColor,
          spec.typography.bodyFont,
          spec.emphasizedInfo ?? [],
        )
      }
      break
    }

    case "poster-type": {
      // tipografia gigante ocupando tudo, faixas horizontais de acento
      ctx.save()
      ctx.fillStyle = withAlpha(palette.accent, 0.16)
      ctx.fillRect(0, CANVAS_H * 0.3, CANVAS_W, CANVAS_H * 0.12)
      ctx.fillStyle = withAlpha(palette.accent, 0.16)
      ctx.fillRect(0, CANVAS_H * 0.62, CANVAS_W, CANVAS_H * 0.12)
      ctx.restore()

      drawKicker(ctx, spec, INSET, INSET + 44, "left", accent)

      ctx.textAlign = "left"
      ctx.textBaseline = "alphabetic"
      const left = INSET
      if (spec.templateId !== "event") {
        ctx.font = `${italic}900 ${px(110)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          spec.teamA.toUpperCase(),
          left,
          CANVAS_H * 0.3,
          CANVAS_W - INSET * 2,
          px(112),
          "left",
        )
        ctx.font = `${italic}900 90px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", left, CANVAS_H * 0.45)
        ctx.font = `${italic}900 ${px(110)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          spec.teamB.toUpperCase(),
          left,
          CANVAS_H * 0.58,
          CANVAS_W - INSET * 2,
          px(112),
          "left",
        )
      } else {
        ctx.font = `${italic}900 ${px(120)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          left,
          CANVAS_H * 0.36,
          CANVAS_W - INSET * 2,
          px(124),
          "left",
        )
        ctx.font = `${italic}800 44px ${titleFont}`
        ctx.fillStyle = accent
        drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          left,
          CANVAS_H * 0.72,
          CANVAS_W - INSET * 2,
          50,
          "left",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      drawInfoRows(
        ctx,
        rows,
        INSET + 8,
        CANVAS_H - INSET - 120,
        CANVAS_W - INSET * 2 - 16,
        54,
        accent,
        textColor,
        spec.typography.bodyFont,
        spec.emphasizedInfo ?? [],
      )
      break
    }

    case "minimal-card": {
      // cartão flutuante sobre fundo claro — editorial
      ctx.save()
      const cardY = CANVAS_H * 0.24
      const cardH = CANVAS_H * 0.56
      ctx.shadowColor = "rgba(0,0,0,0.25)"
      ctx.shadowBlur = 40
      ctx.shadowOffsetY = 16
      ctx.fillStyle = palette.bg
      roundRect(ctx, INSET, cardY, CANVAS_W - INSET * 2, cardH, 28)
      ctx.fill()
      ctx.restore()
      if (photo) {
        ctx.save()
        ctx.globalAlpha = Math.min(0.5, photoOpacity + 0.2)
        roundRect(ctx, INSET, cardY, CANVAS_W - INSET * 2, cardH, 28)
        ctx.clip()
        ctx.filter = "grayscale(0.6)"
        drawImageCover(ctx, photo, INSET, cardY, CANVAS_W - INSET * 2, cardH)
        ctx.restore()
      }

      ctx.textAlign = "center"
      ctx.textBaseline = "alphabetic"
      if (spec.templateId !== "event") {
        ctx.font = `${italic}800 ${px(76)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW - 100)
        let y = cardY + 190
        for (const l of linesA) {
          ctx.fillText(l, CANVAS_W / 2, y)
          y += px(82)
        }
        ctx.font = `${italic}900 52px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", CANVAS_W / 2, y + 12)
        ctx.font = `${italic}800 ${px(76)}px ${titleFont}`
        ctx.fillStyle = textColor
        let yb = y + 90
        const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW - 100)
        for (const l of linesB) {
          ctx.fillText(l, CANVAS_W / 2, yb)
          yb += px(82)
        }
      } else {
        ctx.font = `${italic}800 38px ${titleFont}`
        ctx.fillStyle = accent
        drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          CANVAS_W / 2,
          cardY + 130,
          maxW - 100,
          44,
          "center",
        )
        ctx.font = `${italic}900 ${px(84)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          CANVAS_W / 2,
          cardY + 250,
          maxW - 100,
          px(92),
          "center",
        )
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      drawInfoRows(
        ctx,
        rows,
        INSET + 60,
        CANVAS_H - INSET - 160,
        CANVAS_W - INSET * 2 - 120,
        52,
        accent,
        textColor,
        spec.typography.bodyFont,
        spec.emphasizedInfo ?? [],
      )
      break
    }

    case "neon-night": {
      // fundo escuro profundo, texto com brilho neon (simulado com shadow)
      ctx.save()
      ctx.shadowColor = withAlpha(palette.accent, 0.85)
      ctx.shadowBlur = 50
      ctx.fillStyle = palette.bg
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()

      drawKicker(ctx, spec, CANVAS_W / 2, INSET + 44, "center", accent)

      ctx.textAlign = "center"
      ctx.textBaseline = "alphabetic"
      const midY = CANVAS_H * 0.5
      if (spec.templateId !== "event") {
        ctx.save()
        ctx.shadowColor = withAlpha(palette.accent, 0.9)
        ctx.shadowBlur = 30
        ctx.font = `${italic}800 ${px(88)}px ${titleFont}`
        ctx.fillStyle = textColor
        const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW)
        let y = midY - (linesA.length * px(96)) / 2 - 70
        for (const l of linesA) {
          ctx.fillText(l, CANVAS_W / 2, y)
          y += px(96)
        }
        ctx.font = `${italic}900 110px ${titleFont}`
        ctx.fillStyle = accent
        ctx.fillText("VS", CANVAS_W / 2, midY + 32)
        ctx.font = `${italic}800 ${px(88)}px ${titleFont}`
        ctx.fillStyle = textColor
        let yb = midY + 110
        const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW)
        for (const l of linesB) {
          ctx.fillText(l, CANVAS_W / 2, yb)
          yb += px(96)
        }
        ctx.restore()
      } else {
        ctx.save()
        ctx.shadowColor = withAlpha(palette.accent, 0.9)
        ctx.shadowBlur = 30
        ctx.font = `${italic}800 42px ${titleFont}`
        ctx.fillStyle = accent
        const yAfterCat = drawWrapped(
          ctx,
          (spec.category || "").toUpperCase(),
          CANVAS_W / 2,
          midY - 210,
          maxW,
          48,
          "center",
        )
        ctx.font = `${italic}900 ${px(92)}px ${titleFont}`
        ctx.fillStyle = textColor
        drawWrapped(
          ctx,
          (spec.title || "EVENTO").toUpperCase(),
          CANVAS_W / 2,
          yAfterCat + 84,
          maxW,
          px(100),
          "center",
        )
        ctx.restore()
      }

      const rows: Array<FlyerInfoRow> = []
      if (spec.date) rows.push({ icon: "date", text: spec.date })
      if (spec.time) rows.push({ icon: "time", text: spec.time })
      if (spec.location) rows.push({ icon: "location", text: spec.location })
      if (rows.length > 0) {
        const lineH = 56
        const boxH = rows.length * lineH + 44
        const boxY = CANVAS_H - INSET - boxH
        ctx.save()
        ctx.fillStyle = "rgba(0,0,0,0.6)"
        roundRect(ctx, INSET, boxY, CANVAS_W - INSET * 2, boxH, 24)
        ctx.fill()
        ctx.strokeStyle = withAlpha(palette.accent, 0.4)
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
        drawInfoRows(
          ctx,
          rows,
          INSET + 36,
          boxY + 40,
          CANVAS_W - INSET * 2 - 72,
          lineH,
          accent,
          textColor,
          spec.typography.bodyFont,
          spec.emphasizedInfo ?? [],
        )
      }
      break
    }
  }
}

/** Normaliza a spec (paleta, tratamentos, opacidade) antes de desenhar. */
function normalizeSpec(
  spec: FlyerArtSpec,
): FlyerArtSpec & { photoOpacity: number } {
  const style = styleById(spec.styleId)
  const palette = {
    bg: clampHex(spec.palette.bg, "#0b0b10"),
    text: clampHex(spec.palette.text, "#ffffff"),
    accent: clampHex(spec.palette.accent, "#eab308"),
    accentSoft: clampHex(spec.palette.accentSoft, "#f97316"),
  }
  return {
    ...spec,
    palette,
    treatments: style?.treatments ?? spec.treatments,
    photoOpacity: style?.photoOpacity ?? 0.6,
  }
}

/** Desenha a arte completa em um contexto JÁ existente (preview persistente).
 * Mesma rotina exata do export: quem desenha no preview é ESTA função, e o
 * export usa renderFlyerToCanvas — impossível divergirem. */
export function renderFlyerToCanvasInto(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  spec: FlyerArtSpec,
  assets: FlyerRenderAssets,
): void {
  const normalized = normalizeSpec(spec)

  // fundo base
  ctx.fillStyle = normalized.palette.bg
  ctx.fillRect(0, 0, width, height)

  // escudo usado como FUNDO — entra antes da arte, cobrindo o canvas inteiro
  if (normalized.badge?.badgeAsBackground && assets.badge) {
    drawImageCover(ctx, assets.badge, 0, 0, width, height)
    ctx.fillStyle = withAlpha("#0b0b10", 0.55)
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = normalized.palette.bg
  }

  // desenha a arte completa — idêntico ao export
  drawLayout(ctx, normalized, assets.bg, normalized.photoOpacity)

  // escudo do time — por cima de tudo, último elemento da arte (só quando
  // NÃO está sendo usado como fundo)
  if (assets.badge && !normalized.badge?.badgeAsBackground) {
    drawBadge(ctx, assets.badge, normalized.badgeScale ?? 1)
  }
}

/** Desenha a arte completa em um canvas novo — MESMA rotina do export. */
export function renderFlyerToCanvas(
  spec: FlyerArtSpec,
  assets: FlyerRenderAssets,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = CANVAS_W
  canvas.height = CANVAS_H
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D não disponível neste navegador")
  renderFlyerToCanvasInto(ctx, canvas.width, canvas.height, spec, assets)
  return canvas
}
export async function renderFlyerCanvas(
  spec: FlyerArtSpec,
  assets: FlyerRenderAssets,
): Promise<FlyerRenderResult> {
  const canvas = renderFlyerToCanvas(spec, assets)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png"),
  )
  if (!blob || blob.size < 1024) {
    throw new Error("Exportação falhou: arquivo PNG vazio ou inválido")
  }
  return { blob, width: CANVAS_W, height: CANVAS_H }
}

// --- carga de imagem com CORS para o canvas não ficar tainted ---
export function loadImageForCanvas(
  src: string,
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export async function loadFlyerAssets(
  bgSrc: string | null,
  badgeSrc: string | null,
): Promise<FlyerRenderAssets> {
  const [bg, badge] = await Promise.all([
    bgSrc ? loadImageForCanvas(bgSrc) : Promise.resolve(null),
    badgeSrc ? loadImageForCanvas(badgeSrc) : Promise.resolve(null),
  ])
  return { bg, badge }
}

export function flyerFileName(spec: FlyerArtSpec): string {
  const base =
    spec.templateId === "event"
      ? spec.title || "evento-esportivo"
      : `${spec.teamA}-vs-${spec.teamB}`
  const slug =
    base
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "flyer"
  return `flyer-${slug}.png`
}
