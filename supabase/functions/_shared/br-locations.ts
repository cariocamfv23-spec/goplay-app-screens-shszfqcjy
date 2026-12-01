// Arena Go 3.7 — extração de LOCALIZAÇÃO (estado / região / cidade) a partir
// do texto do artigo (título, resumo, conteúdo). Compartilhado entre a edge
// function ingest-news (artigos novos) e a migration de backfill (artigos
// antigos): mesma fonte de verdade em TypeScript aqui, mesma lógica em SQL
// dentro da migration.
//
// REGRA DE OURO: só grava o que está EVIDENTE no texto. Nada de inferir a
// partir de nomes de clubes, federações ou padrões históricos.

export interface BrLocation {
  state: string | null // sigla UF: "SP"
  region: string | null // "Sudeste"
  city: string | null // "Santo André"
}

const REGION_BY_UF: Record<string, string> = {
  AC: "Norte",
  AL: "Nordeste",
  AP: "Norte",
  AM: "Norte",
  BA: "Nordeste",
  CE: "Nordeste",
  DF: "Centro-Oeste",
  ES: "Sudeste",
  GO: "Centro-Oeste",
  MA: "Nordeste",
  MT: "Centro-Oeste",
  MS: "Centro-Oeste",
  MG: "Sudeste",
  PA: "Norte",
  PB: "Nordeste",
  PR: "Sul",
  PE: "Nordeste",
  PI: "Nordeste",
  RJ: "Sudeste",
  RN: "Nordeste",
  RS: "Sul",
  RO: "Norte",
  RR: "Norte",
  SC: "Sul",
  SP: "Sudeste",
  SE: "Nordeste",
  TO: "Norte",
}

// UFs cuja SIGLA é ambígua em texto corrido brasileiro (palavras comuns ou
// colisão) — aceitamos a sigla apenas em maiúsculas isoladas por separador,
// nunca minúscula. UFs que aparecem em abreviação de CLUBE (Atlético-MG,
// Athletico-PR, Atlético-GO, EC-BA) exigem separador forte à ESQUERDA: o
// hífen de "clube-UF" não vale como fronteira (evita inferir estado do nome
// do clube). Nas demais, hífen vale (ex.: "Santos-SP").
// tokenRegex: termo isolado por palavra (usado por siglas restritas, estados
// por extenso, cidades e apelidos regionais).
const CLUB_SIGLA_UFS = new Set(["MG", "PR", "GO", "BA"])
export const tokenRegex = (term: string): RegExp =>
  new RegExp(`(?:^|[\\s(,:·/–—])${term}(?:[\\s),:·.\\-–—]|$)`, "i")
const lenientTokenRegex = (term: string): RegExp =>
  new RegExp(`(?:^|[\\s(,:·/\\-–—])${term}(?:[\\s),:·.\\-–—]|$)`, "i")
const UF_SIGLA_PATTERNS: Array<[string, RegExp]> = [
  "SP",
  "RJ",
  "MG",
  "ES",
  "BA",
  "PE",
  "PR",
  "RS",
  "SC",
  "CE",
  "DF",
  "GO",
  "MT",
  "MS",
  "PB",
  "RN",
  "AL",
  "SE",
  "PI",
  "MA",
  "PA",
  "AM",
  "TO",
  "AP",
  "AC",
  "RO",
  "RR",
].map((uf): [string, RegExp] => [
  uf,
  CLUB_SIGLA_UFS.has(uf) ? tokenRegex(uf) : lenientTokenRegex(uf),
])

export function regionForUf(uf: string): string | null {
  return REGION_BY_UF[uf.toUpperCase()] ?? null
}

/** Estados por nome por extenso (sem acento, para casar com/sem acento). */
export const UF_BY_STATE_NAME: Array<[string, string]> = [
  ["sao paulo", "SP"],
  ["rio de janeiro", "RJ"],
  ["minas gerais", "MG"],
  ["espirito santo", "ES"],
  ["parana", "PR"],
  ["rio grande do sul", "RS"],
  ["santa catarina", "SC"],
  ["bahia", "BA"],
  ["pernambuco", "PE"],
  ["ceara", "CE"],
  ["paraiba", "PB"],
  ["rio grande do norte", "RN"],
  ["alagoas", "AL"],
  ["sergipe", "SE"],
  ["maranhao", "MA"],
  ["piaui", "PI"],
  ["goias", "GO"],
  ["distrito federal", "DF"],
  ["mato grosso do sul", "MS"],
  ["mato grosso", "MT"],
  ["tocantins", "TO"],
  ["amazonas", "AM"],
  ["amapa", "AP"],
  ["rondonia", "RO"],
  ["roraima", "RR"],
  ["acre", "AC"],
]

/** Cidades: nome normalizado (sem acento, lowercase) → [cidade, UF]. */
export const CITY_UF: Record<string, [string, string]> = {
  // SP
  "sao paulo": ["São Paulo", "SP"],
  "santo andre": ["Santo André", "SP"],
  "sao bernardo do campo": ["São Bernardo do Campo", "SP"],
  "sao caetano do sul": ["São Caetano do Sul", "SP"],
  diadema: ["Diadema", "SP"],
  maua: ["Mauá", "SP"],
  "rio grande da serra": ["Rio Grande da Serra", "SP"],
  rucutu: ["Rucutu", "SP"],
  scs: ["São Caetano do Sul", "SP"],
  guarulhos: ["Guarulhos", "SP"],
  osasco: ["Osasco", "SP"],
  campinas: ["Campinas", "SP"],
  jundiai: ["Jundiaí", "SP"],
  sorocaba: ["Sorocaba", "SP"],
  santos: ["Santos", "SP"],
  "sao vicente": ["São Vicente", "SP"],
  guaruja: ["Guarujá", "SP"],
  "praia grande": ["Praia Grande", "SP"],
  cubatao: ["Cubatão", "SP"],
  "mogi das cruzes": ["Mogi das Cruzes", "SP"],
  "sao jose dos campos": ["São José dos Campos", "SP"],
  taubate: ["Taubaté", "SP"],
  "ribeirao preto": ["Ribeirão Preto", "SP"],
  barueri: ["Barueri", "SP"],
  carapicuiba: ["Carapicuíba", "SP"],
  itapevi: ["Itapevi", "SP"],
  cotia: ["Cotia", "SP"],
  "taboao da serra": ["Taboão da Serra", "SP"],
  jandira: ["Jandira", "SP"],
  embu: ["Embu das Artes", "SP"],
  "embu das artes": ["Embu das Artes", "SP"],
  itupeva: ["Itupeva", "SP"],
  cabreuva: ["Cabreúva", "SP"],
  "campo limpo paulista": ["Campo Limpo Paulista", "SP"],
  votorantim: ["Votorantim", "SP"],
  jacarei: ["Jacareí", "SP"],
  pindamonhangaba: ["Pindamonhangaba", "SP"],
  itapira: ["Itapira", "SP"],
  "mogi guacu": ["Mogi Guaçu", "SP"],
  limeira: ["Limeira", "SP"],
  piracicaba: ["Piracicaba", "SP"],
  americana: ["Americana", "SP"],
  "santa barbara d oeste": ["Santa Bárbara d'Oeste", "SP"],
  "nova odessa": ["Nova Odessa", "SP"],
  sumare: ["Sumaré", "SP"],
  hortolandia: ["Hortolândia", "SP"],
  indaiatuba: ["Indaiatuba", "SP"],
  itu: ["Itu", "SP"],
  "campinas sp": ["Campinas", "SP"],
  "varzea paulista": ["Várzea Paulista", "SP"],
  "francisco morato": ["Francisco Morato", "SP"],
  "franco da rocha": ["Franco da Rocha", "SP"],
  caieiras: ["Caieiras", "SP"],
  cajamar: ["Cajamar", "SP"],
  araras: ["Araras", "SP"],
  "rio claro": ["Rio Claro", "SP"],
  botucatu: ["Botucatu", "SP"],
  araraquara: ["Araraquara", "SP"],
  "sao carlos": ["São Carlos", "SP"],
  jau: ["Jaú", "SP"],
  bauru: ["Bauru", "SP"],
  "presidente prudente": ["Presidente Prudente", "SP"],
  marilia: ["Marília", "SP"],
  assisi: ["Assis", "SP"],
  ourinhos: ["Ourinhos", "SP"],
  avare: ["Avaré", "SP"],
  itapeva: ["Itapeva", "SP"],
  itapetininga: ["Itapetininga", "SP"],
  tatui: ["Tatuí", "SP"],
  guaratingueta: ["Guaratinguetá", "SP"],
  lorena: ["Lorena", "SP"],
  caraguatatuba: ["Caraguatatuba", "SP"],
  "sao sebastiao": ["São Sebastião", "SP"],
  ubatuba: ["Ubatuba", "SP"],
  ilhabela: ["Ilhabela", "SP"],
  // RJ
  "rio de janeiro": ["Rio de Janeiro", "RJ"],
  niteroi: ["Niterói", "RJ"],
  "nova iguacu": ["Nova Iguaçu", "RJ"],
  "duque de caxias": ["Duque de Caxias", "RJ"],
  "sao goncalo": ["São Gonçalo", "RJ"],
  "campos dos goytacazes": ["Campos dos Goytacazes", "RJ"],
  petropolis: ["Petrópolis", "RJ"],
  "volta redonda": ["Volta Redonda", "RJ"],
  "barra mansa": ["Barra Mansa", "RJ"],
  itaborai: ["Itaboraí", "RJ"],
  mesquita: ["Mesquita", "RJ"],
  "belford roxo": ["Belford Roxo", "RJ"],
  queimados: ["Queimados", "RJ"],
  angra: ["Angra dos Reis", "RJ"],
  "angra dos reis": ["Angra dos Reis", "RJ"],
  macae: ["Macaé", "RJ"],
  "cabos frios": ["Cabo Frio", "RJ"],
  "arraial do cabo": ["Arraial do Cabo", "RJ"],
  resende: ["Resende", "RJ"],
  itaguai: ["Itaguaí", "RJ"],
  seropedica: ["Seropédica", "RJ"],
  japeri: ["Japeri", "RJ"],
  nilopolis: ["Nilópolis", "RJ"],
  "sao joao de meriti": ["São João de Meriti", "RJ"],
  // MG
  "belo horizonte": ["Belo Horizonte", "MG"],
  uberlandia: ["Uberlândia", "MG"],
  "juiz de fora": ["Juiz de Fora", "MG"],
  contagem: ["Contagem", "MG"],
  betim: ["Betim", "MG"],
  uberaba: ["Uberaba", "MG"],
  "montes claros": ["Montes Claros", "MG"],
  divinopolis: ["Divópolis", "MG"],
  "gov valadares": ["Governador Valadares", "MG"],
  "governador valadares": ["Governador Valadares", "MG"],
  ipatinga: ["Ipatinga", "MG"],
  "sete lagoas": ["Sete Lagoas", "MG"],
  "pocos de caldas": ["Poços de Caldas", "MG"],
  varginha: ["Varginha", "MG"],
  "pouso alegre": ["Pouso Alegre", "MG"],
  barbacena: ["Barbacena", "MG"],
  sabara: ["Sabará", "MG"],
  "santa luzia": ["Santa Luzia", "MG"],
  // ES
  vitoria: ["Vitória", "ES"],
  "vila velha": ["Vila Velha", "ES"],
  cariacica: ["Cariacica", "ES"],
  linhares: ["Linhares", "ES"],
  colatina: ["Colatina", "ES"],
  "sao mateus": ["São Mateus", "ES"],
  aracruz: ["Aracruz", "ES"],
  // PR
  curitiba: ["Curitiba", "PR"],
  londrina: ["Londrina", "PR"],
  maringa: ["Maringá", "PR"],
  "ponta grossa": ["Ponta Grossa", "PR"],
  cascavel: ["Cascavel", "PR"],
  "sao jose dos pinhais": ["São José dos Pinhais", "PR"],
  "foz do iguacu": ["Foz do Iguaçu", "PR"],
  paranagua: ["Paranaguá", "PR"],
  toledo: ["Toledo", "PR"],
  colombo: ["Colombo", "PR"],
  // SC
  florianopolis: ["Florianópolis", "SC"],
  joinville: ["Joinville", "SC"],
  blumenau: ["Blumenau", "SC"],
  chapeco: ["Chapecó", "SC"],
  criciuma: ["Criciúma", "SC"],
  itajai: ["Itajaí", "SC"],
  "balneario camboriu": ["Balneário Camboriú", "SC"],
  camboriu: ["Camboriú", "SC"],
  "jaragua do sul": ["Jaraguá do Sul", "SC"],
  brusque: ["Brusque", "SC"],
  laguna: ["Laguna", "SC"],
  // RS
  "porto alegre": ["Porto Alegre", "RS"],
  "caxias do sul": ["Caxias do Sul", "RS"],
  pelotas: ["Pelotas", "RS"],
  canoas: ["Canoas", "RS"],
  "santa maria": ["Santa Maria", "RS"],
  gravatai: ["Gravataí", "RS"],
  "venancio aires": ["Venâncio Aires", "RS"],
  "rio grande": ["Rio Grande", "RS"],
  "passo fundo": ["Passo Fundo", "RS"],
  "novo hamburgo": ["Novo Hamburgo", "RS"],
  "sao leopoldo": ["São Leopoldo", "RS"],
  "sapucaia do sul": ["Sapucaia do Sul", "RS"],
  bage: ["Bagé", "RS"],
  uruguaiana: ["Uruguaiana", "RS"],
  // BA
  salvador: ["Salvador", "BA"],
  "feira de santana": ["Feira de Santana", "BA"],
  "vitoria da conquista": ["Vitória da Conquista", "BA"],
  itabuna: ["Itabuna", "BA"],
  ilheus: ["Ilhéus", "BA"],
  juazeiro: ["Juazeiro", "BA"],
  "paulo afonso": ["Paulo Afonso", "BA"],
  camacari: ["Camaçari", "BA"],
  barreiras: ["Barreiras", "BA"],
  "porto seguro": ["Porto Seguro", "BA"],
  alagoinhas: ["Alagoinhas", "BA"],
  // PE
  recife: ["Recife", "PE"],
  "jaboatao dos guararapes": ["Jaboatão dos Guararapes", "PE"],
  jaboatao: ["Jaboatão dos Guararapes", "PE"],
  olinda: ["Olinda", "PE"],
  caruaru: ["Caruaru", "PE"],
  petrolina: ["Petrolina", "PE"],
  paulista: ["Paulista", "PE"],
  cabos: ["Cabo de Santo Agostinho", "PE"],
  garanhuns: ["Garanhuns", "PE"],
  "vitoria de santo antao": ["Vitória de Santo Antão", "PE"],
  // CE
  fortaleza: ["Fortaleza", "CE"],
  "juazeiro do norte": ["Juazeiro do Norte", "CE"],
  sobral: ["Sobral", "CE"],
  caucaia: ["Caucaia", "CE"],
  itapipoca: ["Itapipoca", "CE"],
  quixada: ["Quixadá", "CE"],
  // PB
  "joao pessoa": ["João Pessoa", "PB"],
  "campina grande": ["Campina Grande", "PB"],
  "santa rita": ["Santa Rita", "PB"],
  patos: ["Patos", "PB"],
  // RN
  natal: ["Natal", "RN"],
  mossoro: ["Mossoró", "RN"],
  parnamirim: ["Parnamirim", "RN"],
  "sao goncalo do amarante": ["São Gonçalo do Amarante", "RN"],
  // AL
  maceio: ["Maceió", "AL"],
  arapiraca: ["Arapiraca", "AL"],
  // SE
  aracaju: ["Aracaju", "SE"],
  lagarto: ["Lagarto", "SE"],
  // PI
  teresina: ["Teresina", "PI"],
  parnaiba: ["Parnaíba", "PI"],
  // MA
  "sao luis": ["São Luís", "MA"],
  imperatriz: ["Imperatriz", "MA"],
  // GO
  goiania: ["Goiânia", "GO"],
  "aparecida de goiania": ["Aparecida de Goiânia", "GO"],
  anapolis: ["Anápolis", "GO"],
  "rio verde": ["Rio Verde", "GO"],
  catalao: ["Catalão", "GO"],
  jatai: ["Jataí", "GO"],
  // MT
  cuiaba: ["Cuiabá", "MT"],
  "varzea grande": ["Várzea Grande", "MT"],
  rondonopolis: ["Rondonópolis", "MT"],
  sinop: ["Sinop", "MT"],
  // MS
  "campo grande": ["Campo Grande", "MS"],
  dourados: ["Dourados", "MS"],
  "tres lagoas": ["Três Lagoas", "MS"],
  corumba: ["Corumbá", "MS"],
  // DF
  brasilia: ["Brasília", "DF"],
  taguatinga: ["Taguatinga", "DF"],
  ceilandia: ["Ceilândia", "DF"],
  planaltina: ["Planaltina", "DF"],
  // PA
  belem: ["Belém", "PA"],
  ananindeua: ["Ananindeua", "PA"],
  santarem: ["Santarém", "PA"],
  maraba: ["Marabá", "PA"],
  // AM
  manaus: ["Manaus", "AM"],
  parintins: ["Parintins", "AM"],
  // AP
  macapa: ["Macapá", "AP"],
  // RO
  "porto velho": ["Porto Velho", "RO"],
  "ji parana": ["Ji-Paraná", "RO"],
  // RR
  "boa vista": ["Boa Vista", "RR"],
  // AC
  "rio branco": ["Rio Branco", "AC"],
  // TO
  araguaina: ["Araguaína", "TO"],
}

/** Apelidos regionais conhecidos → estado(s) e rótulo de região (quando o
 * apelido aponta para UM estado, ele também vira valor da faceta Região). */
interface RegionalAliasInfo {
  ufs: string[]
  regionLabel?: string
}

const REGIONAL_ALIASES: Record<string, RegionalAliasInfo> = {
  "baixada santista": { ufs: ["SP"], regionLabel: "Baixada Santista" },
  "grande abc": { ufs: ["SP"], regionLabel: "Grande ABC" },
  "abc paulista": { ufs: ["SP"], regionLabel: "Grande ABC" },
  "vale do paraiba": { ufs: ["SP"], regionLabel: "Vale do Paraíba" },
  "interior paulista": { ufs: ["SP"], regionLabel: "Interior Paulista" },
  "interior de sao paulo": { ufs: ["SP"], regionLabel: "Interior Paulista" },
  "capital paulista": { ufs: ["SP"], regionLabel: "Capital (SP)" },
  "capital de sao paulo": { ufs: ["SP"], regionLabel: "Capital (SP)" },
  "grande sao paulo": { ufs: ["SP"], regionLabel: "Grande São Paulo" },
  "litoral paulista": { ufs: ["SP"], regionLabel: "Litoral Paulista" },
  "zona leste de sao paulo": {
    ufs: ["SP"],
    regionLabel: "São Paulo - Zona Leste",
  },
  "zona sul de sao paulo": {
    ufs: ["SP"],
    regionLabel: "São Paulo - Zona Sul",
  },
  "zona norte de sao paulo": {
    ufs: ["SP"],
    regionLabel: "São Paulo - Zona Norte",
  },
  "zona oeste de sao paulo": {
    ufs: ["SP"],
    regionLabel: "São Paulo - Zona Oeste",
  },
  "grande curitiba": { ufs: ["PR"], regionLabel: "Grande Curitiba" },
  "vale do rio dos sinos": { ufs: ["RS"], regionLabel: "Vale dos Sinos" },
  sertao: { ufs: ["PE", "BA", "CE", "PB", "RN", "AL", "SE", "PI", "MG"] },
  agreste: { ufs: ["PE", "PB", "RN", "AL", "SE", "BA"] },
  "zona da mata": { ufs: ["PE", "MG", "AL"] },
  "sao francisco": { ufs: ["PE", "BA", "AL", "SE"] },
}

const DE_ACCENT = (s: string): string =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")

export function normalizeLocationText(text: string): string {
  return DE_ACCENT(text.toLowerCase()).replace(/\s+/g, " ").trim()
}

function ufFromAbbr(normalizedText: string): string | null {
  for (const [uf, re] of UF_SIGLA_PATTERNS) {
    if (re.test(normalizedText)) return uf
  }
  return null
}

function ufFromStateName(normalizedText: string): string | null {
  // Palavra inteira: "para" (preposição) NUNCA vira Pará — por isso "para"
  // saiu da lista; nomes de estado só valem como termo isolado.
  for (const [name, uf] of UF_BY_STATE_NAME) {
    if (tokenRegex(name).test(normalizedText)) return uf
  }
  return null
}

// formatter-proof: o formatter da plataforma achata literais de tipo inline e
// remove o separador entre membros (quebrou o bundle do ingest-news em
// 0.0.1452) — retorno tipado como interface nomeada multilinha, nunca inline.
interface CityUfHit {
  city: string
  uf: string
}

function cityFromName(normalizedText: string): CityUfHit | null {
  for (const [key, [city, uf]] of Object.entries(CITY_UF)) {
    // Fronteira por palavra: o nome da cidade deve aparecer como termo
    // isolado (não como substring de outra palavra).
    if (tokenRegex(key).test(normalizedText)) return { city, uf }
  }
  return null
}

/**
 * Extrai a localização evidenciada no texto. Prioridade: cidade citada com
 * > estado citado > região/apelido regional. Só grava o que o TEXTO menciona.
 * `regionHint` restringe o escopo (ex.: classificador já achou uma região
 * editorial como "Brasil" — nesse caso só cidades/estados específicos valem).
 */
export function extractLocation(
  text: string,
  regionHint?: string | null,
): BrLocation {
  const t = normalizeLocationText(text)
  if (!t) return { state: null, region: null, city: null }

  const cityHit = cityFromName(t)
  const stateFromName = ufFromStateName(t)
  const stateFromAbbr = ufFromAbbr(t)

  let state: string | null = null
  let city: string | null = null

  if (cityHit) {
    city = cityHit.city
    state = cityHit.uf
    // Confirmação cruzada: se o texto citou outro estado por extenso/sigla,
    // priorizamos o estado nomeado explicitamente quando bate com a cidade;
    // se discorda, mantém o estado da cidade (mais específico).
    const explicitState = stateFromName ?? stateFromAbbr
    if (explicitState && explicitState === cityHit.uf) state = explicitState
  } else {
    state = stateFromName ?? stateFromAbbr
  }

  let regionAlias: string | null = null
  if (!state && !city) {
    // Apelido regional: só aceitamos quando aponta para UM estado.
    for (const [alias, info] of Object.entries(REGIONAL_ALIASES)) {
      if (tokenRegex(alias).test(t)) {
        if (info.ufs.length === 1) {
          state = info.ufs[0]
          regionAlias = info.regionLabel ?? null
        } else if (regionHint && REGION_BY_UF[regionHint]) {
          // Região editorial conhecida desambigua multiestado: ex. "Sertão"
          // + região "Nordeste" → não sabemos o estado, então não grava UF.
          const filtered = info.ufs.filter(
            (uf) => REGION_BY_UF[uf] === regionHint,
          )
          if (filtered.length === 1) state = filtered[0]
        }
        break
      }
    }
  }

  const region = regionAlias ?? (state ? (REGION_BY_UF[state] ?? null) : null)

  // regionHint do classificador ("Brasil"/"Global") NUNCA vira região
  // geográfica (Sudeste/Sul/…): o estado, quando citado, define a região.
  return { state, region, city }
}
