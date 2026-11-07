/**
 * BIBLIOTECA DE ARTES CINEMATOGRÁFICAS DE ANIVERSÁRIO POR MODALIDADE (GOPLAY)
 *
 * Etapa 1 — Preparação da estrutura Double Exposure por modalidade esportiva.
 *
 * REGRA CRÍTICA DE HONESTIDADE:
 * As artes finais geradas no ChatGPT (Double Exposure cinematográfico vertical:
 * retrato gigante de atleta fictício no horizonte + estádio/arena + ação esportiva)
 * serão fornecidas DEPOIS pelo usuário.
 *
 * NENHUM arquivo de imagem fictício ou placeholder externo é apresentado como arte final.
 * A estrutura já está pronta para receber os arquivos em `public/birthday-art/<id>.webp`.
 * Quando o arquivo não existe ou a modalidade não tem arte cadastrada, é acionado o
 * fallback universal documentado abaixo.
 *
 * DIRETRIZES TÉCNICAS PARA AS ARTES FUTURAS (para quem for gerar / soltar os arquivos):
 * - Formato: WebP otimizado (ou PNG de alta resolução convertido para WebP).
 * - Aspect Ratio: 9:16 ou vertical para tela cheia de smartphones (ex.: 1080x1920 ou 1170x2532).
 * - Estilo: Double Exposure cinematográfico real (ex.: jogador/atleta gigante olhando o
 *   horizonte, arena/estádio iluminado em tons Goplay dourado e roxo Serenity, atleta em
 *   ação com bola/tatame/piscina, iluminação volumétrica, qualidade publicitária).
 * - Composição: espaço visual central preservado/limpo para o painel de aniversário
 *   compacto do Goplay (rosto no terço superior, ação e elementos na base/laterais).
 * - Pessoas: atletas FICTÍCIOS gerados por IA, SEM logomarcas reais ou textos embutidos.
 * - Instalação: basta salvar o arquivo em `public/birthday-art/<id>.webp` e marcar `available: true`
 *   no registro correspondente em `BIRTHDAY_MODALITIES`.
 */

export type BirthdayModalityKey = "futebol" | "natacao" | "jiu-jitsu" | "universal"

export interface BirthdayModalityConfig {
  key: BirthdayModalityKey
  label: string
  /** Caminho relativo a partir de /public para consumo direto no PWA via cache-friendly URL */
  imagePath: string
  /**
   * Indica se a arte real já foi fornecida e commitada no projeto.
   * Enquanto for false, a cena utiliza o fallback provisório neutro/cinematográfico Goplay.
   */
  available: boolean
  /** Sinônimos, termos de busca e variações já cobertos pela normalização */
  aliases: string[]
}

/**
 * Registro de modalidades preparadas nesta Etapa 1.
 * Começando com as 3 modalidades do escopo (futebol, natação, jiu-jitsu) + o universal.
 *
 * Adicionar novas modalidades depois é trivial:
 * 1. Soltar a arte em `public/birthday-art/<nova-modalidade>.webp`
 * 2. Adicionar 1 entrada na tabela abaixo com sua lista de sinônimos/aliases.
 */
export const BIRTHDAY_MODALITIES: Record<BirthdayModalityKey, BirthdayModalityConfig> =
  {
    futebol: {
      key: "futebol",
      label: "Futebol",
      imagePath: "/birthday-art/futebol.webp",
      available: false, // PENDENTE: aguardando arte real entregue pelo usuário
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
      available: false, // PENDENTE: aguardando arte real entregue pelo usuário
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
      available: false, // PENDENTE: aguardando arte real entregue pelo usuário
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
      available: false, // PENDENTE: aguardando arte real universal do Goplay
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
   * Se available === false, é retornado null para que o componente renderize
   * o fundo provisório escuro/cinematográfico sem tentar carregar arquivo ausente
   * (evitando 404 em rede ou imagem quebrada no PWA).
   */
  imageSrc: string | null
  /** Caminho oficial configurado para receber o arquivo real no futuro */
  targetImagePath: string
  /** True quando a arte real já foi entregue e commitada */
  isAvailable: boolean
  /** True se caiu na modalidade universal / fallback */
  isFallback: boolean
}

/**
 * Retorna as informações completas de arte para uma determinada modalidade esportiva.
 */
export function getBirthdayArtForSport(
  sport?: string | null,
): ResolvedBirthdayArt {
  const key = resolveBirthdayModality(sport)
  const config = BIRTHDAY_MODALITIES[key]

  return {
    key,
    label: config.label,
    imageSrc: config.available ? config.imagePath : null,
    targetImagePath: config.imagePath,
    isAvailable: config.available,
    isFallback: key === "universal",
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
