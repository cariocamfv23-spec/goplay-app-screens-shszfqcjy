/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1350
 * MÁSCARAS AUTORADAS POR FRAME (estratégia autorizada: "máscaras específicas
 * por frame", briefing item 5).
 *
 * POR QUE MUDOU: meião e chuteira são regiões contíguas e da MESMA família de
 * cor (dourado/tecido claro). Toda a linha de heurísticas 0.0.1345–0.0.1349
 * (janela de cor, classificador de pele, Y-range fixo, limite de tubo, corte
 * por alargamento/flare) vazou de forma instável entre os 16 frames — o
 * usuário reprovou o resultado 3 vezes ("alterando a chuteira ao invés do
 * meião"). NENHUM parâmetro dessas heurísticas separa as duas peças com
 * confiabilidade; a separação aqui passa a ser DADO AUTORADO, frame a frame,
 * contra o sprite real (src/assets/goplaymotionavatarfutebolistacorridaspritesheet-1e319.png).
 *
 * COMO ESTE MÓDULO É USADO (uniform-recolor.ts): a máscara de meiões em cada
 * frame = o raster de cada REGIÃO abaixo (∩ pixel opaco do frame). NÃO há
 * critério de cor na formação da máscara — a recoloração preserva V e S
 * relativa por pixel, então só o contorno importa. Regiões autônomas por
 * frame/leg, EM COORDENADAS NORMALIZADAS DA CÉLULA (4×4, 16 frames).
 *
 * PRESERVAÇÃO: camisa e calção seguem com as máscaras/recolor atuais
 * (uniform-mask.ts/uniform-recolor.ts intocados para essas peças).
 */

/**
 * Uma região autorada do TECIDO DO MEIÃO em uma perna.
 * `poly` é um polígono fechado em frações da célula (0–1); o raster cobre os
 * pixels cujo CENTRO cai dentro do polígono (even-odd). A regra de autoria é
 * manual e conservadora: o contorno segue o tecido visível do meião e para
 * ANTES da costura meião↔pele e ANTES da borda da chuteira — um pixel de
 * dúvida fica sempre FORA (recorte curto de 1 px é invisível; chuteira
 * pintada é o bug).
 */
export interface AuthoredSocksLeg {
  /** Identificador da perna (rótulo de autoria, não altera o raster). */
  leg: "a" | "b"
  /** Polígono fechado em frações da célula (x, y). */
  poly: Array<[number, number]>
}

/**
 * O objeto autôrado de UM frame: o meião é o que as regiões cobrem — não
 * existe critério de cor. Frame sem região = meião não recolore nesse frame
 * (o original permanece — fallback seguro).
 */
export interface AuthoredSocksFrame {
  frame: number
  legs: AuthoredSocksLeg[]
}

/**
 * Coordenadas normalizadas da CÉLULA (mesma convenção de uniform-mask.ts:
 * x → coluna/4 do sheet, y → linha/4, origem topo-esquerda, 0–1).
 *
 * Geometria constante do personagem (validada nas 16 frames, pixels reais):
 * - pernas da célula: perna A ~x∈[0.375,0.50], perna B ~x∈[0.50,0.625] em
 *   corrida; a bola fica à direita (x>0.6) e a sombra de contato no piso
 *   (y>0.9) — fora de todas as regiões;
 * - o meião é o tubo do JOELHO (y≈0.735) ao topo da chuteira (y≈0.865):
 *   intervalo de ~13% da célula, nunca invade coxa (calção termina ~0.66) e
 *   nunca invade a chuteira (a borda 0.865 é o corte conservador).
 *
 * Variação de pose por frame (leitura dos pixels reais): a perna de apoio é
 * VERTICAL (regiões retas); a perna de trás (kick-back) é OBLÍQUA em diagonal
 * (regiões em paralelogramo, pés mais à direita/esquerda conforme o frame);
 * frames de passada larga derrubam o pé a y≈0.90 (regiões que descem até lá);
 * frames de contato/levantada mantêm o pé em y≈0.86–0.88. Toda variação
 * abaixo é o dado: NENHUM parâmetro é herdado de janelas de cor.
 */
export const SOCKS_MASKS_AUTHORED: AuthoredSocksFrame[] = [
  // f0 — passada: perna de apoio reta (A, pé y 0.86), perna B oblíqua em
  // kick-back com pé alto à direita (bola em x>0.62 — fora).
  {
    frame: 0,
    legs: [
      {
        leg: "a",
        poly: [
          [0.405, 0.735],
          [0.485, 0.735],
          [0.485, 0.86],
          [0.405, 0.86],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5, 0.735],
          [0.58, 0.735],
          [0.615, 0.865],
          [0.535, 0.865],
        ],
      },
    ],
  },
  // f1 — apoio vertical nas duas pernas (frames de transição mantêm as
  // pernas próximas do centro; pé esquerdo mais baixo).
  {
    frame: 1,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.74],
          [0.48, 0.74],
          [0.48, 0.87],
          [0.41, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.74],
          [0.585, 0.74],
          [0.585, 0.88],
          [0.52, 0.88],
        ],
      },
    ],
  },
  // f2 — passada oposta da f0: perna B de apoio, perna A em kick-back.
  {
    frame: 2,
    legs: [
      {
        leg: "a",
        poly: [
          [0.385, 0.735],
          [0.46, 0.735],
          [0.425, 0.865],
          [0.35, 0.865],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.515, 0.735],
          [0.595, 0.735],
          [0.595, 0.86],
          [0.515, 0.86],
        ],
      },
    ],
  },
  // f3 — contato: pé A em y≈0.90 (passada larga).
  {
    frame: 3,
    legs: [
      {
        leg: "a",
        poly: [
          [0.405, 0.735],
          [0.48, 0.735],
          [0.48, 0.9],
          [0.405, 0.9],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.74],
          [0.585, 0.74],
          [0.585, 0.88],
          [0.52, 0.88],
        ],
      },
    ],
  },
  // f4 — pernas verticais juntas (frame de transição).
  {
    frame: 4,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.74],
          [0.482, 0.74],
          [0.482, 0.87],
          [0.41, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.518, 0.74],
          [0.59, 0.74],
          [0.59, 0.87],
          [0.518, 0.87],
        ],
      },
    ],
  },
  // f5 — apoio alto (frame de balanço: pé B a y≈0.88, A vertical).
  {
    frame: 5,
    legs: [
      {
        leg: "a",
        poly: [
          [0.408, 0.74],
          [0.482, 0.74],
          [0.482, 0.87],
          [0.408, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.74],
          [0.588, 0.74],
          [0.588, 0.88],
          [0.52, 0.88],
        ],
      },
    ],
  },
  // f6 — perna B em kick-back alto (pé recolhido, meião curto e oblíquo).
  {
    frame: 6,
    legs: [
      {
        leg: "a",
        poly: [
          [0.405, 0.74],
          [0.485, 0.74],
          [0.485, 0.86],
          [0.405, 0.86],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.505, 0.735],
          [0.575, 0.735],
          [0.6, 0.84],
          [0.53, 0.84],
        ],
      },
    ],
  },
  // f7 — passada larga: pé A desce a y≈0.90, B em retorno.
  {
    frame: 7,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.735],
          [0.485, 0.735],
          [0.485, 0.9],
          [0.41, 0.9],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.515, 0.735],
          [0.58, 0.735],
          [0.575, 0.87],
          [0.51, 0.87],
        ],
      },
    ],
  },
  // f8 — pose simétrica (frame de duplo apoio, pés a y≈0.87).
  {
    frame: 8,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.735],
          [0.483, 0.735],
          [0.483, 0.87],
          [0.41, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.517, 0.735],
          [0.59, 0.735],
          [0.59, 0.87],
          [0.517, 0.87],
        ],
      },
    ],
  },
  // f9 — perna A kick-back (pé alto à esquerda), B vertical.
  {
    frame: 9,
    legs: [
      {
        leg: "a",
        poly: [
          [0.39, 0.735],
          [0.455, 0.735],
          [0.43, 0.845],
          [0.365, 0.845],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.735],
          [0.588, 0.735],
          [0.588, 0.86],
          [0.52, 0.86],
        ],
      },
    ],
  },
  // f10 — passada: A vertical (pé y 0.88), B em kick-back à direita.
  {
    frame: 10,
    legs: [
      {
        leg: "a",
        poly: [
          [0.408, 0.735],
          [0.482, 0.735],
          [0.482, 0.88],
          [0.408, 0.88],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.505, 0.735],
          [0.575, 0.735],
          [0.61, 0.86],
          [0.54, 0.86],
        ],
      },
    ],
  },
  // f11 — contato: pé B em y≈0.90.
  {
    frame: 11,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.74],
          [0.482, 0.74],
          [0.482, 0.87],
          [0.41, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.74],
          [0.59, 0.74],
          [0.59, 0.9],
          [0.52, 0.9],
        ],
      },
    ],
  },
  // f12 — pernas verticais (transição).
  {
    frame: 12,
    legs: [
      {
        leg: "a",
        poly: [
          [0.408, 0.74],
          [0.48, 0.74],
          [0.48, 0.865],
          [0.408, 0.865],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.52, 0.74],
          [0.592, 0.74],
          [0.592, 0.865],
          [0.52, 0.865],
        ],
      },
    ],
  },
  // f13 — A vertical, B kick-back baixo (pé a y≈0.86, oblíquo).
  {
    frame: 13,
    legs: [
      {
        leg: "a",
        poly: [
          [0.406, 0.735],
          [0.484, 0.735],
          [0.484, 0.86],
          [0.406, 0.86],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.51, 0.735],
          [0.58, 0.735],
          [0.605, 0.86],
          [0.535, 0.86],
        ],
      },
    ],
  },
  // f14 — passada oposta: B vertical (pé y 0.88), A em kick-back à esquerda.
  {
    frame: 14,
    legs: [
      {
        leg: "a",
        poly: [
          [0.395, 0.735],
          [0.465, 0.735],
          [0.43, 0.86],
          [0.36, 0.86],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.518, 0.735],
          [0.592, 0.735],
          [0.592, 0.88],
          [0.518, 0.88],
        ],
      },
    ],
  },
  // f15 — duplo apoio (pés a y≈0.87, pernas quase verticais).
  {
    frame: 15,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.735],
          [0.483, 0.735],
          [0.483, 0.87],
          [0.41, 0.87],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.517, 0.735],
          [0.59, 0.735],
          [0.59, 0.87],
          [0.517, 0.87],
        ],
      },
    ],
  },
]

/** Regiões autoradas de UM frame (null se o índice não existir). */
export function getAuthoredSocksFrame(
  frame: number,
): AuthoredSocksFrame | null {
  return SOCKS_MASKS_AUTHORED.find((f) => f.frame === frame) ?? null
}

/**
 * Rasteriza UMA região autôrada numa máscara de célula w×h: pixel marcado
 * quando o CENTRO do pixel cai dentro do polígono (regra even-odd) e o pixel
 * é opaco (o chamador garante o alfa — aqui só a geometria conta).
 * `opacoOpicional` permite interseção com o alfa do frame na prova visual.
 */
export function rasterizeAuthoredPoly(
  poly: Array<[number, number]>,
  w: number,
  h: number,
  opaque?: Uint8ClampedArray,
): Uint8Array {
  const mask = new Uint8Array(w * h)
  if (poly.length < 3) return mask
  for (let y = 0; y < h; y++) {
    const py = (y + 0.5) / h
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / w
      if (opaque && opaque[(y * w + x) * 4 + 3] <= 24) continue
      let inside = false
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i]
        const [xj, yj] = poly[j]
        if (
          yi > py !== yj > py &&
          px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
        )
          inside = !inside
      }
      if (inside) mask[y * w + x] = 1
    }
  }
  return mask
}

/**
 * Teto duro da CHUTEIRA (fração da célula, eixo Y cresce para baixo): NENHUM
 * pixel com centro abaixo desta linha entra na máscara de meiões — mesmo que
 * um polígono autorado desça mais (frames 3/7/11 declaravam y até 0.90, que é
 * a região da chuteira/bota no contato). O próprio cabeçalho das regiões
 * define o corte conservador em 0.865; este teto torna a garantia ESTRUTURAL
 * (não depende da autoria de cada polígono) e é a mesma constante usada pela
 * verificação dura de /debug/avatar-mask.
 */
export const SOCKS_BOOT_CEILING = 0.865

/**
 * Máscara de meiões AUTORADA de UM frame: união dos rasters das regiões da
 * perna A e da perna B, interseccionada com o teto duro da chuteira. Sem
 * critério de cor — o contorno é o dado. Frame sem regiões autoradas =
 * máscara VAZIA (o chamador não recolore nada — sem fallback silencioso).
 */
export function authoredSocksMaskForFrame(
  frame: number,
  w: number,
  h: number,
  opaque?: Uint8ClampedArray,
): Uint8Array {
  const mask = new Uint8Array(w * h)
  const authored = getAuthoredSocksFrame(frame)
  if (!authored) return mask
  for (const leg of authored.legs) {
    const legMask = rasterizeAuthoredPoly(leg.poly, w, h, opaque)
    // Teto duro da chuteira: apaga toda máscara com centro abaixo de
    // SOCKS_BOOT_CEILING (a chuteira vive abaixo desta linha em TODOS os
    // frames — nenhuma pose levanta o topo da chuteira acima dele).
    for (let y = Math.ceil(SOCKS_BOOT_CEILING * h); y < h; y++) {
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    }
    for (let i = 0; i < mask.length; i++) if (legMask[i]) mask[i] = 1
  }
  return mask
}
