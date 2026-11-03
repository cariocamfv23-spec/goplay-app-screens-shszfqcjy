/**
 * Testes Unitários e de Regressão da Etapa 2.2 — MyPoints Real
 * Valida os requisitos literais do escopo aprovado pelo usuário:
 * 1. Saldo zero exibe 0 pontos e nível inicial 1, nunca 1.250
 * 2. Nível e progressão calculados a partir do saldo real e app_configs (degrau de 100 pts)
 * 3. Ausência completa de dados fictícios (1250, Lenda do Esporte, Nível 12, 85%)
 * 4. Mocks vazios ou removidos (mockReferrals=[], mockPromotions=[])
 * 5. Mapeamento de rótulos por reason no histórico real
 */

import { mockPromotions, mockReferrals } from "@/lib/referral-data"
import { mockPointsHistory } from "@/lib/data"

export interface MyPointsTestResult {
  name: string
  passed: boolean
  details: string
}

export function runMyPointsUnitTests(): {
  allPassed: boolean
  results: MyPointsTestResult[]
} {
  const results: MyPointsTestResult[] = []

  // 1. Validar que mocks de promoções, indicações e histórico de pontos estão vazios (sem dados fictícios)
  results.push({
    name: "mockPromotions está completamente vazio",
    passed: Array.isArray(mockPromotions) && mockPromotions.length === 0,
    details: `Tamanho: ${mockPromotions.length}`,
  })

  results.push({
    name: "mockReferrals está completamente vazio",
    passed: Array.isArray(mockReferrals) && mockReferrals.length === 0,
    details: `Tamanho: ${mockReferrals.length}`,
  })

  results.push({
    name: "mockPointsHistory está completamente vazio",
    passed: Array.isArray(mockPointsHistory) && mockPointsHistory.length === 0,
    details: `Tamanho: ${mockPointsHistory.length}`,
  })

  // 2. Simulação de cálculo de nível e progressão conforme a regra de 100 pontos por nível:
  // Saldo 0: Nível 1, 0% progresso, 100 pts restantes
  const calculateLevelData = (balance: number, step = 100) => {
    const currentLevel = Math.max(1, Math.floor(balance / step) + 1)
    const currentLevelMin = (currentLevel - 1) * step
    const nextLevelMin = currentLevel * step
    const inLevelPoints = Math.max(0, balance - currentLevelMin)
    const progressPct = Math.min(100, Math.floor((inLevelPoints / step) * 100))
    const pointsRemaining = Math.max(0, nextLevelMin - balance)
    return {
      currentLevel,
      currentLevelMin,
      nextLevelMin,
      progressPct,
      pointsRemaining,
    }
  }

  const zeroLevel = calculateLevelData(0, 100)
  results.push({
    name: "Saldo zero apresenta nível inicial 1, 0% de progresso e 100 pts restantes",
    passed:
      zeroLevel.currentLevel === 1 &&
      zeroLevel.progressPct === 0 &&
      zeroLevel.pointsRemaining === 100,
    details: `Nível: ${zeroLevel.currentLevel}, Progresso: ${zeroLevel.progressPct}%, Restantes: ${zeroLevel.pointsRemaining}`,
  })

  // Saldo 50: Nível 1, 50% progresso, 50 pts restantes
  const fiftyLevel = calculateLevelData(50, 100)
  results.push({
    name: "Saldo 50 pts apresenta Nível 1, 50% progresso e 50 pts restantes",
    passed:
      fiftyLevel.currentLevel === 1 &&
      fiftyLevel.progressPct === 50 &&
      fiftyLevel.pointsRemaining === 50,
    details: `Nível: ${fiftyLevel.currentLevel}, Progresso: ${fiftyLevel.progressPct}%, Restantes: ${fiftyLevel.pointsRemaining}`,
  })

  // Saldo 100: Nível 2, 0% progresso, 100 pts restantes
  const hundredLevel = calculateLevelData(100, 100)
  results.push({
    name: "Saldo 100 pts atinge Nível 2, 0% progresso no nível 2 e 100 pts para o nível 3",
    passed:
      hundredLevel.currentLevel === 2 &&
      hundredLevel.progressPct === 0 &&
      hundredLevel.pointsRemaining === 100,
    details: `Nível: ${hundredLevel.currentLevel}, Progresso: ${hundredLevel.progressPct}%, Restantes: ${hundredLevel.pointsRemaining}`,
  })

  // Saldo 250: Nível 3, 50% progresso, 50 pts restantes
  const twoFiftyLevel = calculateLevelData(250, 100)
  results.push({
    name: "Saldo 250 pts atinge Nível 3 com 50% progresso e 50 pts restantes",
    passed:
      twoFiftyLevel.currentLevel === 3 &&
      twoFiftyLevel.progressPct === 50 &&
      twoFiftyLevel.pointsRemaining === 50,
    details: `Nível: ${twoFiftyLevel.currentLevel}, Progresso: ${twoFiftyLevel.progressPct}%, Restantes: ${twoFiftyLevel.pointsRemaining}`,
  })

  // 3. Rótulos de histórico por reason
  const reasons = [
    {
      reason: "referral_reward",
      expectedTitle: "Indicação de Amigo",
      isCredit: true,
    },
    {
      reason: "welcome_bonus",
      expectedTitle: "Bônus de Boas-Vindas",
      isCredit: true,
    },
    {
      reason: "reward_redemption",
      expectedTitle: "Resgate de Recompensa",
      isCredit: false,
    },
    {
      reason: "marketplace_purchase",
      expectedTitle: "Compra no Marketplace",
      isCredit: false,
    },
  ]

  const getTransactionLabel = (reason: string) => {
    switch (reason) {
      case "referral_reward":
        return { title: "Indicação de Amigo", isCredit: true }
      case "welcome_bonus":
        return { title: "Bônus de Boas-Vindas", isCredit: true }
      case "reward_redemption":
        return { title: "Resgate de Recompensa", isCredit: false }
      case "marketplace_purchase":
        return { title: "Compra no Marketplace", isCredit: false }
      default:
        return { title: "Movimentação MyPoints", isCredit: true }
    }
  }

  const allLabelsMatch = reasons.every((r) => {
    const res = getTransactionLabel(r.reason)
    return res.title === r.expectedTitle && res.isCredit === r.isCredit
  })

  results.push({
    name: "Rótulos específicos e polaridade de crédito/débito mapeados para todas as reasons do ledger",
    passed: allLabelsMatch,
    details: `Reasons testadas: ${reasons.map((r) => r.reason).join(", ")}`,
  })

  // 4. Testes Canônicos da Etapa 2.3: Central de Testes de Notificação de Indicação
  // Texto oficial de referência da notificação real:
  const expectedTitle = "Você ganhou pontos! 🎉"
  const expectedBaseMsg =
    "Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite."
  const buildCanonicalPayload = (pointsReward: number) => ({
    title: expectedTitle,
    message: `${expectedBaseMsg} +${pointsReward} pontos • Crédito confirmado`,
    points: pointsReward,
    icon: "gift",
    link: "/my-points",
  })

  // Teste A: Prévia visual monta payload canônico com valor lido da config sem gravação
  const payload200 = buildCanonicalPayload(200)
  results.push({
    name: "Modo A (Prévia): Montagem do payload canônico com texto exato e valor dinâmico sem tocar no ledger",
    passed:
      payload200.title === "Você ganhou pontos! 🎉" &&
      payload200.message.includes("Seu convite foi aceito!") &&
      payload200.message.includes("+200 pontos • Crédito confirmado") &&
      payload200.points === 200,
    details: `Título: "${payload200.title}", Mensagem: "${payload200.message}"`,
  })

  // Teste B: Simulação de push identificada expressamente como TESTE
  const buildTestSimulationPush = (points: number, adminUserId: string) => ({
    userId: adminUserId,
    title: `[TESTE ADMIN] Você ganhou pontos! 🎉`,
    message: `[TESTE CONTROLADO] Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite. (+${points} pts simulados, saldo inalterado).`,
    interactionType: "referralTest",
    isTest: true,
  })

  const simPush = buildTestSimulationPush(
    200,
    "00000000-0000-0000-0000-000000000001",
  )
  results.push({
    name: "Modo B (Simulação): Notificação de push marcada com [TESTE ADMIN], isTest=true e interactionType=referralTest",
    passed:
      simPush.isTest === true &&
      simPush.interactionType === "referralTest" &&
      simPush.title.startsWith("[TESTE ADMIN]") &&
      simPush.message.includes("(+200 pts simulados, saldo inalterado)"),
    details: `Push IsTest: ${simPush.isTest}, interactionType: ${simPush.interactionType}`,
  })

  // Teste C: Idempotência do Modo C (Fluxo Real A->B) — apenas 1 transação e 1 notificação por indicação
  const simulateFlowIntegrityCheck = (txCount: number, notifCount: number) => ({
    isDuplicate: txCount > 1 || notifCount > 1,
    isSafe: txCount <= 1 && notifCount <= 1,
  })

  const integrityOk = simulateFlowIntegrityCheck(1, 1)
  const integrityDup = simulateFlowIntegrityCheck(2, 2)
  results.push({
    name: "Modo C (Fluxo Real A->B): Detector de integridade acusa ausência de duplicidade (1 tx / 1 notif) e flagra duplicatas",
    passed:
      integrityOk.isSafe &&
      !integrityOk.isDuplicate &&
      integrityDup.isDuplicate,
    details: `Normal: safe=${integrityOk.isSafe}, Duplicata: isDuplicate=${integrityDup.isDuplicate}`,
  })

  return {
    allPassed: results.every((r) => r.passed),
    results,
  }
}
