import {
  calculateStoryPhotoDurationMs,
  STORY_PHOTO_MIN_DURATION_MS,
  STORY_PHOTO_MAX_DURATION_MS,
  STORY_PORTAL_OPENING_DURATION_MS,
} from "@/lib/story-timing"
import { resolveRingSportArt } from "@/components/profile/ring-sport-family"

export interface StoryTimingAcceptanceResult {
  name: string
  passed: boolean
  details: string
}

export function runStoryTimingAndPortalAcceptanceTests(): {
  allPassed: boolean
  results: StoryTimingAcceptanceResult[]
} {
  const results: StoryTimingAcceptanceResult[] = []

  // 1. Foto sem legenda tem exatamente 10.000 ms (10 segundos)
  const dNoCaption = calculateStoryPhotoDurationMs()
  const dEmptyCaption = calculateStoryPhotoDurationMs("")
  const p1 =
    dNoCaption === STORY_PHOTO_MIN_DURATION_MS &&
    dEmptyCaption === STORY_PHOTO_MIN_DURATION_MS
  results.push({
    name: "Foto sem legenda = exatamente 10.000 ms (10s)",
    passed: p1,
    details: `Sem legenda: ${dNoCaption}ms, Legenda vazia: ${dEmptyCaption}ms (esperado ${STORY_PHOTO_MIN_DURATION_MS}ms)`,
  })

  // 2. Foto com legenda curta (<= 30 chars) mantém 10.000 ms
  const dShortCaption = calculateStoryPhotoDurationMs("Treino leve de hoje! 🏃")
  const p2 = dShortCaption === 10000
  results.push({
    name: "Foto com legenda curta <= 30 chars = 10.000 ms",
    passed: p2,
    details: `Legenda curta: ${dShortCaption}ms`,
  })

  // 3. Foto com legenda média incrementa suavemente
  const dMediumCaption = calculateStoryPhotoDurationMs(
    "Hoje foi dia de focar na técnica de arremesso e corrida intervalada no parque.",
  )
  const p3 = dMediumCaption > 10000 && dMediumCaption < 15000
  results.push({
    name: "Foto com legenda média = tempo intermediário proporcional (>10s e <15s)",
    passed: p3,
    details: `Legenda média (${dMediumCaption}ms)`,
  })

  // 4. Foto com legenda longa atinge o teto máximo de 15.000 ms (15s) e nunca ultrapassa
  const longCaption =
    "Treino épico com toda a equipe GoPlay! Focamos em potência muscular, transição rápida, sprints nos últimos minutos e alinhamento tático com o treinador. Superação total!"
  const dLongCaption = calculateStoryPhotoDurationMs(longCaption)
  const p4 = dLongCaption === STORY_PHOTO_MAX_DURATION_MS
  results.push({
    name: "Foto com legenda longa = exatamente 15.000 ms (15s teto)",
    passed: p4,
    details: `Legenda longa (${dLongCaption}ms / max: ${STORY_PHOTO_MAX_DURATION_MS}ms)`,
  })

  // 5. Invariante: foto nunca encerra antes de 10s nem depois de 15s
  const crazyShort = calculateStoryPhotoDurationMs("A")
  const veryLong = calculateStoryPhotoDurationMs("X".repeat(500))
  const p5 =
    crazyShort >= STORY_PHOTO_MIN_DURATION_MS &&
    veryLong <= STORY_PHOTO_MAX_DURATION_MS
  results.push({
    name: "Invariante de foto: limites estritos [10.000ms, 15.000ms]",
    passed: p5,
    details: `Min: ${crazyShort}ms, Max: ${veryLong}ms`,
  })

  // 6. Duração do Portal Opening 2.0 cinematográfico = entre 4.000 ms e 5.000 ms (4.5s)
  const p6 =
    STORY_PORTAL_OPENING_DURATION_MS >= 4000 &&
    STORY_PORTAL_OPENING_DURATION_MS <= 5000
  results.push({
    name: "Duração do Portal Opening 2.0 = entre 4 e 5 segundos (4.500 ms)",
    passed: p6,
    details: `STORY_PORTAL_OPENING_DURATION_MS = ${STORY_PORTAL_OPENING_DURATION_MS}ms (esperado entre 4000ms e 5000ms)`,
  })

  // 7. Modalidade esportiva mapeia para arte ring-sport-* oficial
  const futebolArt = resolveRingSportArt("Futebol")
  const basqueteArt = resolveRingSportArt("Basquete")
  const jiujitsuArt = resolveRingSportArt("Jiu-jítsu")
  const defaultArt = resolveRingSportArt(null)
  const p7 =
    futebolArt.id === "Futebol" &&
    basqueteArt.id === "Basquete" &&
    jiujitsuArt.id === "Jiu-jítsu" &&
    defaultArt.id === "Futebol"
  results.push({
    name: "Modalidades esportivas mapeiam corretamente para a família ring-sport-*",
    passed: p7,
    details: `Futebol: ${futebolArt.id}, Basquete: ${basqueteArt.id}, Jiu-jítsu: ${jiujitsuArt.id}`,
  })

  const allPassed = results.every((r) => r.passed)
  return { allPassed, results }
}
