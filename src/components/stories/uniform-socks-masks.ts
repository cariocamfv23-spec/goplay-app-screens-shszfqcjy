/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1364 (TECIDO INTEGRAL, dado medido
 * em runtime no A54)
 *
 * EVIDÊNCIA MEDIDA EM RUNTIME (prints do /debug/avatar-mask 0.0.1363):
 *   - cobertura do tecido: frame 1 cobre 5 de 311 px, frame 2 cobre 45 de 324
 *     px, frame 4 esquerda 0 de 145 px — os polígonos da 0.0.1360 tinham TOPO
 *     em ~0.735–0.741 e ficavam ABAIXO/DESLOCADOS do tecido real;
 *   - o tecido real do meião começa em y≈0.680 em TODOS os frames (fração da
 *     CÉLULA).
 *
 * NOVA REGRA DE AUTORIA (0.0.1364):
 * 1. TOPO: todo polígono começa em y=0.680 (topo medido do tecido) — a banda
 *    vertical autorada passa a conter o tecido INTEGRAL.
 * 2. LARGURA: segue a convenção das pernas x∈[0.36,0.62] (frames de perna
 *    estendida) / x∈[0.50,0.59] nos 2 frames de perna recolhida (f0A, f8B),
 *    mesma geometria da 0.0.1360.
 * 3. PISO: os pisos medidos por frame/perna da 0.0.1360 são MANTIDOS (1 centro
 *    de pixel acima do topo MEDIDO da chuteira: f1E 0.817 · f3E 0.775 ·
 *    f4D 0.795; demais = flare − 0.0052). Em dúvida de 1 pixel na fronteira
 *    com a chuteira, o pixel fica FORA.
 *
 * COMO ESTE MÓDULO É USADO (uniform-socks-produce.ts, construção única): a
 * máscara de meiões em cada frame = união de (polígono ∩ alfa ∩ TECIDO MEDIDO
 * linha a linha), blindada pelo topo medido da chuteira e pelo teto duro
 * (SOCKS_BOOT_CEILING). O polígono delimita a BANDA VERTICAL — o teto em
 * 0.680 é o que faz a máscara cobrir o tecido INTEIRO. Frame sem região
 * autorada = máscara VAZIA (não recolore — regra mantida, sem fallback
 * silencioso).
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
 * Polígonos de 6 pontos acinturados com TOPO FIXO no topo MEDIDO do tecido
 * (y=0.680, todos os frames) e piso 1 centro de pixel acima do topo da
 * chuteira da perna. TODA variação abaixo do topo é o dado medido: NENHUM
 * parâmetro é herdado de janelas de cor.
 */
export const SOCKS_MASKS_AUTHORED: AuthoredSocksFrame[] = [
  // f0 — A recolhida no kick-back (tecido CURTO; piso 0.7102 acima do flare
  // 0.7155). B: piso 0.8627 (flare 0.8680).
  {
    frame: 0,
    legs: [
      {
        leg: "a",
        poly: [
          [0.408, 0.68],
          [0.476, 0.68],
          [0.476, 0.6935],
          [0.46, 0.7072],
          [0.424, 0.7072],
          [0.408, 0.6935],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5075, 0.68],
          [0.5745, 0.68],
          [0.5905, 0.8134],
          [0.5905, 0.8627],
          [0.5315, 0.8627],
          [0.5115, 0.8134],
        ],
      },
    ],
  },
  // f1 — E: piso 0.817 (chuteira 0.818). D: piso 0.8746 (flare 0.8798).
  {
    frame: 1,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4115, 0.68],
          [0.4745, 0.68],
          [0.4825, 0.7896],
          [0.4825, 0.817],
          [0.4135, 0.817],
          [0.4035, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.68],
          [0.5795, 0.68],
          [0.5905, 0.8077],
          [0.5905, 0.8746],
          [0.5235, 0.8746],
          [0.5035, 0.8077],
        ],
      },
    ],
  },
  // f2 — E: piso 0.87 (flare 0.8752). D: piso 0.8569 (flare 0.8621).
  {
    frame: 2,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3955, 0.68],
          [0.4615, 0.68],
          [0.4685, 0.7963],
          [0.4625, 0.87],
          [0.3775, 0.87],
          [0.3725, 0.7963],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5195, 0.68],
          [0.5855, 0.68],
          [0.5925, 0.8049],
          [0.5885, 0.8569],
          [0.5205, 0.8569],
          [0.5125, 0.8049],
        ],
      },
    ],
  },
  // f3 — E: piso 0.775 (chuteira 0.776). D: piso 0.8714 (flare 0.8766).
  {
    frame: 3,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4075, 0.68],
          [0.4765, 0.68],
          [0.4795, 0.7553],
          [0.4735, 0.775],
          [0.4105, 0.775],
          [0.4045, 0.7553],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.68],
          [0.5795, 0.68],
          [0.5895, 0.8049],
          [0.5895, 0.8714],
          [0.5215, 0.8714],
          [0.5035, 0.8049],
        ],
      },
    ],
  },
  // f4 — E: piso 0.7968 (flare 0.8020). D: piso 0.795 (chuteira 0.796).
  {
    frame: 4,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4135, 0.68],
          [0.4765, 0.68],
          [0.4835, 0.7673],
          [0.4805, 0.7968],
          [0.4115, 0.7968],
          [0.4055, 0.7673],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5195, 0.68],
          [0.5855, 0.68],
          [0.5935, 0.7695],
          [0.5895, 0.795],
          [0.5175, 0.795],
          [0.5115, 0.7695],
        ],
      },
    ],
  },
  // f5 — E: piso 0.8662 (flare 0.8714). D: piso 0.8714 (flare 0.8766).
  {
    frame: 5,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.68],
          [0.4775, 0.68],
          [0.4855, 0.7948],
          [0.4815, 0.8662],
          [0.4045, 0.8662],
          [0.4005, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.68],
          [0.5795, 0.68],
          [0.5895, 0.8049],
          [0.5895, 0.8714],
          [0.5215, 0.8714],
          [0.5035, 0.8049],
        ],
      },
    ],
  },
  // f6 — E: piso 0.8591 (flare 0.8643). D: piso 0.8405 (flare 0.8457).
  {
    frame: 6,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4075, 0.68],
          [0.4765, 0.68],
          [0.4845, 0.7896],
          [0.4805, 0.8591],
          [0.4035, 0.8591],
          [0.3995, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5095, 0.68],
          [0.5745, 0.68],
          [0.5935, 0.7911],
          [0.5855, 0.8405],
          [0.5245, 0.8405],
          [0.5015, 0.7911],
        ],
      },
    ],
  },
  // f7 — E: piso 0.8924 (flare 0.8976). D: piso 0.8598 (flare 0.8650).
  {
    frame: 7,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.68],
          [0.4745, 0.68],
          [0.4835, 0.8049],
          [0.4765, 0.8924],
          [0.4075, 0.8924],
          [0.4005, 0.8049],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5125, 0.68],
          [0.5765, 0.68],
          [0.5855, 0.7963],
          [0.5785, 0.8598],
          [0.5095, 0.8598],
          [0.5015, 0.7963],
        ],
      },
    ],
  },
  // f8 — A: piso 0.8641 (flare 0.8693). B recolhida (tecido CURTO; piso
  // 0.7249 acima do flare 0.7301).
  {
    frame: 8,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4125, 0.68],
          [0.4795, 0.68],
          [0.4875, 0.7948],
          [0.4815, 0.8641],
          [0.4105, 0.8641],
          [0.4045, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5225, 0.68],
          [0.5865, 0.68],
          [0.5865, 0.7049],
          [0.5705, 0.7249],
          [0.5385, 0.7249],
          [0.5225, 0.7049],
        ],
      },
    ],
  },
  // f9 — E: piso 0.8383 (flare 0.8435). D recolhida (tecido CURTO; piso
  // 0.7441 acima do flare 0.7493).
  {
    frame: 9,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3935, 0.68],
          [0.4595, 0.68],
          [0.4655, 0.7823],
          [0.4495, 0.8383],
          [0.3675, 0.8383],
          [0.3595, 0.7823],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5205, 0.68],
          [0.5865, 0.68],
          [0.5885, 0.711],
          [0.5785, 0.7441],
          [0.5285, 0.7441],
          [0.5185, 0.711],
        ],
      },
    ],
  },
  // f10 — E: piso 0.8754 (flare 0.8806). D: piso 0.7931 (flare 0.7983).
  {
    frame: 10,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4095, 0.68],
          [0.4745, 0.68],
          [0.4835, 0.8027],
          [0.4785, 0.8754],
          [0.4075, 0.8754],
          [0.4005, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5075, 0.68],
          [0.5735, 0.68],
          [0.5935, 0.7673],
          [0.5855, 0.7931],
          [0.5195, 0.7931],
          [0.4995, 0.7673],
        ],
      },
    ],
  },
  // f11 — E: piso 0.8641 (flare 0.8693). D: piso 0.7894 (flare 0.7946).
  {
    frame: 11,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4105, 0.68],
          [0.4785, 0.68],
          [0.4875, 0.8027],
          [0.4825, 0.8641],
          [0.4115, 0.8641],
          [0.4035, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5155, 0.68],
          [0.5825, 0.68],
          [0.5925, 0.7658],
          [0.5865, 0.7894],
          [0.5135, 0.7894],
          [0.5055, 0.7658],
        ],
      },
    ],
  },
  // f12 — E: piso 0.8656 (flare 0.8708). D: piso 0.814 (flare 0.8192).
  {
    frame: 12,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4095, 0.68],
          [0.4745, 0.68],
          [0.4855, 0.8027],
          [0.4805, 0.8656],
          [0.4075, 0.8656],
          [0.3995, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5165, 0.68],
          [0.5825, 0.68],
          [0.5905, 0.7739],
          [0.5835, 0.814],
          [0.5145, 0.814],
          [0.5065, 0.7739],
        ],
      },
    ],
  },
  // f13 — E: piso 0.8591 (flare 0.8643). D: piso 0.8591 (flare 0.8643).
  {
    frame: 13,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.68],
          [0.4745, 0.68],
          [0.4845, 0.7948],
          [0.4785, 0.8591],
          [0.4045, 0.8591],
          [0.3985, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5125, 0.68],
          [0.5775, 0.68],
          [0.5885, 0.7963],
          [0.5825, 0.8591],
          [0.5125, 0.8591],
          [0.5015, 0.7963],
        ],
      },
    ],
  },
  // f14 — E: piso 0.8533 (flare 0.8585). D: piso 0.8746 (flare 0.8798).
  {
    frame: 14,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3965, 0.68],
          [0.4635, 0.68],
          [0.4685, 0.7896],
          [0.4585, 0.8533],
          [0.3735, 0.8533],
          [0.3675, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5185, 0.68],
          [0.5835, 0.68],
          [0.5925, 0.8049],
          [0.5895, 0.8746],
          [0.5175, 0.8746],
          [0.5095, 0.8049],
        ],
      },
    ],
  },
  // f15 — E: piso 0.8641 (flare 0.8693). D: piso 0.8627 (flare 0.8680).
  {
    frame: 15,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4105, 0.68],
          [0.4765, 0.68],
          [0.4855, 0.8027],
          [0.4805, 0.8641],
          [0.4095, 0.8641],
          [0.4015, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5165, 0.68],
          [0.5815, 0.68],
          [0.5915, 0.8027],
          [0.5865, 0.8627],
          [0.5155, 0.8627],
          [0.5075, 0.8027],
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
 * rede estrutural adicional — calibrado na 0.0.1354 para o pior caso MEDIDO
 * (pernas recolhidas, flare até 0.8976 no f7E).
 */
export const SOCKS_BOOT_CEILING = 0.9

/**
 * PISO por polígono (condição a, dados medidos em runtime no A54 na
 * 0.0.1357): o piso de cada polígono fica 1 centro de pixel ACIMA do topo
 * MEDIDO da chuteira daquela perna — f1E 0.817 (chuteira 0.818), f3E 0.775
 * (0.776), f4D 0.795 (0.796); os demais herdam os pisos já validados em 0 px
 * (0.0.1354). O piso vive SOMENTE na geometria do polígono: a verificação
 * dura de chuteira (uniform-socks-audit.ts) mede o raster do polígono, e a
 * máscara de PRODUÇÃO (uniform-socks-produce.ts) cobre o tecido MEDIDO — que
 * é roxo, jamais ouro — sem corte estrutural por metade.

 * REGISTRO DAS MEDIDAS: SOCKS_LEG_FLOOR foi REMOVIDO na 0.0.1360 (corte
 * estrutural por METADE da célula apagava o fundo do meião — a causa raiz de
 * "só metade do meião pinta"). A condição (a) não perde proteção: o piso
 * autorado de cada polígono (linha de baixo do polígono, 1 px acima do topo
 * medido da chuteira) continua sendo verificado pelo painel sobre o raster
 * BRUTO do polígono, e a máscara de produção NUNCA marca ouro (detector roxo).
 */

/**
 * REGISTRO 0.0.1364: a construção da máscara de PRODUÇÃO foi UNIFICADA em
 * uniform-socks-produce.ts (buildSocksProductionLayers — identidade bit a bit
 * produção↔prova desde a 0.0.1362). A implementação local de
 * authoredSocksMaskForFrame que vivia aqui foi REMOVIDA: era uma segunda
 * construção (sem blindagem da chuteira por cor/geografia) que divergia da
 * usada pelo render. Este módulo agora contém APENAS a AUTORIA — os 32
 * polígonos, o teto duro (SOCKS_BOOT_CEILING) e o rasterizador (o mesmo
 * chamado pela construção única). Consumidores importam a máscara de
 * produção de uniform-socks-produce.ts.
 */
