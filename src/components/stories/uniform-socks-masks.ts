/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1354 (medidas REAIS do aparelho)
 *
 * RELATO DA 0.0.1353 (Galaxy A54): "só foi corrigido metade do meião, a outra
 * metade continua errada" — a máscara autorada cobria só uma PARTE do tecido.
 * Causa: onde NÃO houve violação de chuteira na rodada anterior, os polígonos
 * da 0.0.1351 foram mantidos com largura de TUBO (lados retos, ~0.07–0.08 de
 * célula) — mas o tecido VISÍVEL do meião é mais largo (perna com volume, a
 * barriga da perna passa do tubo) e desce até a chuteira. Resultado: metade
 * lateral/inferior do tecido ficava fora da máscara e sem cor.
 *
 * NOVA REGRA DE AUTORIA (0.0.1354, dados medidos por perna — ver
 * uniform-socks-audit.ts, que agora exporta por perna: bootFlareY, fabricTop,
 * fabricRows, fabricUncovered): o piso do polígono fica 1 CENTRO de pixel
 * (≈0.008 de célula) acima do topo da chuteira daquela perna; a largura segue
 * o tecido MEDIDO linha a linha (poly de 6 pontos, acinturado); o topo segue o
 * tecido MEDIDO (fabricTop), nunca invade a barra do calção.
 *
 * JUIZ (rota /debug/avatar-mask, 2 condições por frame/perna):
 *   (a) 0 px de chuteira dentro da máscara (uniform-socks-audit.ts) — dura;
 *   (b) cobertura integral do tecido: 0 px de tecido roxo DESCUBERTO dentro
 *       da janela de perna abaixo do topo do tecido (uniform-socks-fabric.ts).
 * Desempate do projeto: pixel duvidoso fica FORA (recorte curto é aceitável;
 * chuteira pintada NÃO) — mas onde o tecido foi MEDIDO, o polígono cobre.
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
 * Polígonos de 6 pontos acinturados (largura do tecido MEDIDA por linha) com
 * piso 1 centro de pixel acima do topo da chuteira da perna. TODA variação
 * abaixo é o dado medido: NENHUM parâmetro é herdado de janelas de cor.
 */
export const SOCKS_MASKS_AUTHORED: AuthoredSocksFrame[] = [
  // f0 — perna A recolhida no kick-back: tecido y 0.6835–0.7072, flare 0.7155
  // (piso 0.7102 — tecido é CURTO, todo coberto). Perna B: tecido
  // 0.7391–0.8599, flare 0.8680 (piso 0.8627).
  {
    frame: 0,
    legs: [
      {
        leg: "a",
        poly: [
          [0.408, 0.6835],
          [0.476, 0.6835],
          [0.476, 0.6935],
          [0.46, 0.7072],
          [0.424, 0.7072],
          [0.408, 0.6935],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5075, 0.7391],
          [0.5745, 0.7391],
          [0.5905, 0.8134],
          [0.5905, 0.8627],
          [0.5315, 0.8627],
          [0.5115, 0.8134],
        ],
      },
    ],
  },
  // f1 — E: tecido 0.7413–0.8326, flare 0.8273 (piso 0.8212). D: tecido
  // 0.7369–0.8719, flare 0.8798 (piso 0.8746).
  {
    frame: 1,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4115, 0.7413],
          [0.4745, 0.7413],
          [0.4825, 0.7896],
          [0.4825, 0.8212],
          [0.4135, 0.8212],
          [0.4035, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.7369],
          [0.5795, 0.7369],
          [0.5905, 0.8077],
          [0.5905, 0.8746],
          [0.5235, 0.8746],
          [0.5035, 0.8077],
        ],
      },
    ],
  },
  // f2 — E: tecido 0.7370–0.8671, flare 0.8752 (piso 0.8700). D: tecido
  // 0.7421–0.8541, flare 0.8621 (piso 0.8569).
  {
    frame: 2,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3955, 0.737],
          [0.4615, 0.737],
          [0.4685, 0.7963],
          [0.4625, 0.87],
          [0.3775, 0.87],
          [0.3725, 0.7963],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5195, 0.7421],
          [0.5855, 0.7421],
          [0.5925, 0.8049],
          [0.5885, 0.8569],
          [0.5205, 0.8569],
          [0.5125, 0.8049],
        ],
      },
    ],
  },
  // f3 — E: tecido 0.7355–0.7769, flare 0.7849 (piso 0.7797). D: tecido
  // 0.7399–0.8686, flare 0.8766 (piso 0.8714).
  {
    frame: 3,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4075, 0.7355],
          [0.4765, 0.7355],
          [0.4795, 0.7553],
          [0.4735, 0.7797],
          [0.4105, 0.7797],
          [0.4045, 0.7553],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.7399],
          [0.5795, 0.7399],
          [0.5895, 0.8049],
          [0.5895, 0.8714],
          [0.5215, 0.8714],
          [0.5035, 0.8049],
        ],
      },
    ],
  },
  // f4 — E: tecido 0.7405–0.7940, flare 0.8020 (piso 0.7968). D: tecido
  // 0.7413–0.7984, flare 0.8064 (piso 0.8012).
  {
    frame: 4,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4135, 0.7405],
          [0.4765, 0.7405],
          [0.4835, 0.7673],
          [0.4805, 0.7968],
          [0.4115, 0.7968],
          [0.4055, 0.7673],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5195, 0.7413],
          [0.5855, 0.7413],
          [0.5935, 0.7695],
          [0.5895, 0.8012],
          [0.5175, 0.8012],
          [0.5115, 0.7695],
        ],
      },
    ],
  },
  // f5 — E: tecido 0.7399–0.8634, flare 0.8714 (piso 0.8662). D: tecido
  // 0.7369–0.8686, flare 0.8766 (piso 0.8714).
  {
    frame: 5,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.7399],
          [0.4775, 0.7399],
          [0.4855, 0.7948],
          [0.4815, 0.8662],
          [0.4045, 0.8662],
          [0.4005, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5145, 0.7369],
          [0.5795, 0.7369],
          [0.5895, 0.8049],
          [0.5895, 0.8714],
          [0.5215, 0.8714],
          [0.5035, 0.8049],
        ],
      },
    ],
  },
  // f6 — E: tecido 0.7399–0.8563, flare 0.8643 (piso 0.8591). D: tecido
  // 0.7377–0.8377, flare 0.8457 (piso 0.8405).
  {
    frame: 6,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4075, 0.7399],
          [0.4765, 0.7399],
          [0.4845, 0.7896],
          [0.4805, 0.8591],
          [0.4035, 0.8591],
          [0.3995, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5095, 0.7377],
          [0.5745, 0.7377],
          [0.5935, 0.7911],
          [0.5855, 0.8405],
          [0.5245, 0.8405],
          [0.5015, 0.7911],
        ],
      },
    ],
  },
  // f7 — E: tecido 0.7391–0.8896, flare 0.8976 (piso 0.8924). D: tecido
  // 0.7377–0.8570, flare 0.8650 (piso 0.8598).
  {
    frame: 7,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.7391],
          [0.4745, 0.7391],
          [0.4835, 0.8049],
          [0.4765, 0.8924],
          [0.4075, 0.8924],
          [0.4005, 0.8049],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5125, 0.7377],
          [0.5765, 0.7377],
          [0.5855, 0.7963],
          [0.5785, 0.8598],
          [0.5095, 0.8598],
          [0.5015, 0.7963],
        ],
      },
    ],
  },
  // f8 — perna A mantida com largura de tecido (tecido 0.7369–0.8613, flare
  // 0.8693, piso 0.8641). Perna B recolhida: tecido CURTO y 0.6856–0.7222,
  // flare 0.7301 (piso 0.7249 — todo o tecido coberto).
  {
    frame: 8,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4125, 0.7369],
          [0.4795, 0.7369],
          [0.4875, 0.7948],
          [0.4815, 0.8641],
          [0.4105, 0.8641],
          [0.4045, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5225, 0.6856],
          [0.5865, 0.6856],
          [0.5865, 0.7049],
          [0.5705, 0.7249],
          [0.5385, 0.7249],
          [0.5225, 0.7049],
        ],
      },
    ],
  },
  // f9 — E: tecido 0.7377–0.8355, flare 0.8435 (piso 0.8383). D: tecido CURTO
  // 0.6864–0.7414, flare 0.7493 (piso 0.7441 — todo o tecido coberto).
  {
    frame: 9,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3935, 0.7377],
          [0.4595, 0.7377],
          [0.4655, 0.7823],
          [0.4495, 0.8383],
          [0.3675, 0.8383],
          [0.3595, 0.7823],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5205, 0.6864],
          [0.5865, 0.6864],
          [0.5885, 0.711],
          [0.5785, 0.7441],
          [0.5285, 0.7441],
          [0.5185, 0.711],
        ],
      },
    ],
  },
  // f10 — E: tecido 0.7391–0.8726, flare 0.8806 (piso 0.8754). D: tecido
  // 0.7377–0.7903, flare 0.7983 (piso 0.7931).
  {
    frame: 10,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4095, 0.7391],
          [0.4745, 0.7391],
          [0.4835, 0.8027],
          [0.4785, 0.8754],
          [0.4075, 0.8754],
          [0.4005, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5075, 0.7377],
          [0.5735, 0.7377],
          [0.5935, 0.7673],
          [0.5855, 0.7931],
          [0.5195, 0.7931],
          [0.4995, 0.7673],
        ],
      },
    ],
  },
  // f11 — E: tecido 0.7413–0.8613, flare 0.8693 (piso 0.8641). D: tecido
  // 0.7399–0.7867, flare 0.7946 (piso 0.7894).
  {
    frame: 11,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4105, 0.7413],
          [0.4785, 0.7413],
          [0.4875, 0.8027],
          [0.4825, 0.8641],
          [0.4115, 0.8641],
          [0.4035, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5155, 0.7399],
          [0.5825, 0.7399],
          [0.5925, 0.7658],
          [0.5865, 0.7894],
          [0.5135, 0.7894],
          [0.5055, 0.7658],
        ],
      },
    ],
  },
  // f12 — E: tecido 0.7413–0.8628, flare 0.8708 (piso 0.8656). D: tecido
  // 0.7399–0.8112, flare 0.8192 (piso 0.8140).
  {
    frame: 12,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4095, 0.7413],
          [0.4745, 0.7413],
          [0.4855, 0.8027],
          [0.4805, 0.8656],
          [0.4075, 0.8656],
          [0.3995, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5165, 0.7399],
          [0.5825, 0.7399],
          [0.5905, 0.7739],
          [0.5835, 0.814],
          [0.5145, 0.814],
          [0.5065, 0.7739],
        ],
      },
    ],
  },
  // f13 — E: tecido 0.7370–0.8563, flare 0.8643 (piso 0.8591). D: tecido
  // 0.7369–0.8563, flare 0.8643 (piso 0.8591).
  {
    frame: 13,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4085, 0.737],
          [0.4745, 0.737],
          [0.4845, 0.7948],
          [0.4785, 0.8591],
          [0.4045, 0.8591],
          [0.3985, 0.7948],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5125, 0.7369],
          [0.5775, 0.7369],
          [0.5885, 0.7963],
          [0.5825, 0.8591],
          [0.5125, 0.8591],
          [0.5015, 0.7963],
        ],
      },
    ],
  },
  // f14 — E: tecido 0.7384–0.8505, flare 0.8585 (piso 0.8533). D: tecido
  // 0.7362–0.8719, flare 0.8798 (piso 0.8746).
  {
    frame: 14,
    legs: [
      {
        leg: "a",
        poly: [
          [0.3965, 0.7384],
          [0.4635, 0.7384],
          [0.4685, 0.7896],
          [0.4585, 0.8533],
          [0.3735, 0.8533],
          [0.3675, 0.7896],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5185, 0.7362],
          [0.5835, 0.7362],
          [0.5925, 0.8049],
          [0.5895, 0.8746],
          [0.5175, 0.8746],
          [0.5095, 0.8049],
        ],
      },
    ],
  },
  // f15 — E: tecido 0.7377–0.8613, flare 0.8693 (piso 0.8641). D: tecido
  // 0.7369–0.8599, flare 0.8680 (piso 0.8627).
  {
    frame: 15,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4105, 0.7377],
          [0.4765, 0.7377],
          [0.4855, 0.8027],
          [0.4805, 0.8641],
          [0.4095, 0.8641],
          [0.4015, 0.8027],
        ],
      },
      {
        leg: "b",
        poly: [
          [0.5165, 0.7369],
          [0.5815, 0.7369],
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
