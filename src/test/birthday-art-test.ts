/**
 * SUÍTE DE TESTES UNITÁRIOS — BIBLIOTECA DE ARTES DE ANIVERSÁRIO (GOPLAY)
 *
 * Valida os requisitos da Etapa 1:
 * 1. Normalização robusta de modalidade (acentos, maiúsculas, variações, sinônimos):
 *    - "Futebol", "FUTEBOL", "futebol de campo", "Soccer", "Futsal" -> "futebol"
 *    - "Natação", "natacao", "SWIMMING", "nado livre" -> "natacao"
 *    - "Jiu-Jitsu", "jiujitsu", "Jiu Jitsu", "BJJ", "brazilian jiu jitsu" -> "jiu-jitsu"
 * 2. Fallback universal seguro: modalidades não cadastradas ou strings vazias/nulas
 *    NUNCA devem retornar imagem ou modalidade incorreta (ex.: "Basquete" -> "universal").
 * 3. Regra de honestidade: artes reais marcadas como PENDENTES (`isAvailable: false`, `imageSrc: null`),
 *    assegurando que o app não tente carregar arquivos inexistentes ou gere erros 404 em rede.
 * 4. Caminho configurado para futuras artes em `public/birthday-art/<id>.webp`.
 */

import {
  resolveBirthdayModality,
  getBirthdayArtForSport,
  sanitizeSportString,
  BIRTHDAY_MODALITIES,
} from "@/lib/birthday-art"

export function runBirthdayArtTests(): {
  success: boolean
  totalTests: number
  failedTests: number
  errors: string[]
} {
  const errors: string[] = []
  let totalTests = 0

  const assert = (condition: boolean, message: string) => {
    totalTests++
    if (!condition) {
      errors.push(`[FALHA] ${message}`)
    }
  }

  // =========================================================================
  // 1. Testes de Sanitização de Strings
  // =========================================================================
  assert(
    sanitizeSportString("  Natação  ") === "natacao",
    "Sanitize deve remover acentos e espaços laterais de Natação",
  )
  assert(
    sanitizeSportString("JIU-JITSU") === "jiu-jitsu",
    "Sanitize deve colocar em minúsculas e preservar hífen",
  )
  assert(
    sanitizeSportString("Futebol   de   Campo") === "futebol de campo",
    "Sanitize deve colapsar múltiplos espaços",
  )
  assert(
    sanitizeSportString(null) === "",
    "Sanitize deve retornar string vazia para null",
  )
  assert(
    sanitizeSportString(undefined) === "",
    "Sanitize deve retornar string vazia para undefined",
  )

  // =========================================================================
  // 2. Normalização de Futebol
  // =========================================================================
  const futebolInputs = [
    "Futebol",
    "FUTEBOL",
    "futebol",
    "futebol de campo",
    "Futebol de Campo",
    "Futebol Society",
    "society",
    "futsal",
    "Futsal",
    "soccer",
    "SOCCER",
    "football",
  ]
  for (const input of futebolInputs) {
    const resolved = resolveBirthdayModality(input)
    assert(
      resolved === "futebol",
      `Entrada "${input}" deveria resolver para "futebol", retornou "${resolved}"`,
    )
  }

  // =========================================================================
  // 3. Normalização de Natação
  // =========================================================================
  const natacaoInputs = [
    "Natação",
    "natacao",
    "NATACAO",
    "NATAÇÃO",
    "swimming",
    "SWIMMING",
    "nadador",
    "nado livre",
    "crawl",
    "aguas abertas",
  ]
  for (const input of natacaoInputs) {
    const resolved = resolveBirthdayModality(input)
    assert(
      resolved === "natacao",
      `Entrada "${input}" deveria resolver para "natacao", retornou "${resolved}"`,
    )
  }

  // =========================================================================
  // 4. Normalização de Jiu-Jitsu
  // =========================================================================
  const jiuJitsuInputs = [
    "Jiu-Jitsu",
    "jiu-jitsu",
    "JIU-JITSU",
    "jiujitsu",
    "Jiujitsu",
    "JIUJITSU",
    "Jiu Jitsu",
    "jiu jitsu",
    "BJJ",
    "bjj",
    "brazilian jiu jitsu",
    "artes marciais",
    "tatame",
  ]
  for (const input of jiuJitsuInputs) {
    const resolved = resolveBirthdayModality(input)
    assert(
      resolved === "jiu-jitsu",
      `Entrada "${input}" deveria resolver para "jiu-jitsu", retornou "${resolved}"`,
    )
  }

  // =========================================================================
  // 5. Fallback Universal: NUNCA associar imagem incorreta
  // =========================================================================
  const fallbackInputs = [
    "Basquete",
    "Vôlei",
    "Tênis",
    "Skate",
    "Surf",
    "Ciclismo",
    "Atletismo",
    "Xadrez",
    "",
    "   ",
    null,
    undefined,
    "Esporte Desconhecido XYZ",
  ]
  for (const input of fallbackInputs) {
    const resolved = resolveBirthdayModality(input)
    assert(
      resolved === "universal",
      `Entrada não cadastrada "${input}" deveria resolver para "universal", retornou "${resolved}"`,
    )
  }

  // =========================================================================
  // 6. Regra de Honestidade: Artes Marcadas como PENDENTES
  // =========================================================================
  assert(
    BIRTHDAY_MODALITIES.futebol.available === false,
    "Futebol deve estar marcado como available=false (arte pendente)",
  )
  assert(
    BIRTHDAY_MODALITIES.natacao.available === false,
    "Natação deve estar marcada como available=false (arte pendente)",
  )
  assert(
    BIRTHDAY_MODALITIES["jiu-jitsu"].available === false,
    "Jiu-Jitsu deve estar marcado como available=false (arte pendente)",
  )
  assert(
    BIRTHDAY_MODALITIES.universal.available === false,
    "Universal deve estar marcado como available=false (arte pendente)",
  )

  // getBirthdayArtForSport não deve retornar imageSrc quando available=false
  const futebolArt = getBirthdayArtForSport("Futebol")
  assert(futebolArt.key === "futebol", "Arte de futebol deve ter key 'futebol'")
  assert(
    futebolArt.imageSrc === null,
    "Futebol ainda não tem arte real, imageSrc deve ser null",
  )
  assert(
    futebolArt.targetImagePath === "/birthday-art/futebol.webp",
    "Caminho alvo deve ser /birthday-art/futebol.webp",
  )
  assert(
    futebolArt.isAvailable === false,
    "isAvailable deve ser false até a entrega da arte",
  )

  const fallbackArt = getBirthdayArtForSport("Basquete")
  assert(
    fallbackArt.key === "universal",
    "Basquete deve cair no fallback universal",
  )
  assert(
    fallbackArt.isFallback === true,
    "isFallback deve ser true para Basquete",
  )
  assert(
    fallbackArt.imageSrc === null,
    "Fallback não tem arte real ainda, imageSrc deve ser null",
  )

  return {
    success: errors.length === 0,
    totalTests,
    failedTests: errors.length,
    errors,
  }
}
