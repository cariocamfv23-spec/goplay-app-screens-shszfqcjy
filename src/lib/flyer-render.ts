// FASE FLYER CREATOR 1.0 — renderizador de arte em Canvas 2D (client-side).
//
// Por que canvas nativo em vez de html-to-image / dom-to-image:
//  - o projeto não tinha nenhuma lib de snapshot DOM instalada; importar uma
//    lib nova só para isso adicionaria dependência e riscos de fontes/imagens.
//  - desenhar direto no canvas garante dimensão/proporção EXATAS do arquivo
//    exportado (1080x1440, proporção 3:4 da pré-visualização) e não depende de
//    serializar o DOM — evita export vazio, recorte e fonte fallback.
//  - as imagens usadas (usuária e acervo Goplay) são carregadas com
//    crossOrigin="anonymous" a partir de origens com CORS aberto (CDN de
//    ilustrações do app). Sem CORS o canvas ficaria "tainted" e o toBlob()
//    falharia. Imagem local (FileReader dataURL) não precisa de CORS.
//
// Este renderizador reproduz o MESMO layout do componente FlyerPreview
// (src/pages/explore/FlyerCreator.tsx): mesmas cores, mesmas posições, mesmos
// textos. Qualquer ajuste visual precisa ser feito nos dois lugares.

import {
  FLYER_CANVAS_HEIGHT,
  FLYER_CANVAS_WIDTH,
  type FlyerArtSpec,
  type FlyerLayout,
} from "./flyer-types"

export interface FlyerRenderAssets {
  bg: HTMLImageElement | null
}

export interface FlyerRenderResult {
  blob: Blob
  width: number
  height: number
}

const CANVAS_W = FLYER_CANVAS_WIDTH
const CANVAS_H = FLYER_CANVAS_HEIGHT

const INSET = 48 // margem base do conteúdo (em px de canvas)
const FONT_STACK = `"Inter", "Segoe UI", system-ui, sans-serif`

function clampHex(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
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

// --- glifos dos itens de rodapé (calendário, relógio, pin), desenhados à mão ---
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

function drawGradientScrim(
  ctx: CanvasRenderingContext2D,
  layout: FlyerLayout,
  accent: string,
): void {
  if (layout === "classic") {
    // espelha bg-gradient-to-t from-black via-transparent to-black/60
    const g = ctx.createLinearGradient(0, CANVAS_H, 0, 0)
    g.addColorStop(0, "rgba(0,0,0,1)")
    g.addColorStop(0.5, "rgba(0,0,0,0)")
    g.addColorStop(1, "rgba(0,0,0,0.6)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    return
  }
  if (layout === "modern") {
    // faixa lateral de acento + gradientes de leitura (espelham o preview)
    ctx.save()
    ctx.fillStyle = accent
    ctx.globalAlpha = 0.9
    ctx.fillRect(0, 0, CANVAS_W / 3, CANVAS_H)
    ctx.restore()
    const gl = ctx.createLinearGradient(0, 0, CANVAS_W, 0)
    gl.addColorStop(0, "rgba(0,0,0,0.8)")
    gl.addColorStop(0.55, "rgba(0,0,0,0)")
    ctx.fillStyle = gl
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    const gb = ctx.createLinearGradient(0, CANVAS_H * 0.5, 0, CANVAS_H)
    gb.addColorStop(0, "rgba(0,0,0,0)")
    gb.addColorStop(1, "rgba(0,0,0,1)")
    ctx.fillStyle = gb
    ctx.fillRect(0, CANVAS_H * 0.5, CANVAS_W, CANVAS_H * 0.5)
    return
  }
  // bold — imagem dessaturada (aplicada no drawImage), escurecida aqui
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
  g.addColorStop(0, "rgba(0,0,0,0.5)")
  g.addColorStop(1, "rgba(0,0,0,0.8)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
}

// Faixa superior "GOPLAY APRESENTA" como pill, igual ao Badge do preview.
// Retorna a linha de base sugerida para o próximo elemento abaixo.
function drawBrandPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  align: CanvasTextAlign,
): number {
  const label = "GOPLAY APRESENTA"
  ctx.save()
  ctx.font = `600 30px ${FONT_STACK}`
  const textW = ctx.measureText(label).width
  const padX = 28
  const pillW = textW + padX * 2
  const pillH = 52
  let left = x - pillW / 2
  if (align === "left") left = x
  ctx.fillStyle = "rgba(255,255,255,0.2)"
  roundRect(ctx, left, y, pillW, pillH, pillH / 2)
  ctx.fill()
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(label, left + pillW / 2, y + pillH / 2 + 1)
  ctx.restore()
  return y + pillH
}

function drawModernBrandPill(ctx: CanvasRenderingContext2D): number {
  return drawBrandPill(ctx, INSET, INSET + 12, "left")
}

interface FlyerInfoRow {
  icon: "date" | "time" | "location"
  text: string
}

// --- rodapé: data/hora/local com glifos, dentro (ou fora) do cartão escuro ---
function drawInfoBlock(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign,
): void {
  const rows: Array<FlyerInfoRow> = []
  if (spec.date) rows.push({ icon: "date", text: spec.date })
  if (spec.time) rows.push({ icon: "time", text: spec.time })
  if (spec.location) rows.push({ icon: "location", text: spec.location })
  if (rows.length === 0) return

  const iconSize = 30
  const lineH = 54
  ctx.save()
  ctx.font = `500 34px ${FONT_STACK}`
  ctx.textBaseline = "middle"
  const showIcons = align === "left" || align === "center"
  const iconX = align === "left" ? x : x - maxWidth / 2 - 40
  const textX =
    align === "left"
      ? x + iconSize + 18
      : x + iconSize + 18 - (align === "center" ? maxWidth / 2 - 40 : 0)
  rows.forEach((row, i) => {
    const rowY = y + i * lineH
    if (showIcons) {
      if (row.icon === "date")
        drawCalendarGlyph(ctx, iconX, rowY, iconSize, spec.accentColor)
      if (row.icon === "time")
        drawClockGlyph(ctx, iconX, rowY, iconSize, spec.accentColor)
      if (row.icon === "location")
        drawPinGlyph(ctx, iconX, rowY, iconSize, spec.accentColor)
    }
    ctx.fillStyle = "rgba(255,255,255,0.96)"
    drawWrapped(
      ctx,
      row.text,
      textX,
      rowY,
      maxWidth - iconSize - 18,
      lineH,
      "left",
    )
  })
  ctx.restore()
}

function drawWatermark(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = "#ffffff"
  ctx.font = `500 22px ${FONT_STACK}`
  ctx.textAlign = "right"
  ctx.textBaseline = "bottom"
  ctx.fillText("Goplay Design", CANVAS_W - 24, CANVAS_H - 18)
  ctx.restore()
}

function drawMatchupBody(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec,
  layout: FlyerLayout,
  topY: number,
): void {
  const accent = spec.accentColor

  if (layout === "modern") {
    // nomes empilhados à esquerda, ancorados no rodapé (como no preview)
    const left = INSET + 24
    const maxW = CANVAS_W * 0.52
    const bottom = CANVAS_H - INSET - 170
    ctx.save()
    ctx.textAlign = "left"
    ctx.textBaseline = "alphabetic"
    ctx.font = `800 88px ${FONT_STACK}`
    ctx.fillStyle = "#ffffff"
    let y = drawWrapped(
      ctx,
      spec.teamA.toUpperCase(),
      left,
      bottom - 200,
      maxW,
      94,
      "left",
    )
    ctx.fillStyle = accent
    ctx.font = `900 italic 64px ${FONT_STACK}`
    ctx.fillText("VS", left, y + 12)
    ctx.fillStyle = "#ffffff"
    ctx.font = `800 88px ${FONT_STACK}`
    drawWrapped(ctx, spec.teamB.toUpperCase(), left, y + 130, maxW, 94, "left")
    ctx.restore()
    return
  }

  // classic e bold — nomes centralizados, empilhados com VS entre eles
  const nameFont = `800 ${layout === "bold" ? 96 : 76}px ${FONT_STACK}`
  const lineStep = layout === "bold" ? 102 : 82
  const maxW = CANVAS_W - INSET * 2 - 80
  const vsCenterY = CANVAS_H * 0.47

  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  // nome A acima do VS
  ctx.font = nameFont
  ctx.fillStyle = layout === "bold" ? "#ffffff" : spec.primaryColor
  const linesA = wrapText(ctx, spec.teamA.toUpperCase(), maxW)
  let yA =
    vsCenterY - (linesA.length * lineStep) / 2 - (layout === "bold" ? 60 : 48)
  for (const line of linesA) {
    ctx.fillText(line, CANVAS_W / 2, yA)
    yA += lineStep
  }
  // nome B abaixo do VS
  ctx.font = nameFont
  ctx.fillStyle = layout === "bold" ? "#ffffff" : spec.primaryColor
  const linesB = wrapText(ctx, spec.teamB.toUpperCase(), maxW)
  let yB = vsCenterY + (layout === "bold" ? 150 : 120)
  for (const line of linesB) {
    ctx.fillText(line, CANVAS_W / 2, yB)
    yB += lineStep
  }
  ctx.restore()

  if (layout === "bold") {
    // VS gigante em texto gradiente branco→cinza, igual ao preview
    ctx.save()
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = `900 italic 130px ${FONT_STACK}`
    const grad = ctx.createLinearGradient(
      CANVAS_W / 2 - 120,
      0,
      CANVAS_W / 2 + 120,
      0,
    )
    grad.addColorStop(0, "#ffffff")
    grad.addColorStop(1, "#6b7280")
    ctx.fillStyle = grad
    ctx.fillText("VS", CANVAS_W / 2, vsCenterY + 8)
    ctx.restore()
  } else {
    // VS em pill circular translúcida, igual ao preview clássico
    ctx.save()
    ctx.fillStyle = "rgba(255,255,255,0.1)"
    ctx.strokeStyle = "rgba(255,255,255,0.2)"
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(CANVAS_W / 2, vsCenterY - 8, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = "#ffffff"
    ctx.font = `900 30px ${FONT_STACK}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("VS", CANVAS_W / 2, vsCenterY - 6)
    ctx.restore()
  }
  void topY
}

function drawEventBody(
  ctx: CanvasRenderingContext2D,
  spec: FlyerArtSpec,
  layout: FlyerLayout,
  topY: number,
): void {
  const accent = spec.accentColor
  if (layout === "modern") {
    // categoria primeiro, título logo abaixo — ancorado no rodapé à esquerda
    const left = INSET + 24
    const maxW = CANVAS_W * 0.52
    const bottom = CANVAS_H - INSET - 170
    ctx.save()
    ctx.textBaseline = "alphabetic"
    ctx.textAlign = "left"
    ctx.fillStyle = accent
    ctx.font = `800 52px ${FONT_STACK}`
    const yAfterCat = drawWrapped(
      ctx,
      (spec.category || "Categoria Livre").toUpperCase(),
      left,
      bottom - 170,
      maxW,
      58,
      "left",
    )
    ctx.fillStyle = "#ffffff"
    ctx.font = `900 76px ${FONT_STACK}`
    drawWrapped(
      ctx,
      spec.title.toUpperCase(),
      left,
      yAfterCat + 96,
      maxW,
      84,
      "left",
    )
    ctx.restore()
    return
  }

  const centeredY = CANVAS_H * 0.42
  ctx.save()
  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  // categoria em destaque no meio da arte (preview: parágrafo text-2xl)
  ctx.fillStyle = accent
  ctx.font = `800 60px ${FONT_STACK}`
  drawWrapped(
    ctx,
    (spec.category || "Categoria Livre").toUpperCase(),
    CANVAS_W / 2,
    centeredY,
    CANVAS_W - INSET * 2 - 80,
    68,
    "center",
  )
  void topY
  ctx.restore()
}

export async function renderFlyerCanvas(
  spec: FlyerArtSpec,
  assets: FlyerRenderAssets,
): Promise<FlyerRenderResult> {
  const canvas = document.createElement("canvas")
  canvas.width = CANVAS_W
  canvas.height = CANVAS_H
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas 2D não disponível neste navegador")

  const primary = clampHex(spec.primaryColor, "#ffffff")
  const accent = clampHex(spec.accentColor, "#eab308")
  const normalized: FlyerArtSpec = {
    ...spec,
    primaryColor: primary,
    accentColor: accent,
  }

  // fundo
  ctx.fillStyle = "#0b0b10"
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  if (assets.bg) {
    if (normalized.layout === "bold") {
      ctx.save()
      ctx.filter = "grayscale(1) contrast(1.2)"
      ctx.globalAlpha = 0.6
      drawImageCover(ctx, assets.bg, 0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()
    } else {
      ctx.save()
      ctx.globalAlpha = 0.75
      drawImageCover(ctx, assets.bg, 0, 0, CANVAS_W, CANVAS_H)
      ctx.restore()
    }
  }
  drawGradientScrim(ctx, normalized.layout, accent)

  // moldura do layout bold (preview: border-4 inset-4)
  if (normalized.layout === "bold") {
    ctx.save()
    ctx.strokeStyle = primary
    ctx.lineWidth = 12
    ctx.strokeRect(44, 44, CANVAS_W - 88, CANVAS_H - 88)
    ctx.restore()
  }

  // cabeçalho: pill "GOPLAY APRESENTA" + (matchup/fight clássico/bold: título)
  const isModern = normalized.layout === "modern"
  const headerX = isModern ? INSET : CANVAS_W / 2
  const headerAlign: CanvasTextAlign = isModern ? "left" : "center"
  const pillBottom = isModern
    ? drawModernBrandPill(ctx)
    : drawBrandPill(ctx, headerX, INSET + 12, headerAlign)

  if (normalized.templateId !== "event" && !isModern) {
    // MATCH DAY / FIGHT NIGHT logo abaixo do pill, como no preview
    ctx.save()
    ctx.textAlign = headerAlign
    ctx.textBaseline = "alphabetic"
    ctx.fillStyle = normalized.layout === "bold" ? accent : primary
    ctx.font = `900 84px ${FONT_STACK}`
    ctx.fillText(
      normalized.templateId === "fight" ? "FIGHT NIGHT" : "MATCH DAY",
      headerX,
      pillBottom + 92,
    )
    ctx.restore()
  }

  // corpo
  if (normalized.templateId === "event") {
    drawEventBody(ctx, normalized, normalized.layout, pillBottom)
  } else {
    drawMatchupBody(ctx, normalized, normalized.layout, pillBottom)
  }

  // rodapé com data/hora/local
  const footerAlign: CanvasTextAlign = isModern ? "left" : "center"
  const footerX = isModern ? INSET : CANVAS_W / 2
  const rows = [normalized.date, normalized.time, normalized.location].filter(
    Boolean,
  ).length
  const lineH = 54
  const footerH = rows * lineH + 48
  const footerY = CANVAS_H - INSET - footerH
  if (!isModern) {
    ctx.save()
    ctx.fillStyle = "rgba(0,0,0,0.4)"
    roundRect(ctx, INSET, footerY, CANVAS_W - INSET * 2, footerH, 28)
    ctx.fill()
    ctx.restore()
  }
  drawInfoBlock(
    ctx,
    normalized,
    footerX,
    footerY + 40,
    CANVAS_W - INSET * 2 - (isModern ? 48 : 96),
    footerAlign,
  )

  drawWatermark(ctx)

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
): Promise<FlyerRenderAssets> {
  const bg = bgSrc ? await loadImageForCanvas(bgSrc) : null
  return { bg }
}

export function flyerFileName(spec: FlyerArtSpec): string {
  const base =
    spec.templateId === "event"
      ? spec.title || "evento"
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
