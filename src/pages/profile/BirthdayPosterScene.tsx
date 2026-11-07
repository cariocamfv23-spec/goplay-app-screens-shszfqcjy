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
 * Máscaras do pôster Double Exposure. Generosas no interior: o rosto
 * permanece NÍTIDO e identificável; só as bordas se dissolvem em luz.
 */
const PORTRAIT_MASK =
  "radial-gradient(ellipse 92% 82% at 50% 32%, black 42%, rgba(0,0,0,0.6) 66%, transparent 95%)"
const FACE_MASK =
  "radial-gradient(ellipse 72% 58% at 50% 42%, black 50%, rgba(0,0,0,0.72) 70%, transparent 92%)"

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
      {/* 1 — fundo opaco próprio: cobre 100% do perfil atrás */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #150a33 0%, #1e1145 34%, #2e1065 68%, #170a38 100%)",
        }}
      />

      {photo && (
        <>
          {/* 2 — retrato amplo da foto do usuário: blend NATURAL (sem screen,
              que apagava a foto contra o overlay escuro), bordas dissolvendo
              na máscara elíptica até revelar o gradiente roxo. */}
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_25%] bday-poster-veil"
            style={{
              opacity: 0.9,
              maskImage: PORTRAIT_MASK,
              WebkitMaskImage: PORTRAIT_MASK,
            }}
          />

          {/* 3 — fumaça roxa Serenity: derrete a metade inferior do retrato
              na cor do fundo (efeito double exposure dos pôsteres). */}
          <div
            className="absolute left-1/2 top-[44%] h-[74%] w-[140%] bday-poster-smoke pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 55%, rgba(124,58,237,0.55), rgba(46,16,101,0.4) 55%, transparent 78%)",
              filter: "blur(44px)",
              mixBlendMode: "screen",
            }}
          />
          <div
            className="absolute left-1/3 top-[64%] h-[60%] w-[120%] bday-poster-smoke-2 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(168,85,247,0.4), rgba(46,16,101,0.3) 58%, transparent 80%)",
              filter: "blur(52px)",
              mixBlendMode: "screen",
            }}
          />

          {/* 4 — ROSTO AMPLIADO (protagonista do pôster): mesma URL (cache),
              crop do terço superior (enquadramento seguro p/ selfie, foto
              esportiva e corpo inteiro) + zoom 1.5 com origem no topo.
              Blend natural e máscara generosa: rosto NÍTIDO, identificável. */}
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_15%] bday-poster-face"
            style={{
              transform: "scale(1.5)",
              transformOrigin: "50% 22%",
              maskImage: FACE_MASK,
              WebkitMaskImage: FACE_MASK,
              filter: "brightness(1.06) contrast(1.06) saturate(0.9)",
            }}
          />

          {/* 5 — contraluz dourado Soft sobre a região do rosto: faz o rosto
              EMERGIR do fundo escuro (iluminação de pôster). */}
          <div
            className="absolute left-1/2 top-[6%] h-[48%] w-[84%] -translate-x-1/2 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at 50% 30%, rgba(250,204,21,0.22), rgba(253,230,138,0.08) 46%, transparent 72%)",
              mixBlendMode: "soft-light",
            }}
          />
        </>
      )}

      {/* 6 — aura cinematográfica dupla (Dourado Soft + Roxo Serenity) */}
      <div
        className="absolute left-1/2 top-[8%] h-[52%] w-[86%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(250,204,21,0.2), rgba(124,58,237,0.16) 52%, transparent 76%)",
          filter: "blur(30px)",
        }}
      />
      <div
        className="absolute left-1/2 top-[26%] h-[64%] w-[112%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 38%, rgba(168,85,247,0.14), rgba(124,58,237,0.1) 48%, transparent 72%)",
          filter: "blur(38px)",
          animationDelay: "2.4s",
        }}
      />

      {/* 7 — brasas/partículas de luz discretas */}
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
              i % 2 === 0 ? "rgba(253,230,138,0.9)" : "rgba(255,255,255,0.85)",
            boxShadow: "0 0 6px rgba(250,204,21,0.7)",
            animationDelay: `${ember.delay}s`,
            animationDuration: `${ember.duration}s`,
          }}
        />
      ))}

      {/* 8 — vinheta de profundidade: leve no topo, mais densa na base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(21,10,51,0.18) 0%, rgba(30,17,69,0.1) 40%, rgba(21,10,51,0.52) 100%)",
        }}
      />
    </div>
  )
}
