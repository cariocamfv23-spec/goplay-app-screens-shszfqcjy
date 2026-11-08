/**
 * CENA DO PÔSTER CINEMATOGRÁFICO DOUBLE EXPOSURE (GoPlay Birthday Experience)
 *
 * ESTRUTURA DE 3 CAMADAS (Etapa 1):
 *
 * - CAMADA A: FUNDO CINEMATOGRÁFICO POR MODALIDADE
 *   Quando a arte real da modalidade estiver disponível (`artImageSrc`), ela é
 *   renderizada em tela cheia (object-cover) com profundidade cinematográfica,
 *   ficando visível acima, abaixo e nas laterais do painel central.
 *   Enquanto as artes finais do usuário não chegarem (REGRA DE HONESTIDADE: artes
 *   pendentes de entrega), a cena renderiza o FUNDO PROVISÓRIO CINEMATOGRÁFICO
 *   em gradiente Roxo Serenity profundo + auras douradas/roxas + brasas sutis,
 *   SEM tentar carregar arquivos 404 e SEM quebrar nada.
 *   NOTA: A foto pessoal do atleta DEIXA de ser usada como fundo/marca-d'água,
 *   sendo reservada exclusivamente para o avatar circular no painel central.
 *
 * - CAMADA B: ISOLAMENTO VISUAL TOTAL DO PERFIL
 *   Montada dentro do DialogPortal (irmã do overlay z-50 do Radix, no document.body),
 *   em z-55, com FUNDO 100% OPACO próprio. Garante que NENHUM elemento do perfil
 *   (Editar Capa, Compartilhar, textos, botões, capa) vaze ou apareça por trás.
 *
 * - CAMADA C: PAINEL DE ANIVERSÁRIO
 *   Renderizado em primeiro plano (z-60) sobre esta cena pelo componente pai
 *   `BirthdayCelebration.tsx`.
 */

import { useState } from "react"

/**
 * Brasas/partículas de luz cinematográficas — posições fixas
 * (determinísticas, zero custo em runtime), apenas transform/opacity.
 */
const POSTER_EMBERS = [
  { left: "10%", top: "12%", size: 3, delay: 0, duration: 8 },
  { left: "84%", top: "9%", size: 2.5, delay: 1.4, duration: 9 },
  { left: "22%", top: "34%", size: 2, delay: 2.6, duration: 7.5 },
  { left: "74%", top: "38%", size: 3.5, delay: 0.8, duration: 8.5 },
  { left: "6%", top: "70%", size: 2, delay: 3.4, duration: 9.5 },
  { left: "90%", top: "58%", size: 2, delay: 2, duration: 7 },
  { left: "48%", top: "6%", size: 2.5, delay: 4.2, duration: 10 },
  { left: "32%", top: "84%", size: 1.5, delay: 5, duration: 8 },
  { left: "66%", top: "88%", size: 2, delay: 3, duration: 8.8 },
]

export interface BirthdayPosterSceneProps {
  /** Fotografia original do perfil do próprio atleta aniversariante */
  avatarUrl?: string | null
  userName?: string
  sport?: string | null
  motionClass: string
}

export function BirthdayPosterScene({
  avatarUrl,
  userName,
  sport,
  motionClass,
}: BirthdayPosterSceneProps) {
  const [imageError, setImageError] = useState(false)
  const hasPhoto = Boolean(avatarUrl && !imageError)

  return (
    <div
      className={`fixed inset-0 w-screen h-screen overflow-hidden ${motionClass}`}
      aria-hidden="true"
      style={{ zIndex: 55 }}
      data-testid="birthday-poster-scene"
      data-has-photo={hasPhoto ? "true" : "false"}
    >
      {/* ====================================================================
          CAMADA B — ISOLAMENTO VISUAL TOTAL (100% OPACO):
          Cobre absolutamente 100vw x 100vh e bloqueia eventos por baixo.
          Impede qualquer vazamento visual do perfil (capa, botões, bio, header).
          ==================================================================== */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          backgroundColor: "#0d0520",
          background:
            "linear-gradient(180deg, #0d0520 0%, #160a33 26%, #220b4a 60%, #0d0520 100%)",
        }}
      />

      {/* ====================================================================
          CAMADA A — FOTOGRAFIA ORIGINAL DO ATLETA CALIBRADA COM NITIDEZ FACIAL:
          Foto do próprio atleta em tela cheia com ponto focal centralizado no
          rosto/topo (object-[center_20%]), escala cinematográfica otimizada
          para que a face fique amplamente visível, nítida e reconhecível acima,
          abaixo e nas laterais do painel central.
          Opacidade (~0.72) e filtros de nitidez calibrados para que os traços
          do rosto do atleta não fiquem afogados em sombras ou borrões roxos.
          ==================================================================== */}
      {hasPhoto && avatarUrl ? (
        <div className="absolute inset-0 overflow-hidden flex items-center justify-center">
          {/* Container em tela cheia (100vw x 100vh) com máscara suave apenas nas bordas extremas */}
          <div
            className="relative w-full h-full flex items-center justify-center pointer-events-none"
            style={{
              maskImage:
                "radial-gradient(ellipse at 50% 32%, rgba(0,0,0,1) 68%, rgba(0,0,0,0.92) 85%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at 50% 32%, rgba(0,0,0,1) 68%, rgba(0,0,0,0.92) 85%, transparent 100%)",
            }}
          >
            <img
              src={avatarUrl}
              alt={userName || ""}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover object-[center_22%] sm:object-[center_20%] bday-watermark-photo"
              style={{
                filter: "brightness(0.92) contrast(1.14) saturate(1.05)",
                opacity: 0.72,
              }}
            />
          </div>

          {/* Tonalização suave em Roxo Serenity nas bordas e base, mantendo o rosto (área central-superior) livre e nítido */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 28%, transparent 22%, rgba(46,16,101,0.22) 58%, rgba(13,5,32,0.82) 100%)",
            }}
          />

          {/* Gradiente vertical suave para harmonizar com a base e o topo sem escurecer os olhos/face */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(13,5,32,0.32) 0%, transparent 20%, transparent 48%, rgba(13,5,32,0.72) 100%)",
            }}
          />

          {/* Vinheta perimetral suave nas extremidades da tela */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 40%, transparent 50%, rgba(13,5,32,0.45) 80%, rgba(13,5,32,0.85) 100%)",
            }}
          />
        </div>
      ) : (
        /* ==================================================================
           FALLBACK ELEGANTE (quando o atleta não possui fotografia):
           Atmosfera esportiva neutra GoPlay com iluminação de estádio / tatame,
           sem carregar fotos genéricas ou imagens fictícias.
           ================================================================== */
        <div className="absolute inset-0">
          {/* Glows volumétricos que simulam iluminação de arena/estádio */}
          <div
            className="absolute left-1/2 top-[10%] h-[55%] w-[90%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 35%, rgba(250,204,21,0.22) 0%, rgba(124,58,237,0.22) 48%, transparent 74%)",
              filter: "blur(44px)",
            }}
          />
          <div
            className="absolute left-1/2 top-[32%] h-[60%] w-[115%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 40%, rgba(168,85,247,0.18) 0%, rgba(124,58,237,0.16) 46%, transparent 75%)",
              filter: "blur(52px)",
              animationDelay: "2.4s",
            }}
          />

          {/* Fumaça e energia na base (remetendo ao campo/tatame/arena) */}
          <div
            className="absolute left-1/2 bottom-0 h-[45%] w-[140%] -translate-x-1/2 bday-poster-smoke pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 80%, rgba(124,58,237,0.38) 0%, rgba(46,16,101,0.32) 45%, transparent 75%)",
              filter: "blur(40px)",
              mixBlendMode: "screen",
            }}
          />

          {/* Contraluz dourado suave no topo */}
          <div
            className="absolute left-1/2 top-0 h-[35%] w-[85%] -translate-x-1/2 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, rgba(250,204,21,0.24) 0%, rgba(253,230,138,0.1) 40%, transparent 75%)",
              mixBlendMode: "screen",
            }}
          />
        </div>
      )}

      {/* Partículas e brasas de luz discretas (comuns a qualquer modalidade) */}
      {POSTER_EMBERS.map((ember, i) => (
        <span
          key={`ember-${i}`}
          className="absolute rounded-full bday-watermark-mote"
          style={{
            left: ember.left,
            top: ember.top,
            width: ember.size,
            height: ember.size,
            background:
              i % 2 === 0 ? "rgba(253,230,138,0.95)" : "rgba(255,255,255,0.9)",
            boxShadow: "0 0 8px rgba(250,204,21,0.8)",
            animationDelay: `${ember.delay}s`,
            animationDuration: `${ember.duration}s`,
          }}
        />
      ))}

      {/* Vinheta periférica: garante contraste nas bordas da tela */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(10,4,24,0.4) 75%, rgba(10,4,24,0.78) 100%)",
        }}
      />
    </div>
  )
}
