/**
 * CENA DO PÔSTER (Double Exposure) — extraída de BirthdayCelebration.tsx.
 *
 * Camada de TELA CHEIA com FUNDO OPAQUE PRÓPRIO, montada DENTRO do
 * DialogPortal (irmã do overlay z-50 do Radix, no document.body), acima do
 * overlay (z-55) e abaixo do painel (z-60). Garante que NADA do perfil
 * apareça por trás: a única coisa fora da notificação é a composição
 * artística, no estilo dos pôsteres de referência:
 *   1. fundo cinematográfico roxo Serenity profundo, 100% opaco;
 *   2. retrato do PRÓPRIO usuário (user.avatar) cobrindo o viewport em
 *      blend natural, dissolvendo nas bordas via máscara suave;
 *   3. fumaça roxa Serenity derretendo a metade inferior (double exposure);
 *   4. ROSTO AMPLIADO em destaque (crop do terço superior + scale 1.5),
 *      nítido, emergindo do fundo com contraluz dourado Soft;
 *   5. brasas/partículas de luz discretas + vinheta de profundidade.
 * Sem a foto: renderiza só o fundo cinematográfico (sem quebra).
 */

/**
 * Brasas/partículas de luz discretas do pôster — posições fixas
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

/**
 * Máscaras do pôster Double Exposure.
 * O centro (rosto e ombros do atleta) fica 100% NÍTIDO e iluminado (black 100%),
 * enquanto as bordas laterais e a base se dissolvem suavemente no fundo
 * roxo/dourado cinematográfico, criando a fusão Double Exposure esportiva.
 */
const PORTRAIT_MASK =
  "radial-gradient(ellipse 96% 88% at 50% 28%, black 55%, rgba(0,0,0,0.75) 75%, transparent 100%)"
const FACE_MASK =
  "radial-gradient(ellipse 80% 68% at 50% 30%, black 60%, rgba(0,0,0,0.8) 78%, transparent 98%)"

export function BirthdayPosterScene({
  photo,
  motionClass,
}: {
  photo?: string | null
  motionClass: string
}) {
  return (
    <div
      className={`fixed inset-0 overflow-hidden pointer-events-none ${motionClass}`}
      aria-hidden="true"
      style={{ zIndex: 55 }}
    >
      {/* 1 — Fundo 100% opaco próprio: cobre todo o perfil (zero vazamento de botões/perfil) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #110729 0%, #1a0d3d 28%, #2a0e5c 62%, #140830 100%)",
        }}
      />

      {photo && (
        <>
          {/* 2 — Retrato de corpo/busto completo: blend NATURAL (nunca screen que lava),
              com contraste cinematográfico vivo e bordas fundidas ao universo esportivo */}
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_20%] bday-poster-veil"
            style={{
              opacity: 0.95,
              maskImage: PORTRAIT_MASK,
              WebkitMaskImage: PORTRAIT_MASK,
            }}
          />

          {/* 3 — ROSTO EM DESTAQUE CINEMATOGRÁFICO (Protagonista da tela inteira):
              Scale ampliado com foco na região facial, render nítido e natural no centro
              emergindo da escuridão com contraste e nitidez de estúdio esportivo. */}
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_18%] bday-poster-face"
            style={{
              transform: "scale(1.42)",
              transformOrigin: "50% 20%",
              maskImage: FACE_MASK,
              WebkitMaskImage: FACE_MASK,
              filter: "brightness(1.12) contrast(1.15) saturate(1.05)",
            }}
          />

          {/* 4 — Contraluz dourado/âmbar direcional: contorna o topo e as laterais
              da cabeça/ombros do atleta como iluminação de estúdio esportivo */}
          <div
            className="absolute left-1/2 top-[2%] h-[42%] w-[82%] -translate-x-1/2 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 24%, rgba(250,204,21,0.28) 0%, rgba(253,230,138,0.12) 42%, transparent 74%)",
              mixBlendMode: "screen",
            }}
          />

          {/* 5 — Fumaça e energia roxa Serenity: dissolve a transição da metade inferior
              sem invadir nem apagar os olhos e o centro do rosto do atleta */}
          <div
            className="absolute left-1/2 top-[48%] h-[60%] w-[130%] bday-poster-smoke pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(124,58,237,0.45) 0%, rgba(46,16,101,0.3) 50%, transparent 75%)",
              filter: "blur(40px)",
              mixBlendMode: "screen",
            }}
          />
          <div
            className="absolute left-1/3 top-[62%] h-[52%] w-[110%] bday-poster-smoke-2 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(168,85,247,0.32) 0%, rgba(46,16,101,0.2) 55%, transparent 78%)",
              filter: "blur(48px)",
              mixBlendMode: "screen",
            }}
          />
        </>
      )}

      {/* 6 — Auras cinematográficas direcionais (Dourado Soft + Roxo Serenity) */}
      <div
        className="absolute left-1/2 top-[5%] h-[48%] w-[84%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 38%, rgba(250,204,21,0.22) 0%, rgba(124,58,237,0.18) 48%, transparent 74%)",
          filter: "blur(32px)",
        }}
      />
      <div
        className="absolute left-1/2 top-[24%] h-[58%] w-[108%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 36%, rgba(168,85,247,0.16) 0%, rgba(124,58,237,0.12) 46%, transparent 72%)",
          filter: "blur(40px)",
          animationDelay: "2.4s",
        }}
      />

      {/* 7 — Partículas e brasas de luz discretas */}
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

      {/* 8 — Vinheta de profundidade escura: leve nos cantos superiores e suave no centro,
          dando foco ao modal sem ofuscar o rosto do pôster */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, transparent 35%, rgba(15,7,35,0.35) 70%, rgba(15,7,35,0.7) 100%)",
        }}
      />
    </div>
  )
}
