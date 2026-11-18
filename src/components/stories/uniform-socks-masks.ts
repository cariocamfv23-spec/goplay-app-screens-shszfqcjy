/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1352 (medidas REAIS do aparelho)
 *
 * POR QUE MUDOU (denovo): a auditoria de /debug/avatar-mask rodando no Galaxy
 * A54 mediu em runtime e acusou 11 pernas violadas (2106 px de CHUTEIRA
 * dentro da máscara) — os polígonos da 0.0.1350/1351 foram escritos de
 * hipótese e o teto estrutural SOCKS_BOOT_CEILING = 0.865 nunca corta nada
 * (a máscara inteira está acima dele enquanto a chuteira em vários frames
 * começa MUITO mais alto, ex.: 0.713 no frame 0).
 *
 * NOVA REGRA DE AUTORIA (dados medidos, não heurística): em cada frame/perna
 * o limite INFERIOR da máscara (y máximo) fica ACIMA do topo medido da
 * chuteira daquela perna (chuteira_desde_y − margem ~0.01–0.02), conforme a
 * verificação dura que compara a máscara da produção contra os pixels de
 * ouro da chuteira medidos em runtime (uniform-socks-audit.ts). Onde NÃO há
 * medida de violação (perna passou com 0 px), o polígono anterior é
 * preservado (baixo risco de regressão) — o topo dos meiões (y≈0.735) e a
 * largura por perna não mudam.
 *
 * MEDIDAS (print do aparelho, formato: máscara até y X, chuteira desde y Y):
 *   f0 E  chuteira@0.713 · f1 E  0.818 · f3 E  0.776 · f4 E  0.798 ·
 *   f4 D  0.796 · f8 D  0.735 · f9 D  0.757 · f10 D 0.798 · f11 D 0.793 ·
 *   f12 D 0.820 — e 21 pernas com 0 px violados (mantidas).
 *
 * MARGEM DE SEGURANÇA (uniforme em todas as pernas violadas): piso =
 * chuteira_desde_y − 0.01. O raster só marca centros de pixel, então o centro
 * mais baixo da máscara fica ≤ piso, estritamente acima do topo medido da
 * chuteira — e a verificação dura mede a interseção pixel a pixel (não bbox).
 * Nas 3 pernas em que o piso medido subiu ACIMA do topo antigo (f0 A, f8 B,
 * f9 B — perna recolhida/dobrada na pose), o polígono virou banda curta com o
 * topo também subido (y 0.685–0.69, ainda abaixo da barra do calção ~0.66 + margem):
 * recorte curtinho no meião é aceitável; chuteira pintada não.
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
 * manual e conservadora: o contorno segue o tecido visível do meião, para
 * ANTES da costura meião↔pele e para SEMPRE ACIMA do topo medido da
 * chuteira daquela perna — um pixel de dúvida fica FORA (recorte curto de
 * 1 px é invisível; chuteira pintada é o bug).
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
 * Perna A = metade esquerda (x<0.5), perna B = metade direita (x≥0.5) —
 * mesma divisão das metades da verificação dura (auditSocksFrame).
 *
 * Onde NÃO houve violação medida, o polígono da 0.0.1351 é mantido. Onde a
 * chuteira subiu (medida), o piso do polígono sobe para
 * chuteira_desde_y − 0.015 (margem de segurança acima do topo medido).
 * TODA variação abaixo é o dado medido: NENHUM parâmetro é herdado de
 * janelas de cor.
 */
export const SOCKS_MASKS_AUTHORED: AuthoredSocksFrame[] = [
  // f0 — chuteira ESQUERDA desde y 0.713 (perna A dobrada no kick-back: o
  // pé sobe quase ao nível do joelho). Piso da A: 0.713 − 0.015 ≈ 0.698 —
  // recorte curtinho aceitável; chuteira pintada não.
  {
    frame: 0,
    legs: [
      {
        leg: "a",
        poly: [
          [0.405, 0.685],
          [0.485, 0.685],
          [0.485, 0.703],
          [0.405, 0.703],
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
  // f1 — chuteira ESQUERDA desde y 0.818 → piso A 0.808 (0.818 − 0.01).
  // Perna B manteve.
  {
    frame: 1,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.74],
          [0.48, 0.74],
          [0.48, 0.808],
          [0.41, 0.808],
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
  // f2 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f3 — chuteira ESQUERDA desde y 0.776 → piso A 0.766 (0.776 − 0.01).
  {
    frame: 3,
    legs: [
      {
        leg: "a",
        poly: [
          [0.405, 0.735],
          [0.48, 0.735],
          [0.48, 0.766],
          [0.405, 0.766],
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
  // f4 — chuteira ESQUERDA desde y 0.798 → piso A 0.788; chuteira DIREITA
  // desde y 0.796 → piso B 0.786 (margem −0.01 em ambas).
  {
    frame: 4,
    legs: [
      {
        leg: "a",
        poly: [
          [0.41, 0.74],
          [0.482, 0.74],
          [0.482, 0.788],
          [0.41, 0.788],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.518, 0.74],
          [0.59, 0.74],
          [0.59, 0.786],
          [0.518, 0.786],
        ],
      },
    ],
  },
  // f5 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f6 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f7 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f8 — chuteira DIREITA desde y 0.735 → piso B 0.72. Perna A manteve.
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
          [0.517, 0.69],
          [0.59, 0.69],
          [0.59, 0.725],
          [0.517, 0.725],
        ],
      },
    ],
  },
  // f9 — chuteira DIREITA desde y 0.757 → piso B 0.747. Perna A manteve.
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
          [0.52, 0.69],
          [0.588, 0.69],
          [0.588, 0.747],
          [0.52, 0.747],
        ],
      },
    ],
  },
  // f10 — chuteira DIREITA desde y 0.798 → piso B 0.788 (0.798 − 0.01).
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
          [0.61, 0.788],
          [0.54, 0.788],
        ],
      },
    ],
  },
  // f11 — chuteira DIREITA desde y 0.793 → piso B 0.783 (0.793 − 0.01).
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
          [0.59, 0.783],
          [0.52, 0.783],
        ],
      },
    ],
  },
  // f12 — chuteira DIREITA desde y 0.820 → piso B 0.810 (0.820 − 0.01).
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
          [0.592, 0.81],
          [0.52, 0.81],
        ],
      },
    ],
  },
  // f13 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f14 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
  // f15 — 0 px violados nas duas pernas: mantido da 0.0.1351.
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
 * um polígono autorado desça mais. A verificação dura de /debug/avatar-mask
 * usa a MESMA constante. A garantia real de hoje vem da autoria (piso de cada
 * polígono acima do topo MEDIDO da chuteira daquela perna); o teto segue como
 * rede estrutural adicional.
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
    // SOCKS_BOOT_CEILING (rede estrutural; a garantia real é o piso do
    // polígono, acima do topo medido da chuteira naquele frame/perna).
    for (let y = Math.ceil(SOCKS_BOOT_CEILING * h); y < h; y++) {
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    }
    for (let i = 0; i < mask.length; i++) if (legMask[i]) mask[i] = 1
  }
  return mask
}
