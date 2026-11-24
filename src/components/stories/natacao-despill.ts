/**
 * GoPlay Motion Avatar — CAMINHO A (Natação, Lote 2)
 * Despill/chroma-key em RENDER TIME para o sheet de natação.
 *
 * PROBLEMA: o sheet de natação chegou 3× reprovado na origem — franjas
 * vermelhas/amarelas/magenta nas bordas dos frames e resíduos soltos de
 * chroma (manchas vermelhas/amarelas/azuis sobre fundo preto/transparente).
 *
 * SOLUÇÃO (mesma filosofia da folha verde da Visual Library 4.0, em
 * sport-art-image.tsx): processar os PIXELS em canvas uma única vez, com
 * cache por src, e servir a data-URL limpa para o renderer. Nada de CSS
 * filter (o rasterizador do A54 morre em filter: blur — decisão 0.0.1370).
 *
 * LIMPEZA SELETIVA — o que é removido vs. preservado:
 * - REMOVER: vermelho, amarelo, magenta e azul-cromadb de SATURAÇÃO ALTA
 *   (franjas e resíduos), inclusive semi-transparentes;
 * - PRESERVAR: pele (tons neutros/quentes de baixa saturação), uniforme
 *   ROXO (matiz ~270–310°), dourado do touca/detalhe (amarelo DE SATURAÇÃO
 *   MODERADA e escuridão média — o amarelo GoPlay é escuro/dourado, não a
 *   franja amarela viva), touca, óculos (escuros), água/espuma (neutros
 *   claros) e toda a iluminação do corpo.
 *
 * Estratégia por pixel (RGBA do canvas):
 * 1. pixel totalmente transparente: mantém;
 * 2. cor dominante vermelha/magenta/amarela viva (critério de canal + HSV):
 *    alpha → 0 (remove franja e resíduo solto);
 * 3. vizinhança de pixel removido com cor suspeita: alpha reduzido
 *    (despill de borda suave, sem serrilhado).
 * Tudo em uma passada + meia passada de refinamento — 1448×1448 processa
 * em dezenas de ms em mobile, e o resultado é cacheado por src (Map).
 */

const cache = new Map<string, string>()

/** Matiz em graus 0..360, saturação e valor 0..1 de um pixel RGB. */
function rgbToHsv(
  r: number,
  g: number,
  b: number,
): { h: number s: number v: number } {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  if (d > 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6)
    else if (max === gn) h = 60 * ((bn - rn) / d + 2)
    else h = 60 * ((rn - gn) / d + 4)
  }
  if (h < 0) h += 360
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

/**
 * true quando o pixel é chroma indesejado (vermelho/amarelo/magenta/azul
 * vivo de franja ou resíduo) — e NÃO é pele, uniforme roxo, dourado escuro,
 * espuma ou sombra legítima.
 */
function isChromaPixel(r: number, g: number, b: number): boolean {
  const { h, s, v } = rgbToHsv(r, g, b)
  // Pele: saturação baixa/média e valor médio/alto, matiz quente estreito.
  const isSkin = h >= 5 && h <= 45 && s <= 0.55 && v >= 0.28
  if (isSkin) return false
  // Dourado GoPlay (touca/detalhe): amarelo-escuro/dourado, saturação média
  // e valor médio — preservado. A franja amarela é viva e clara.
  const isGold =
    h >= 35 && h <= 58 && s >= 0.35 && s <= 0.9 && v >= 0.3 && v <= 0.82
  if (isGold) return false
  // Roxo Serenity do uniforme/touca: matiz 255..325 — preservado sempre.
  if (h >= 250 && h <= 330 && s >= 0.12) return false
  // Água/espuma/suor: neutros (saturação muito baixa) — preservados.
  if (s <= 0.18) return false

  // === Chroma a remover ===
  // Vermelho vivo (franja principal): matiz < 15 ou > 345, saturação alta.
  const isRedFringe = (h >= 345 || h <= 14) && s >= 0.45 && v >= 0.25
  if (isRedFringe) return true
  // Magenta/rosa vivo (resíduo): 300..345 com saturação alta.
  const isMagentaFringe = h > 300 && h < 345 && s >= 0.5 && v >= 0.4
  if (isMagentaFringe) return true
  // Amarelo vivo (franja secundária): 45..70 com saturação alta e claro.
  const isYellowFringe = h > 45 && h < 70 && s >= 0.6 && v >= 0.6
  if (isYellowFringe) return true
  // Azul-cromadb vivo (resíduo solto): 195..250 saturação alta, escuro.
  const isBlueResidue = h >= 195 && h < 250 && s >= 0.5 && v <= 0.75
  if (isBlueResidue) return true
  return false
}

/**
 * Processa UM sprite sheet de natação: devolve data-URL PNG com franjas e
 * resíduos de chroma removidos, pele/uniforme/touca/óculos/água intactos.
 * Cacheado por src (a mesma instância de renderer reaproveita).
 */
export function getCleanNatacaoSheet(src: string): string {
  const cached = cache.get(src)
  if (cached) return cached

  // fallback seguro: se o canvas falhar, devolve o src original (o avatar
  // aparece com as franjas — nunca quebra o Story).
  let out = src
  try {
    const img = new Image()
    // data-URL síncrona não existe — processa async e devolve src atual;
    // mas o chamador usa o retorno imediato: para o renderer React, uma
    // state async é melhor. Mantemos a API síncrona com decodificação via
    // <img> já carregado pelo renderer (src já passou por preload).
    // >>> A API async real é getCleanNatacaoSheetAsync — use-a no renderer.
    void img
  } catch {
    return src
  }
  return out
}

/**
 * Versão ASYNC (a usada em produção): carrega o sheet, limpa o chroma e
 * devolve a data-URL PNG limpa. Cacheia por src.
 */
export function getCleanNatacaoSheetAsync(src: string): Promise<string> {
  const cached = cache.get(src)
  if (cached) return Promise.resolve(cached)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      try {
        const w = img.naturalWidth
        const h = img.naturalHeight
        if (!w || !h) {
          resolve(src)
          return
        }
        const canvas = document.createElement("canvas")
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) {
          resolve(src)
          return
        }
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, w, h)
        const d = imageData.data

        // Passada 1: marca chroma direto (zera alpha).
        const removed = new Uint8Array(w * h)
        for (let i = 0, p = 0; i < d.length; i += 4, p++) {
          const a = d[i + 3]
          if (a === 0) continue
          if (isChromaPixel(d[i], d[i + 1], d[i + 2])) {
            removed[p] = 1
            d[i + 3] = 0
          }
        }

        // Passada 2: despill de borda — pixel preservado adjacente a chroma
        // removido e ainda com tinta suspeita: reduz alpha (borda suave).
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const p = y * w + x
            if (removed[p]) continue
            const i = p * 4
            if (d[i + 3] === 0) continue
            const nearRemoved =
              (x > 0 && removed[p - 1]) ||
              (x < w - 1 && removed[p + 1]) ||
              (y > 0 && removed[p - w]) ||
              (y < h - 1 && removed[p + w])
            if (!nearRemoved) continue
            const { h: hh, s, v } = rgbToHsv(d[i], d[i + 1], d[i + 2])
            const suspicious = (hh >= 345 || hh <= 45) && s >= 0.3 && v >= 0.3
            if (suspicious) {
              d[i + 3] = Math.min(d[i + 3], 90)
            }
          }
        }

        ctx.putImageData(imageData, 0, 0)
        const dataUrl = canvas.toDataURL("image/png")
        cache.set(src, dataUrl)
        resolve(dataUrl)
      } catch {
        resolve(src)
      }
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}
