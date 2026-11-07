/**
 * BIBLIOTECA DE ARTES CINEMATOGRÁFICAS DE ANIVERSÁRIO POR MODALIDADE (GOPLAY)
 *
 * Etapa 3 — Integração das Artes Double Exposure (futebol, natação, jiu-jitsu).
 *
 * ARQUITETURA DE DADOS:
 * - Tabela: `birthday_art_library` no Supabase (status='ativa', origin='manual').
 * - Bucket de Storage: `birthday-art` público (caminhos `modalities/<key>.webp`).
 * - Cache em memória: evita requisições repetidas na mesma sessão do PWA.
 * - Camada de Fallback estático: `BIRTHDAY_MODALITIES` atua como proteção caso
 *   a requisição de rede falhe ou a modalidade não possua arte ativa (ex.: universal).
 * - Garantia contra 404: se uma arte não estiver ativa no banco e nem disponível
 *   no fallback, `imageSrc` é retornado como null, acionando o fundo provisório
 *   cinematográfico (Camada A) sem requisições quebradas.
 */

import { supabase } from "@/lib/supabase/client"

export type BirthdayModalityKey = "futebol" | "natacao" | "jiu-jitsu" | "universal"

export const BIRTHDAY_ART_BUCKET = "birthday-art"

export interface BirthdayModalityConfig {
  key: BirthdayModalityKey
  label: string
  /** Caminho relativo a partir de /public para consumo direto no PWA (camada de fallback) */
  imagePath: string
  /**
   * Indica se a arte real estática está fornecida.
   * Por padrão, mantida false no fallback estático para priorizar a biblioteca do banco.
   */
  available: boolean
  /** Sinônimos, termos de busca e variações já cobertos pela normalização */
  aliases: string[]
}

/**
 * Registro de modalidades conhecidas e aliases para normalização robusta.
 */
export const BIRTHDAY_MODALITIES: Record<BirthdayModalityKey, BirthdayModalityConfig> =
  {
    futebol: {
      key: "futebol",
      label: "Futebol",
      imagePath: "/birthday-art/futebol.webp",
      available: false,
      aliases: [
        "futebol",
        "futebol de campo",
        "campo",
        "society",
        "futebol society",
        "futsal",
        "futebol de salao",
        "futebol de areia",
        "futebol de praia",
        "soccer",
        "football",
        "centroavante",
        "atacante",
        "goleiro",
        "meia",
        "lateral",
        "zagueiro",
        "volante",
      ],
    },
    natacao: {
      key: "natacao",
      label: "Natação",
      imagePath: "/birthday-art/natacao.webp",
      available: false,
      aliases: [
        "natacao",
        "swimming",
        "nadador",
        "nadadora",
        "nado livre",
        "crawl",
        "borboleta",
        "costas",
        "peito",
        "maratona aquatica",
        "aguas abertas",
        "poloaquatico",
        "polo aquatico",
        "nado sincronizado",
        "saltos ornamentais",
      ],
    },
    "jiu-jitsu": {
      key: "jiu-jitsu",
      label: "Jiu-Jitsu",
      imagePath: "/birthday-art/jiu-jitsu.webp",
      available: false,
      aliases: [
        "jiu-jitsu",
        "jiujitsu",
        "jiu jitsu",
        "bjj",
        "brazilian jiu jitsu",
        "brazilian jiujitsu",
        "artes marciais",
        "tatame",
        "faixa preta",
        "grappling",
        "submission",
        "nogi",
        "no-gi",
        "gi",
      ],
    },
    universal: {
      key: "universal",
      label: "Universal Goplay",
      imagePath: "/birthday-art/universal.webp",
      available: false,
      aliases: [],
    },
  }

/**
 * Remove diacríticos e normaliza strings para comparação robusta.
 * Ex.: "Natação" → "natacao", "Jiu-Jítsu" → "jiu-jitsu", "Futebol de Campo" → "futebol de campo"
 */
export function sanitizeSportString(input?: string | null): string {
  if (!input) return ""
  return (
    input
      .toString()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove acentos
      .toLowerCase()
      .replace(/[_/]/g, " ") // substitui barras e underlines por espaço
      .replace(/\s+/g, " ") // colapsa múltiplos espaços
      .trim()
  )
}

/**
 * Mapeamento e normalização robusta: recebe qualquer texto livre de esporte
 * (visto no perfil, auth, formulário, mock ou session) e resolve a chave
 * canônica da modalidade.
 *
 * Exemplos:
 * - "Futebol", "FUTEBOL", "futebol de campo", "Society" -> "futebol"
 * - "Natação", "natacao", "SWIMMING" -> "natacao"
 * - "Jiu-Jitsu", "jiujitsu", "Jiu Jitsu", "BJJ" -> "jiu-jitsu"
 * - "Basquete", "Xadrez", null, undefined -> "universal" (fallback)
 *
 * GARANTIA: NUNCA retorna modalidade incorreta.
 */
export function resolveBirthdayModality(
  sport?: string | null,
): BirthdayModalityKey {
  const sanitized = sanitizeSportString(sport)
  if (!sanitized) return "universal"

  // 1. Verificação direta do slug com ou sem hífen
  const slugified = sanitized.replace(/\s+/g, "-")
  if (slugified === "futebol" || slugified.startsWith("futebol-")) {
    return "futebol"
  }
  if (slugified === "natacao" || slugified.startsWith("natacao-")) {
    return "natacao"
  }
  if (
    slugified === "jiu-jitsu" ||
    slugified === "jiujitsu" ||
    slugified.startsWith("jiu-jitsu-") ||
    slugified.startsWith("jiujitsu-")
  ) {
    return "jiu-jitsu"
  }

  // 2. Busca exata por aliases cadastrados
  for (const [key, config] of Object.entries(BIRTHDAY_MODALITIES)) {
    if (key === "universal") continue
    if (config.aliases.some((alias) => alias === sanitized)) {
      return key as BirthdayModalityKey
    }
  }

  // 3. Busca por inclusão de tokens significativos (sem falsos positivos)
  // Futebol
  if (
    sanitized.includes("futebol") ||
    sanitized.includes("soccer") ||
    sanitized.includes("futsal")
  ) {
    return "futebol"
  }

  // Natação
  if (
    sanitized.includes("natacao") ||
    sanitized.includes("swimming") ||
    sanitized.includes("aquatic")
  ) {
    return "natacao"
  }

  // Jiu-Jitsu
  if (
    sanitized.includes("jiu") ||
    sanitized.includes("bjj") ||
    sanitized.includes("tatame") ||
    sanitized.includes("grappling")
  ) {
    return "jiu-jitsu"
  }

  // 4. Fallback seguro: nenhuma suposição arbitrária
  return "universal"
}

export interface ResolvedBirthdayArt {
  key: BirthdayModalityKey
  label: string
  /**
   * URL ou caminho da arte da modalidade quando DISPONÍVEL.
   * Se isAvailable === false, é retornado null para que o componente renderize
   * o fundo provisório escuro/cinematográfico sem tentar carregar arquivo ausente
   * (evitando 404 em rede ou imagem quebrada no PWA).
   */
  imageSrc: string | null
  /** Caminho configurado no storage ou fallback local */
  targetImagePath: string
  /** True quando a arte real está ativa no banco ou disponível localmente */
  isAvailable: boolean
  /** True se caiu na modalidade universal / fallback */
  isFallback: boolean
  /** Origem do registro ('manual' | 'ai' | 'fallback') */
  origin?: "manual" | "ai" | "fallback"
  /** Metadados dimensionais quando disponíveis no banco */
  width?: number | null
  height?: number | null
}

export interface BirthdayArtLibraryRecord {
  id: string
  modality_key: string
  file_path: string | null
  format: string | null
  width: number | null
  height: number | null
  size_bytes: number | null
  version: number
  status: string
  origin: string
}

/**
 * Cache em memória por chave canônica de modalidade para evitar
 * consultas repetidas à tabela birthday_art_library durante a sessão.
 */
const libraryMemoryCache =
  new Map<BirthdayModalityKey, BirthdayArtLibraryRecord | null>()

/**
 * Constrói a URL pública no bucket birthday-art a partir de um file_path.
 */
export function getBirthdayArtPublicUrl(filePath: string): string {
  const { data } = supabase.storage
    .from(BIRTHDAY_ART_BUCKET)
    .getPublicUrl(filePath)
  return data.publicUrl
}

/**
 * Consulta a tabela birthday_art_library no Supabase buscando uma arte com status='ativa'.
 * Utiliza cache em memória para respostas instantâneas em chamadas subsequentes.
 */
export async function fetchActiveBirthdayArtFromLibrary(
  modalityKey: BirthdayModalityKey,
): Promise<BirthdayArtLibraryRecord | null> {
  if (libraryMemoryCache.has(modalityKey)) {
    return libraryMemoryCache.get(modalityKey) ?? null
  }

  try {
    const { data, error } = await supabase
      .from("birthday_art_library")
      .select(
        "id, modality_key, file_path, format, width, height, size_bytes, version, status, origin",
      )
      .eq("modality_key", modalityKey)
      .eq("status", "ativa")
      .maybeSingle()

    if (error) {
      console.warn(
        `[birthday-art] Falha ao consultar biblioteca para modalidade ${modalityKey}:`,
        error.message,
      )
      return null
    }

    const record = data as BirthdayArtLibraryRecord | null ?? null
    libraryMemoryCache.set(modalityKey, record)
    return record
  } catch (err) {
    console.warn(`[birthday-art] Erro inesperado ao consultar biblioteca:`, err)
    return null
  }
}

/**
 * Limpa o cache em memória (útil para testes unitários ou revalidação).
 */
export function clearBirthdayArtMemoryCache(): void {
  libraryMemoryCache.clear()
}

/**
 * Popula manualmente o cache em memória (útil para testes e mock de runtime).
 */
export function setBirthdayArtMemoryCache(
  key: BirthdayModalityKey,
  record: BirthdayArtLibraryRecord | null,
): void {
  libraryMemoryCache.set(key, record)
}

/**
 * Retorna as informações síncronas de arte baseadas no cache em memória ou catálogo estático.
 * Se houver registro ativo em cache com file_path, utiliza a URL pública do bucket.
 * Caso contrário, usa a camada de fallback configurada em BIRTHDAY_MODALITIES.
 */
export function getBirthdayArtForSport(
  sport?: string | null,
): ResolvedBirthdayArt {
  const key = resolveBirthdayModality(sport)
  const config = BIRTHDAY_MODALITIES[key]

  const cached = libraryMemoryCache.get(key)
  if (cached && cached.status === "ativa" && cached.file_path) {
    const publicUrl = getBirthdayArtPublicUrl(cached.file_path)
    return {
      key,
      label: config.label,
      imageSrc: publicUrl,
      targetImagePath: cached.file_path,
      isAvailable: true,
      isFallback: key === "universal",
      origin: cached.origin as "manual" | "ai" || "manual",
      width: cached.width,
      height: cached.height,
    }
  }

  return {
    key,
    label: config.label,
    imageSrc: config.available ? config.imagePath : null,
    targetImagePath: config.imagePath,
    isAvailable: config.available,
    isFallback: key === "universal",
    origin: "fallback",
  }
}

/**
 * Carrega a arte de aniversário para o esporte especificado, consultando a biblioteca
 * ativa no Supabase de forma assíncrona caso ainda não esteja no cache.
 * Em seguida, dispara o preload automático da imagem pública gerada.
 */
export async function loadBirthdayArtForSport(
  sport?: string | null,
): Promise<ResolvedBirthdayArt> {
  const key = resolveBirthdayModality(sport)
  const config = BIRTHDAY_MODALITIES[key]

  const record = await fetchActiveBirthdayArtFromLibrary(key)

  if (record && record.file_path && record.status === "ativa") {
    const publicUrl = getBirthdayArtPublicUrl(record.file_path)
    preloadBirthdayArt(publicUrl)

    return {
      key,
      label: config.label,
      imageSrc: publicUrl,
      targetImagePath: record.file_path,
      isAvailable: true,
      isFallback: key === "universal",
      origin: record.origin as "manual" | "ai" || "manual",
      width: record.width,
      height: record.height,
    }
  }

  return {
    key,
    label: config.label,
    imageSrc: config.available ? config.imagePath : null,
    targetImagePath: config.imagePath,
    isAvailable: config.available,
    isFallback: key === "universal",
    origin: "fallback",
  }
}

/**
 * Preload de imagem em segundo plano para exibição instantânea sem "flash" branco
 * ou render parcial quando o modal abre.
 */
export function preloadBirthdayArt(imageSrc?: string | null): void {
  if (typeof window === "undefined" || !imageSrc) return
  try {
    const img = new Image()
    img.src = imageSrc
  } catch {
    // Silencia qualquer falha de preload
  }
}
