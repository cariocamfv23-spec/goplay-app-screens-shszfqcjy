/**
 * GoPlay Motion Avatar — HOTFIX meiões 0.0.1360 (fechamento das DUAS
 * condições com os DADOS MEDIDOS EM RUNTIME no A54)
 *
 * EVIDÊNCIA MEDIDA EM RUNTIME (0.0.1357, condição a — chuteira violada):
 *   frame 1 · perna esquerda:  1 px violado (máscara até y 0.820, chuteira
 *              desde y 0.818)
 *   frame 3 · perna esquerda:  2 px violados (máscara até y 0.779, chuteira
 *              desde y 0.776)
 *   frame 4 · perna direita:  10 px violados (máscara até y 0.801, chuteira
 *              desde y 0.796)
 * EVIDÊNCIA MEDIDA EM RUNTIME (0.0.1357, condição b — cobertura do tecido):
 *   3139 px de tecido roxo do meião SEM cor no miolo ("só metade do meião
 *   muda de cor") — os polígonos de 6 pontos eram mais estreitos e mais
 *   curtos que o tecido REAL em quase todos os frames.
 *
 * NOVA REGRA DE AUTORIA (0.0.1360, dados medidos, sem nova heurística):
 * 1. PISO (condição a): nos 3 pontos violados, o piso do polígono fica 1
 *    centro de pixel (≈0.008 de célula) ACIMA do topo MEDIDO da chuteira
 *    daquela perna (f1E ≤ 0.817 · f3E ≤ 0.775 · f4D ≤ 0.795). Nos demais,
 *    mantém-se o piso da 0.0.1354 (topo da chuteira − 0.0052, já validado
 *    em 0 px). Em dúvida de 1 pixel na fronteira com a chuteira, o pixel
 *    fica FORA (recorte curto é aceitável; chuteira pintada NÃO).
 * 2. LARGURA E TOPO (condição b): a máscara de PRODUÇÃO agora cobre
 *    EXATAMENTE o tecido medido linha a linha (measuredFabricMask — o MESMO
 *    classificador de roxo e a MESMA janela por perna que o painel
 *    /debug/avatar-mask mede em uniform-socks-fabric.ts /
 *    uniform-socks-audit.ts). Não existe mais polígono mais estreito que o
 *    tecido: a largura do polígono é a largura MEDIDA do tecido por linha.
 *
 * JUIZ (rota /debug/avatar-mask, 2 condições por frame/perna):
 *   (a) 0 px de chuteira dentro da máscara (uniform-socks-audit.ts) — dura;
 *   (b) cobertura integral do tecido: 0 px de tecido roxo DESCUBERTO dentro
 *       da janela de perna abaixo do topo do tecido (uniform-socks-fabric.ts).
 * ALVO: banner "✓ PRONTO — 32/32 entradas" (16 frames × 2 pernas).
 *
 * POR QUE ISSO NÃO PINTA A CHUTEIRA: o detector de tecido é a faixa de matiz
 * ROXA (240°–300°) e a chuteira é OURO (15°–80°) — faixas disjuntas, o MESMO
 * par que separa meião de chuteira no painel. O piso por perna é uma segunda
 * cerca independente sobre a máscara unida (nunca sobre o detector). A partir
 * da 0.0.1358 existe EXATAMENTE UM critério de cor na formação da máscara em
 * produção: o mesmo detector que o painel já usava para MEDIR (e que o
 * relato do usuário mede há 6 rodadas) — produção e prova passam a rodar o
 * mesmo código (uniform-socks-measure.ts).
 *
 * COMO ESTE MÓDULO É USADO (uniform-recolor.ts): a máscara de meiões em cada
 * frame = união de (polígono ∩ alfa ∩ TECIDO MEDIDO linha a linha ∩ PISO da
 * perna), interseccionada com o teto duro da chuteira (SOCKS_BOOT_CEILING).
 * Frame sem região autorada = máscara VAZIA (não recolore — regra mantida,
 * sem fallback silencioso).
 *
 * PRESERVAÇÃO: camisa e calção seguem com as máscaras/recolor atuais
 * (uniform-mask.ts/uniform-recolor.ts intocados para essas peças).
 */

import { LEG_HALVES, fillMeasuredFabricRows } from "./uniform-socks-measure"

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
  // f1 — E: tecido 0.7413–0.8326, flare 0.8273. MEDIDO NO A54 (0.0.1357):
  // 1 px de chuteira violado — máscara até y 0.820, chuteira desde y 0.818.
  // PISO REBAIXADO para 0.817 (topo medido da chuteira − 1 px de célula).
  // D: tecido 0.7369–0.8719, flare 0.8798 (piso 0.8746 — 0 px na auditoria).
  {
    frame: 1,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4115, 0.7413],
          [0.4745, 0.7413],
          [0.4825, 0.7896],
          [0.4825, 0.817],
          [0.4135, 0.817],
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
  // f3 — E: tecido 0.7355–0.7769, flare 0.7849. MEDIDO NO A54 (0.0.1357):
  // 2 px de chuteira violados — máscara até y 0.779, chuteira desde y 0.776.
  // PISO REBAIXADO para 0.775 (topo medido da chuteira − 1 px de célula).
  // D: tecido 0.7399–0.8686, flare 0.8766 (piso 0.8714 — 0 px na auditoria).
  {
    frame: 3,
    legs: [
      {
        leg: "a",
        poly: [
          [0.4075, 0.7355],
          [0.4765, 0.7355],
          [0.4795, 0.7553],
          [0.4735, 0.775],
          [0.4105, 0.775],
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
  // f4 — E: tecido 0.7405–0.7940, flare 0.8020 (piso 0.7968 — 0 px na
  // auditoria). D: tecido 0.7413–0.7984, flare 0.8064. MEDIDO NO A54
  // (0.0.1357): 10 px de chuteira violados — máscara até y 0.801, chuteira
  // desde y 0.796. PISO REBAIXADO para 0.795 (topo medido − 1 px de célula).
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
          [0.5895, 0.795],
          [0.5175, 0.795],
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
 * PISO por polígono (condição a, dados medidos em runtime no A54 na
 * 0.0.1357): o piso de cada polígono fica 1 centro de pixel ACIMA do topo
 * MEDIDO da chuteira daquela perna — f1E 0.817 (chuteira 0.818), f3E 0.775
 * (0.776), f4D 0.795 (0.796); os demais herdam os pisos já validados em 0 px
 * (0.0.1354). O piso vive SOMENTE na geometria do polígono: a verificação
 * dura de chuteira (uniform-socks-audit.ts) mede o raster do polígono, e a
 * máscara de PRODUÇÃO (abaixo) cobre o tecido MEDIDO — que é roxo, jamais
 * ouro — sem corte estrutural por metade (o corte por metade da 0.0.1354
 * apagava todo o tecido abaixo da linha do piso e era a causa raiz do
 * "só metade do meião pinta").
 *
 * REGISTRO DAS MEDIDAS (mantido como documentação das 32 entradas):
 * SOCKS_LEG_FLOOR foi REMOVIDO na 0.0.1360. Era um corte estrutural por
 * METADE da célula (a: 0.775 / b: 0.795) aplicado na máscara de produção;
 * como o tecido do meião desce até ~0.86–0.89, ele apagava o fundo do
 * meião inteiro — a causa raiz de "só metade do meião pinta" (3139 px
 * descobertos). A condição (a) não perde proteção: o piso autorado de cada
 * polígono (linha de baixo do polígono, 1 px acima do topo medido da
 * chuteira) continua sendo verificado pelo painel sobre o raster BRUTO do
 * polígono, e a máscara de produção NUNCA marca ouro (detector roxo).
 */

/**
 * Máscara de meiões AUTORADA de UM frame (0.0.1360 — FECHAMENTO das duas
 * condições com o corte por LARGURA): união, por perna, do TECIDO MEDIDO
 * linha a linha na janela da perna (measuredFabricMask — o MESMO detector
 * que o painel /debug/avatar-mask mede; condição b, mata os 3139 px do
 * miolo) limitado pelo TOPO autorado do polígono daquela perna (fronteira
 * meião↔calção) e pelo PISO autorado da perna (condição a — 1 px acima do
 * topo MEDIDO da chuteira: f1E 0.817 · f3E 0.775 · f4D 0.795), ainda
 * interseccionada com o teto duro (SOCKS_BOOT_CEILING). A largura da máscara
 * passa a ser a largura MEDIDA do tecido por linha (corte por largura — o
 * polígono autorado delimita a BANDA VERTICAL, nunca estreita o tecido), e a
 * CHUTEIRA fica fora por construção: o detector de tecido é ROXO (240°–300°)
 * e a chuteira é OURO (15°–80°) — faixas disjuntas. Frame sem regiões
 * autoradas = máscara VAZIA (não recolore — sem fallback silencioso).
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
  if (!opaque) return mask
  // O detector de tecido opera sobre o frame INTEIRO (o corte por metade é
  // por JANELA de coluna, dentro do detector) e é sincronizado: UMA medição
  // alimenta as duas pernas.
  const fabric = measuredFabricMask(opaque, w, h)
  const ceilingStart = Math.ceil(SOCKS_BOOT_CEILING * h)
  for (const leg of authored.legs) {
    const legMask = rasterizeAuthoredPoly(leg.poly, w, h)
    // Janela de COLUNA da perna — a MESMA divisão da verificação dura e da
    // medição (LEG_HALVES): a máscara desta perna nunca marca tecido da outra
    // metade da célula.
    const legWindow = LEG_HALVES[leg.leg === "a" ? 0 : 1]
    const winX0 = Math.floor(legWindow[0] * w)
    const winX1 = Math.floor(legWindow[1] * w)
    // TOPO autorado (fronteira meião↔calção) e PISO autorado (condição a —
    // rede estrutural da perna, 1 px acima do topo medido da chuteira).
    const polyTop = Math.min(...leg.poly.map(([, y]) => y))
    const polyBottom = Math.max(...leg.poly.map(([, y]) => y))
    const bandTop = Math.max(0, Math.floor(polyTop * h))
    const bandBottom = Math.min(h, Math.ceil(polyBottom * h))
    // CONDIÇÃO (b) — corte por LARGURA: dentro da banda vertical autorada e
    // da janela de coluna da perna, a máscara de produção COBRE EXATAMENTE o
    // tecido medido linha a linha (nunca mais estreito que ele — mata os px
    // do miolo descobertos; e nunca invade a janela da outra perna).
    for (let y = bandTop; y < bandBottom; y++) {
      for (let x = winX0; x < winX1; x++) {
        const i = y * w + x
        if (fabric[i]) legMask[i] = 1
      }
    }
    // FORA da banda vertical autorada (acima do topo ou abaixo do piso), a
    // máscara NÃO existe — nem tecido, nem qualquer outra cor.
    for (let y = 0; y < bandTop; y++)
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    for (let y = bandBottom; y < h; y++)
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    // Teto duro da chuteira — rede estrutural adicional.
    for (let y = ceilingStart; y < h; y++) {
      for (let x = 0; x < w; x++) legMask[y * w + x] = 0
    }
    for (let i = 0; i < mask.length; i++) if (legMask[i]) mask[i] = 1
  }
  return mask
}

/**
 * TECIDO MEDIDO linha a linha do frame INTEIRO (condição b, 0.0.1358): para
 * cada metade da célula, marca na máscara os pixels que o MESMO detector do
 * painel (isFabricColor — roxo 240°–300°, S≥0.2, V≥0.15, alfa > 24) classifica
 * como tecido do meião, do MIÓLO da banda medida (a primeira e a última linha
 * de tecido da banda ficam FORA — bordas anti-aliased, mesmo desempate da
 * verificação dura: em dúvida de 1 pixel, o pixel fica FORA). As chamadas
 * precisam do buffer RGBA real: sem ele a máscara de produção é VAZIA (não
 * recolore — regra de falha explícita mantida).
 */
function measuredFabricMask(
  opaque: Uint8ClampedArray,
  w: number,
  h: number,
): Uint8Array {
  const fabric = new Uint8Array(w * h)
  for (const [nx0, nx1] of LEG_HALVES) {
    const x0 = Math.floor(nx0 * w)
    const x1 = Math.floor(nx1 * w)
    fillMeasuredFabricRows(fabric, opaque, w, h, x0, x1)
  }
  return fabric
}
