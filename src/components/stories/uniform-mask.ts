/**
 * GoPlay Motion Avatar — Etapa 2A (máscaras 3ª geração)
 *
 * HISTÓRICO DE CAUSAS RAIZ (auditoria completa da cadeia 0.0.1341 → 0.0.1347):
 *
 * SINTOMA 1 — "controle do meio muda o calção, não os meiões": a UI SEMPRE
 * escreveu no campo certo; o que enganava era a RENDERIZAÇÃO: em
 * 0.0.1343/1344 o seletor sincronizava shorts↔socks no modo "partial" (as
 * duas cores mudavam JUNTAS) e a máscara antiga do calção alcançava as
 * canelas, então mexer no "meião" (que puxava o calção junto) pintava o
 * quadril — para o usuário, o controle do meio era o do calção. Correção:
 * modo "partial"/"whole" BLOQUEIA a personalização (aviso claro) e a
 * sincronização foi eliminada — cada controle escreve exclusivamente no seu
 * campo.
 *
 * SINTOMA 2 — "só um pedaço da camiseta muda de cor": a antiga máscara usava
 * janela de matiz ESTREITA (roxo 220°–330°, S≥0,18, V≥0,12) + flood fill a
 * partir de UMA âncora (0,5/0,38) num raio de busca de 8 px. Qualquer região
 * do tecido em tom diferente (sombra 3D profunda sob o braço, brilho do
 * tecido, faixa de gola, mangas em contra-luz, S<0,18 nos realces, V<0,12
 * nos vincos, ou desconectada da âncora em poses de pernas abertas) ficava
 * FORA da máscara → só um pedaço da camisa mudava de cor.
 *
 * SINTOMA 3 (0.0.1346/1347) — "a cor do meião vai para a CHUTEIRA": a
 * chuteira do personagem é DOURADA (mesma família de cor do meião), e o
 * Y-range de meiões ia até 0,87 — dentro da chuteira. O critério de cor
 * sozinho NÃO separa meião de chuteira (mesma família de matiz); a
 * separação é POSICIONAL + MORFOLÓGICA (ver PIECE_Y_RANGE.socks e
 * SOCKS_TUBE_MAX_FRACTION em applySocksLegRowLimit). Camisa e calção:
 * intocados.
 *
 * HONESTIDADE DAS MEDIDAS: os números de Y abaixo (0.70/0.83, tubo ≈9%,
 * tecido até ≈0.825, chuteira a partir de ≈0.835) são HIPÓTESES de
 * calibração — o script scripts/audit-socks-mask.mjs foi escrito mas NUNCA
 * chegou a rodar neste ambiente (sem shell). A auditoria de pixels reais
 * acontece AO VIVO na rota /debug/avatar-mask
 * (uniform-socks-audit.ts + UniformMaskProof.tsx), que mede do asset real
 * decodificado: bounding box da máscara de meiões por perna e por frame,
 * última linha com ouro denso e perfil de densidade de ouro por linha —
 * tudo em coordenadas normalizadas 0–1. Se a prova visual mostrar recorte
 * curto ou vazamento na chuteira, AJUSTAR AQUI com o número medido.
 *
 * A 3ª geração resolve com SEIS mecanismos, todos por frame:
 * A. MULTI-ÂNCORAS por peça (3 a 4 sementes espalhadas na superfície
 *    esperada da peça, raio de busca 12 px) — uma âncora que caiu em sombra
 *    não mata a peça;
 * B. JANELA DE COR RELAXADA POR CLASSES: o critério de semente aceita o
 *    tecido em QUALQUER iluminação (matiz amplo na família da peça, V≥0,04
 *    para pegar vincos profundos, piso de saturação baixo) — a separação não
 *    vem da janela, vem da CONECTIVIDADE;
 * C. MODO PONTE: no flood fill, um pixel que NÃO passa no critério pode ser
 *    atravessado (até 3 px: costura, vinco de contraste alto, reflexo
 *    quase-branco) se houver pixel válido além dele;
 * D. REABSORÇÃO PÓS-FILL: seeds válidos desconectados com ≥2 vizinhos de
 *    máscara num raio de 2 px são absorvidos — itera até estabilizar;
 * E. PREENCHIMENTO DE BOLSÕES (hole closing): qualquer buraco FECHADO dentro
 *    do blob da peça (contorno do número, sombra da gola) vira máscara;
 * F. EXCLUSÃO POR POSIÇÃO REDUZIDA: só o piso (chuteiras/sombra de contato)
 *    é exclusão dura; a bola é um blob isolado que o flood fill ancorado no
 *    tronco nunca alcança — a faixa alta direita da camisa volta a ser
 *    mascarável.
 *
 * A pele fica fora por saturação + Y-range da peça + conectividade. A
 * recoloração (uniform-recolor.ts) troca SÓ o matiz e preserva S relativa e
 * V por pixel — textura, dobras e volume permanecem. Este módulo é PURO
 * (sem DOM): a carga do sheet e a evidência ficam em uniform-calibrate.ts.
 */

/** Chave de uma peça do uniforme. */
export type UniformPieceKey = "shirt" | "shorts" | "socks"

/** Frame do sheet: 4 colunas × 4 linhas. */
export const SHEET_COLS = 4
export const SHEET_ROWS = 4
export const SHEET_FRAMES = 16

/* ------------------------------------------------------------------ */
/* Âncoras — MÚLTIPLAS sementes por peça (fração da célula).            */
/* Futebolista em corrida com bola: medidas do frame 0 do asset real.  */
/* ------------------------------------------------------------------ */
interface PieceAnchor {
  x: number
  y: number
}

/**
 * Camisa: tronco central + baixo do tronco + ombro esquerdo + ombro direito.
 * Calção: quadril centro + coxa esquerda + coxa direita.
 * Meiões: canela esquerda alta + canela direita alta + centro (pernas
 * alternam pose entre frames).
 */
const PIECE_ANCHORS: Record<UniformPieceKey, PieceAnchor[]> = {
  shirt: [
    { x: 0.5, y: 0.36 },
    { x: 0.5, y: 0.44 },
    { x: 0.38, y: 0.32 },
    { x: 0.62, y: 0.32 },
  ],
  shorts: [
    { x: 0.5, y: 0.52 },
    { x: 0.42, y: 0.57 },
    { x: 0.58, y: 0.57 },
  ],
  // HOTFIX meiões (relato: "a cor do meião vai para o joelho"): as âncoras
  // antigas em y 0.68/0.74 caíam no JOELHO/canela alta (pele) em vários
  // frames e o flood fill subia pela pele. Todas as âncoras de meiões agora
  // ficam NO TECIDO do meião (canela média), sempre abaixo do joelho e
  // acima do fim do tecido (≈0.825 — hipótese, ver cabeçalho) — a chuteira
  // nunca é semente.
  socks: [
    { x: 0.44, y: 0.78 },
    { x: 0.56, y: 0.78 },
    { x: 0.5, y: 0.82 },
  ],
}

/**
 * Janela de cor POR CLASSES de tecido — RELAXADA de propósito: a separação
 * entre peças NÃO vem daqui (vem da âncora + conectividade), a janela só
 * precisa aceitar o tecido em QUALQUER iluminação e recusar PELE e FUNDO.
 *
 * - purple: uniforme roxo (Roxo Serenity) em todas as luzes, incluindo
 *   sombras azuladas e realces lavados (S pode cair a 0,10 e V a 0,04);
 * - gold: meião dourado / detalhes Dourado Soft (matiz 20°–85°), com piso
 *   de saturação ACIMA da pele (pele do personagem: S≤0,42 medido); realces
 *   quase-brancos do tecido entram pelas faixas extra (20°–100° baixo-S não:
 *   realce branco tem S<0,42 — coberto pela reabsorção D e bolsões E).
 *   OBS: "S≤0,42 medido" refere-se à calibração da 0.0.1346 (pele); os
 *   números de Y dos meiões NÃO foram medidos por script (ver cabeçalho).
 */
interface PieceWindow {
  hue: [number, number]
  satMin: number
  valMin: number
  /** Faixas de matiz adicionais (realces/quase-brancos na família da peça). */
  extraHues: Array<[number, number]>
}
const PURPLE_WINDOW: PieceWindow = {
  hue: [200, 340],
  satMin: 0.1,
  valMin: 0.04,
  extraHues: [
    [340, 360],
    [0, 12],
  ],
}
const GOLD_WINDOW: PieceWindow = {
  hue: [20, 85],
  // HOTFIX meiões: piso elevado de 0.42 para 0.50 — pele medida deste
  // personagem chega a S≈0.42 em realce; com piso 0.42 os realces do joelho/
  // canela entravam como semente. O meião (tecido dourado saturado) fica
  // muito acima desse piso; a costura meião↔pele fica fora dos dois lados.
  // A chuteira dourada TAMBÉM passa nesta janela (mesma família de cor) —
  // a separação meião↔chuteira é POSICIONAL (Y-range + limite de linhas),
  // nunca por cor: ver PIECE_Y_RANGE.socks e SOCKS_TUBE_MAX_FRACTION.
  satMin: 0.5,
  // HOTFIX meiões: valMin 0.12 → 0.2 — sombra profunda do joelho em V<0.2
  // podia passar na janela dourada (sombra de pele satura); o meião nunca
  // tem tecido reconhecível tão escuro a ponto de a perda ser visível
  // (a recoloração preserva V — o que fica é sombra de qualquer forma).
  valMin: 0.2,
  extraHues: [
    [0, 20],
    [85, 100],
  ],
}
const PIECE_WINDOW: Record<UniformPieceKey, PieceWindow> = {
  shirt: PURPLE_WINDOW,
  shorts: PURPLE_WINDOW,
  socks: GOLD_WINDOW,
}

/**
 * Faixas Y (fração da célula) que cada peça pode ocupar — folgadas o
 * suficiente para as poses das 16 frames, ainda bloqueando pele fora do
 * uniforme e a região das chuteiras.
 */
const PIECE_Y_RANGE: Record<UniformPieceKey, [number, number]> = {
  shirt: [0.1, 0.52],
  shorts: [0.42, 0.66],
  // HOTFIX meiões (0.0.1347 — "a cor do meião vai para a chuteira"): banda
  // restrita ao TECIDO do meião. NÚMEROS DE CALIBRAÇÃO — HIPÓTESE, não
  // medida: o script scripts/audit-socks-mask.mjs nunca rodou neste ambiente
  // (sem shell); a auditoria REAL (bounding boxes normalizados por frame e
  // por perna) fica na rota /debug/avatar-mask (uniform-socks-audit.ts).
  // Hipótese: tecido do meião termina em y≈0.825, chuteira começa em
  // y≈0.835. O topo 0.70 mantém o joelho FORA da região candidata; o piso
  // 0.83 (antes 0.87) põe a chuteira fora da banda ANTES de qualquer
  // reconhecimento de cor — a separação meião↔chuteira é posicional, nunca
  // por cor (mesma família dourada). Se a prova visual mostrar recorte
  // curto do meião ou invasão da chuteira, AJUSTAR ESTES NÚMEROS.
  socks: [0.7, 0.83],
}

/**
 * Exclusão dura REDUZIDA: apenas o piso (chuteiras/sombra de contato). A
 * bola é um blob isolado que o flood fill ancorado no tronco não alcança —
 * a faixa alta direita da camisa não é mais roubada por exclusão posicional.
 */
const HARD_EXCLUSIONS = [{ x: [0, 1] as const, y: [0.83, 1] as const }]

function inRange(v: number, [a, b]: readonly [number, number]) {
  return v >= a && v <= b
}

/**
 * HOTFIX meiões — classificador de PELE (usado SÓ na máscara de meiões):
 * pele tem matiz quente estreito e saturação abaixo do tecido dourado do
 * meião. Qualquer pixel com esse perfil NUNCA vira semente — joelho e
 * canela ficam rigidamente fora da máscara mesmo com iluminação quente.
 * A sombra muito escura (V<0.2) não é pele reconhecível e segue para a
 * janela normal (o meião em sombra tem S alta e não é confundido).
 */
function isSkinLike(hue: number, sat: number, val: number): boolean {
  if (val < 0.2) return false
  return hue >= 5 && hue <= 55 && sat < 0.55
}

function inAnyHardExclusion(xf: number, yf: number): boolean {
  for (const e of HARD_EXCLUSIONS) {
    if (inRange(xf, e.x) && inRange(yf, e.y)) return true
  }
  return false
}

/* ------------------------------------------------------------------ */
/* Conversões de cor                                                   */
/* ------------------------------------------------------------------ */

export function rgbToHsv(
  r: number,
  g: number,
  b: number,
): [number, number, number] {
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

/* ------------------------------------------------------------------ */
/* Máscara por peça — 3ª geração                                       */
/* ------------------------------------------------------------------ */

export interface PieceMask {
  mask: Uint8Array
  w: number
  h: number
}

interface PieceMaskSeed {
  mask: Uint8Array
  seed: Uint8Array
}

/** Passa o teste de cor da peça (janela relaxada, multi-classe). */
function passesColorTest(
  hue: number,
  sat: number,
  val: number,
  win: PieceWindow,
): boolean {
  if (val < win.valMin) return false
  if (sat < win.satMin) return false
  if (inRange(hue, win.hue)) return true
  for (const [a, b] of win.extraHues) {
    // Faixa circular: [340,360] e [0,12] cobrem o vermelho-arroxeado.
    if (a <= b ? hue >= a && hue <= b : hue >= a || hue <= b) return true
  }
  return false
}

/**
 * Limite MORFOLÓGICO da máscara de meiões (HOTFIX 0.0.1347): a máscara de
 * meiões por perna não pode descer mais que a fração SOCKS_TUBE_MAX_FRACTION
 * da ALTURA DA CÉLULA a partir da PRIMEIRA linha de máscara daquela perna
 * (metade esquerda ou direita da célula). O meião é um tubo curto; a
 * chuteira está abaixo dele e a janela de cor NÃO distingue os dois (mesma
 * família dourada) — se o fill descer além do tubo (raro, só com ponte
 * longa), o limite de linhas corta na transição tecido→chuteira.
 *
 * BUG CORRIGIDO aqui (run 0.0.1347 parcial): a constante antiga
 * `SOCKS_MAX_ROWS_PER_LEG = Math.ceil(0.09 * 100) = 9` estava em LINHAS
 * ABSOLUTAS de pixel — com célula de centenas de px, cortaria a máscara do
 * meião a ~9 linhas e o meião quase não recoloriria. Agora a conversão
 * fração→linhas acontece dentro de applySocksLegRowLimit, com `h` conhecido:
 * `Math.ceil(SOCKS_TUBE_MAX_FRACTION * h)`.
 *
 * Valor: ≈9% da altura da célula (hipótese de calibração — o tubo do meião
 * de 0.74 a ≈0.825; a auditoria REAL fica na rota /debug/avatar-mask, ver o
 * cabeçalho deste arquivo).
 */
const SOCKS_TUBE_MAX_FRACTION = 0.09

/**
 * Calcula a máscara da peça em UM frame (3ª geração):
 * 1. sementes = pixels que passam na janela de cor relaxada + Y-range +
 *    não-exclusão dura + alfa (o que recusa pele/fundo/sombras);
 * 2. flood fill 4-conectado a partir de TODAS as âncoras que acharem semente
 *    (raio de busca 12 px), com MODO PONTE: um pixel fora do critério pode
 *    ser atravessado se houver pixel válido a ≤3 px além dele;
 * 3. REABSORÇÃO: seeds desconectados com ≥2 máscaras num raio de 2 px entram
 *    na máscara (itera até estabilizar — reflexos isolados do tecido);
 * 4. PREENCHIMENTO DE BOLSÕES: buracos fechados dentro do blob (número,
 *    sombra da gola) viram máscara.
 * 5. SÓ MEIÕES: limite morfológico por perna (SOCKS_TUBE_MAX_FRACTION) —
 *    corta a máscara na transição tecido→chuteira.
 *
 * Retorna também a imagem de sementes (pixels que passaram no critério de
 * cor) para a prova visual mostrar o que o flood fill excluiu.
 */
export function computePieceMask(
  frame: ImageData,
  w: number,
  h: number,
  piece: UniformPieceKey,
): PieceMaskSeed {
  const mask = new Uint8Array(w * h)
  const seed = new Uint8Array(w * h)
  const win = PIECE_WINDOW[piece]
  const [yMin, yMax] = PIECE_Y_RANGE[piece]
  const data = frame.data

  // Passo 1: sementes (critério de cor relaxado + posição).
  for (let y = 0; y < h; y++) {
    const yf = y / h
    if (yf < yMin || yf > yMax) continue
    for (let x = 0; x < w; x++) {
      const xf = x / w
      if (inAnyHardExclusion(xf, yf)) continue
      const p = (y * w + x) * 4
      const a = data[p + 3]
      if (a <= 24) continue // fundo / sombra com alfa baixo
      const [hue, sat, val] = rgbToHsv(data[p], data[p + 1], data[p + 2])
      if (piece === "socks" && isSkinLike(hue, sat, val)) continue
      if (passesColorTest(hue, sat, val, win)) seed[y * w + x] = 1
    }
  }

  // Passo 2: flood fill multi-âncora com modo ponte.
  const anchors = PIECE_ANCHORS[piece]
  for (const anchor of anchors) {
    const ax = Math.min(w - 1, Math.max(0, Math.round(anchor.x * w)))
    const ay = Math.min(h - 1, Math.max(0, Math.round(anchor.y * h)))
    // A âncora exata pode cair em costura/dobra: semente válida mais próxima
    // dentro de um raio de 12 px.
    const R = 12
    let startIdx = -1
    outer: for (let r = 0; r <= R; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue
          const nx = ax + dx
          const ny = ay + dy
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          if (seed[ny * w + nx]) {
            startIdx = ny * w + nx
            break outer
          }
        }
      }
    }
    if (startIdx < 0) continue
    // HOTFIX meiões: ponte reduzida para 1 px — o meião é tecido sólido; uma
    // ponte longa poderia saltar a costura meião↔pele e alcançar a canela.
    floodFillWithBridge(
      seed,
      mask,
      startIdx,
      w,
      h,
      piece === "socks" ? 1 : BRIDGE_STEPS,
    )
  }

  // Passo 3: reabsorção de seeds desconectados vizinhos do blob.
  absorbNearbySeeds(seed, mask, w, h)

  // Passo 4: preenchimento de bolsões fechados dentro do blob.
  fillEnclosedHoles(mask, w, h)

  // Passo 5 (SÓ meiões): limite morfológico por perna — corta a máscara na
  // transição tecido→chuteira (a janela de cor não separa as duas peças).
  if (piece === "socks") applySocksLegRowLimit(mask, w, h)

  return { mask, seed }
}

/**
 * HOTFIX 0.0.1347/1348 (meião→chuteira): limite de DESCIDA por perna. Para
 * cada metade da célula (perna esquerda | perna direita), acha a PRIMEIRA
 * linha com máscara e apaga toda máscara abaixo de SOCKS_TUBE_MAX_FRACTION ×
 * h linhas a partir dela — fração da ALTURA DA CÉLULA (h), nunca linhas
 * absolutas. O tubo do meião tem ≈9% da altura da célula; a chuteira está
 * abaixo. Cada perna é processada de forma independente (as poses alternam
 * pernas entre frames). A parte de CIMA do tubo nunca é cortada (o tecido
 * sobe até o joelho, e o topo 0.70 do Y-range já impede invasão de pele).
 */
function applySocksLegRowLimit(mask: Uint8Array, w: number, h: number): void {
  // O personagem ocupa o centro da célula; as pernas vivem ~x 0.25–0.75.
  // Cada metade (esquerda/direita) é uma "perna" candidata.
  const halves: Array<[number, number]> = [
    [Math.floor(0.2 * w), Math.floor(0.5 * w)],
    [Math.floor(0.5 * w), Math.ceil(0.8 * w)],
  ]
  // Fração → linhas REAIS da célula (o bug da 0.0.1347 era usar 9 linhas
  // absolutas de referência, que cortava o meião em células grandes).
  const maxRows = Math.ceil(SOCKS_TUBE_MAX_FRACTION * h)
  for (const [x0, x1] of halves) {
    let firstMaskedRow = -1
    for (let y = 0; y < h; y++) {
      let found = false
      for (let x = x0; x < x1; x++) {
        if (mask[y * w + x]) {
          found = true
          break
        }
      }
      if (found) {
        firstMaskedRow = y
        break
      }
    }
    if (firstMaskedRow < 0) continue
    const lastAllowed = firstMaskedRow + maxRows
    for (let y = lastAllowed + 1; y < h; y++) {
      for (let x = x0; x < x1; x++) mask[y * w + x] = 0
    }
  }
}

/** Ponte máxima: costura/vinco de contraste alto entre dois trechos de tecido. */
const BRIDGE_STEPS = 3

/**
 * Flood fill 4-conectado com modo ponte: ao bater num pixel fora do critério,
 * segue na MESMA direção até `bridge` passos procurando um pixel VÁLIDO além
 * dele (costura, vinco, reflexo). Pixels-ponte NÃO entram na máscara — só
 * permitem que o fill continue além deles.
 */
function floodFillWithBridge(
  seed: Uint8Array,
  mask: Uint8Array,
  startIdx: number,
  w: number,
  h: number,
  bridge: number,
): void {
  const stack: number[] = [startIdx]
  mask[startIdx] = 1
  while (stack.length > 0) {
    const idx = stack.pop()!
    const ix = idx % w
    const iy = (idx - ix) / w
    for (let d = 0; d < 4; d++) {
      let nx = ix
      let ny = iy
      for (let step = 1; step <= bridge + 1; step++) {
        if (d === 0) nx = ix + step
        else if (d === 1) nx = ix - step
        else if (d === 2) ny = iy + step
        else ny = iy - step
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) break
        const nIdx = ny * w + nx
        if (mask[nIdx]) continue
        if (seed[nIdx]) {
          mask[nIdx] = 1
          stack.push(nIdx)
          break
        }
        // pixel inválido: atravessado (ponte) — segue na mesma direção.
      }
    }
  }
}

/**
 * Reabsorção pós-fill: um seed válido FORA da máscara que tenha ≥2 pixels de
 * máscara num raio de 2 px entra na máscara (reflexo isolado do tecido que a
 * ponte não alcançou). Itera até estabilizar.
 */
function absorbNearbySeeds(
  seed: Uint8Array,
  mask: Uint8Array,
  w: number,
  h: number,
): void {
  let changed = true
  while (changed) {
    changed = false
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x
        if (!seed[idx] || mask[idx]) continue
        let neighbors = 0
        for (let dy = -2; dy <= 2 && neighbors < 2; dy++) {
          const ny = y + dy
          if (ny < 0 || ny >= h) continue
          for (let dx = -2; dx <= 2; dx++) {
            if (dx === 0 && dy === 0) continue
            const nx = x + dx
            if (nx < 0 || nx >= w) continue
            if (mask[ny * w + nx]) {
              neighbors++
              if (neighbors >= 2) break
            }
          }
        }
        if (neighbors >= 2) {
          mask[idx] = 1
          changed = true
        }
      }
    }
  }
}

/**
 * Preenche BOLSÕES fechados dentro do blob da peça: qualquer pixel não-máscara
 * que NÃO consiga alcançar a borda do frame passando só por pixels não-máscara
 * é um buraco interno (contorno do número, sombra da gola) → vira máscara.
 */
function fillEnclosedHoles(mask: Uint8Array, w: number, h: number): void {
  const outside = new Uint8Array(w * h)
  const stack: number[] = []
  for (let x = 0; x < w; x++) {
    for (const y of [0, h - 1]) {
      const idx = y * w + x
      if (!mask[idx] && !outside[idx]) {
        outside[idx] = 1
        stack.push(idx)
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, w - 1]) {
      const idx = y * w + x
      if (!mask[idx] && !outside[idx]) {
        outside[idx] = 1
        stack.push(idx)
      }
    }
  }
  while (stack.length > 0) {
    const idx = stack.pop()!
    const ix = idx % w
    const iy = (idx - ix) / w
    if (ix > 0 && !mask[idx - 1] && !outside[idx - 1]) {
      outside[idx - 1] = 1
      stack.push(idx - 1)
    }
    if (ix < w - 1 && !mask[idx + 1] && !outside[idx + 1]) {
      outside[idx + 1] = 1
      stack.push(idx + 1)
    }
    if (iy > 0 && !mask[idx - w] && !outside[idx - w]) {
      outside[idx - w] = 1
      stack.push(idx - w)
    }
    if (iy < h - 1 && !mask[idx + w] && !outside[idx + w]) {
      outside[idx + w] = 1
      stack.push(idx + w)
    }
  }
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] && !outside[i]) mask[i] = 1
  }
}
