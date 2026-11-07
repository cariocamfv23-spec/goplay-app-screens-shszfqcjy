/**
 * SUÍTE DE TESTES UNITÁRIOS E DE INTEGRAÇÃO — BIBLIOTECA DE ARTES DE ANIVERSÁRIO (GOPLAY)
 *
 * Etapa 3 — Validações:
 * 1. Normalização robusta de modalidade (acentos, maiúsculas, variações, sinônimos):
 *    - "Futebol", "FUTEBOL", "futebol de campo", "Soccer", "Futsal" -> "futebol"
 *    - "Natação", "natacao", "SWIMMING", "nado livre" -> "natacao"
 *    - "Jiu-Jitsu", "jiujitsu", "Jiu Jitsu", "BJJ", "brazilian jiu jitsu" -> "jiu-jitsu"
 * 2. Fallback universal seguro: modalidades não cadastradas ou strings vazias/nulas
 *    NUNCA devem retornar imagem ou modalidade incorreta (ex.: "Basquete" -> "universal").
 * 3. Integração com birthday_art_library e Storage público (birthday-art bucket):
 *    - getBirthdayArtPublicUrl monta a URL esperada para modalities/<key>.webp
 *    - Cache em memória preserva artes ativas sem disparar requisições repetidas
 *    - getBirthdayArtForSport consome o registro ativo em cache (imageSrc não-nulo)
 * 4. Regra de proteção universal e modalidades pendentes:
 *    - Arte universal segue pendente no banco e cai no fallback sem erro 404 (imageSrc: null)
 *    - Modalidade não cadastrada cai no universal sem quebrar.
 */

import {
  resolveBirthdayModality,
  getBirthdayArtForSport,
  sanitizeSportString,
  getBirthdayArtPublicUrl,
  setBirthdayArtMemoryCache,
  clearBirthdayArtMemoryCache,
  BIRTHDAY_MODALITIES,
  BirthdayArtLibraryRecord,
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
    "Jiu-jítsu",
    "Jiu-Jítsu",
    "jiu-jítsu",
    "Jiu jítsu",
    "Jiujítsu",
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
  // 6. Catálogo estático base (camada de fallback de segurança)
  // =========================================================================
  assert(
    BIRTHDAY_MODALITIES.futebol.key === "futebol",
    "Futebol configurado no catálogo",
  )
  assert(
    BIRTHDAY_MODALITIES.natacao.key === "natacao",
    "Natação configurada no catálogo",
  )
  assert(
    BIRTHDAY_MODALITIES["jiu-jitsu"].key === "jiu-jitsu",
    "Jiu-Jitsu configurado no catálogo",
  )
  assert(
    BIRTHDAY_MODALITIES.universal.key === "universal",
    "Universal configurado no catálogo",
  )

  // =========================================================================
  // 7. Teste de URL pública do Storage
  // =========================================================================
  const testPublicUrl = getBirthdayArtPublicUrl("modalities/futebol.webp")
  assert(
    typeof testPublicUrl === "string" &&
      testPublicUrl.includes("/birthday-art/") &&
      testPublicUrl.endsWith("modalities/futebol.webp"),
    `URL pública gerada pelo Storage SDK deve conter /birthday-art/ e o file_path correto: ${testPublicUrl}`,
  )

  // =========================================================================
  // 8. Teste de Resolução com Cache em Memória Ativo (Etapa 3)
  // =========================================================================
  clearBirthdayArtMemoryCache()

  // Antes de popular o cache: fallback seguro sem 404
  const unpopulatedFutebol = getBirthdayArtForSport("Futebol")
  assert(
    unpopulatedFutebol.key === "futebol",
    "Antes do cache, futebol resolve com key 'futebol'",
  )
  assert(
    unpopulatedFutebol.imageSrc === null,
    "Sem arte ativa em cache ou estática, imageSrc é null para evitar 404",
  )

  // Simulação de cache populado após fetch no Supabase (como ocorre em runtime)
  const mockFutebolRecord: BirthdayArtLibraryRecord = {
    id: "cc86d504-c429-4f38-a45b-424b1031b4a7",
    modality_key: "futebol",
    file_path: "modalities/futebol.webp",
    format: "webp",
    width: 1080,
    height: 1920,
    size_bytes: 140928,
    version: 1,
    status: "ativa",
    origin: "manual",
  }
  const mockNatacaoRecord: BirthdayArtLibraryRecord = {
    id: "adc436aa-37e5-4f7c-9196-b910442cb14a",
    modality_key: "natacao",
    file_path: "modalities/natacao.webp",
    format: "webp",
    width: 1080,
    height: 1920,
    size_bytes: 157120,
    version: 1,
    status: "ativa",
    origin: "manual",
  }
  const mockJiuJitsuRecord: BirthdayArtLibraryRecord = {
    id: "4d0b611d-2178-4078-b825-d3997c56e898",
    modality_key: "jiu-jitsu",
    file_path: "modalities/jiu-jitsu.webp",
    format: "webp",
    width: 1080,
    height: 1920,
    size_bytes: 480032,
    version: 1,
    status: "ativa",
    origin: "manual",
  }

  setBirthdayArtMemoryCache("futebol", mockFutebolRecord)
  setBirthdayArtMemoryCache("natacao", mockNatacaoRecord)
  setBirthdayArtMemoryCache("jiu-jitsu", mockJiuJitsuRecord)
  // universal permanece nulo/sem arte ativa
  setBirthdayArtMemoryCache("universal", null)

  const activeFutebol = getBirthdayArtForSport("Futebol")
  assert(
    activeFutebol.isAvailable === true,
    "Futebol ativo no banco deve ter isAvailable=true",
  )
  assert(
    activeFutebol.imageSrc !== null &&
      activeFutebol.imageSrc.includes("modalities/futebol.webp"),
    `Futebol ativo deve apontar para a URL pública no bucket, retornou: ${activeFutebol.imageSrc}`,
  )
  assert(
    activeFutebol.width === 1080 && activeFutebol.height === 1920,
    "Metadados de largura e altura de futebol devem ser preservados",
  )

  const activeNatacao = getBirthdayArtForSport("Natação")
  assert(
    activeNatacao.isAvailable === true,
    "Natação ativa no banco deve ter isAvailable=true",
  )
  assert(
    activeNatacao.imageSrc !== null &&
      activeNatacao.imageSrc.includes("modalities/natacao.webp"),
    `Natação ativa deve apontar para a URL pública no bucket, retornou: ${activeNatacao.imageSrc}`,
  )

  const activeJiuJitsu = getBirthdayArtForSport("Jiu-Jitsu")
  assert(
    activeJiuJitsu.isAvailable === true,
    "Jiu-Jitsu ativo no banco deve ter isAvailable=true",
  )
  assert(
    activeJiuJitsu.imageSrc !== null &&
      activeJiuJitsu.imageSrc.includes("modalities/jiu-jitsu.webp"),
    `Jiu-Jitsu ativo deve apontar para a URL pública no bucket, retornou: ${activeJiuJitsu.imageSrc}`,
  )

  // 8.1 Validação específica do formato acentuado do perfil demo ('Jiu-jítsu')
  const activeJiuJitsuAccented = getBirthdayArtForSport("Jiu-jítsu")
  assert(
    activeJiuJitsuAccented.isAvailable === true &&
      activeJiuJitsuAccented.key === "jiu-jitsu" &&
      activeJiuJitsuAccented.imageSrc !== null &&
      activeJiuJitsuAccented.imageSrc.includes("modalities/jiu-jitsu.webp"),
    `Formato acentuado 'Jiu-jítsu' do perfil demo deve mapear para jiu-jitsu.webp`,
  )

  // 9. Fallback universal garantido
  const fallbackBasquete = getBirthdayArtForSport("Basquete")
  assert(
    fallbackBasquete.key === "universal",
    "Basquete deve resolver para universal",
  )
  assert(
    fallbackBasquete.isFallback === true,
    "isFallback deve ser true para Basquete",
  )
  assert(
    fallbackBasquete.imageSrc === null,
    "Universal segue pendente de arte real: imageSrc deve ser null sem gerar 404",
  )

  return {
    success: errors.length === 0,
    totalTests,
    failedTests: errors.length,
    errors,
  }
}
