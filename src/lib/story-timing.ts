/**
 * story-timing.ts
 *
 * Regras oficiais GoPlay para cálculo de tempo de exibição de Stories:
 * - FOTOGRAFIAS:
 *   - Base: 10 segundos (10.000 ms)
 *   - Com legenda: incrementa suavemente conforme o tamanho da legenda
 *     até no MÁXIMO 15 segundos (15.000 ms).
 *   - Nunca encerra antes de 10 segundos.
 * - VÍDEOS:
 *   - A duração é determinada pelo término REAL do vídeo (evento 'ended').
 *   - Para fins de exibição estimada na barra caso duration seja conhecida,
 *     usa video.duration; se ainda não carregada, mantém barra pausada até 'loadedmetadata'.
 */

export const STORY_PHOTO_MIN_DURATION_MS = 10000 // 10s padrão
export const STORY_PHOTO_MAX_DURATION_MS = 15000 // 15s máximo com legenda longa
export const STORY_PORTAL_OPENING_DURATION_MS = 4500 // 4.5s de efeito cinematográfico Portal Opening 2.0 (4 a 5s)

/**
 * Calcula a duração ideal em milissegundos para um Story do tipo imagem baseado na legenda.
 * - Sem legenda ou legenda vazia: exatamente 10.000 ms (10s).
 * - Legenda curta (< 40 caracteres): 10.000 ms.
 * - Legenda média (ex: 80 caracteres): ~12.000 ms.
 * - Legenda longa (>= 140 caracteres): atinge o teto de 15.000 ms (15s).
 */
export function calculateStoryPhotoDurationMs(caption?: string | null): number {
  if (!caption || !caption.trim()) {
    return STORY_PHOTO_MIN_DURATION_MS
  }

  const length = caption.trim().length
  if (length <= 30) {
    return STORY_PHOTO_MIN_DURATION_MS
  }

  // Entre 30 e 150 caracteres: escala linearmente de 10.000 ms até 15.000 ms
  // delta max = 5000ms. length 150 = +5000ms.
  const extraChars = Math.min(Math.max(length - 30, 0), 120)
  const additionalMs = Math.round(
    (extraChars / 120) *
      (STORY_PHOTO_MAX_DURATION_MS - STORY_PHOTO_MIN_DURATION_MS),
  )

  const total = STORY_PHOTO_MIN_DURATION_MS + additionalMs
  return Math.min(
    Math.max(total, STORY_PHOTO_MIN_DURATION_MS),
    STORY_PHOTO_MAX_DURATION_MS,
  )
}
