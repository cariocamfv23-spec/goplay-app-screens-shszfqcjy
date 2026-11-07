import { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Sparkles, PartyPopper, Trophy, Flame } from "lucide-react"
import { useT } from "@/context/LanguageContext"

/**
 * Calcula a idade real a partir da data de nascimento (YYYY-MM-DD).
 */
function computeAge(birthDate: string): number | null {
  const parts = birthDate.split("-").map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null
  const [year, month, day] = parts
  const today = new Date()
  let age = today.getFullYear() - year
  const beforeBirthday =
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  if (beforeBirthday) age -= 1
  return age
}

const CONFETTI_COLORS = [
  "#FACC15", // dourado Soft
  "#FDE68A", // dourado claro
  "#FFFFFF", // brilho branco
  "#A855F7", // roxo vibrante
  "#7C3AED", // roxo Serenity
]

/**
 * Partículas de luz discretas da double exposure — posições fixas
 * (determinísticas, zero custo em runtime), apenas transform/opacity.
 */
const WATERMARK_MOTES = [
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
 * Marca d'água artística em Double Exposure — CAMADA DE TELA CHEIA
 * independente do painel do modal (fixa no viewport, z-index abaixo do
 * painel e acima do overlay escuro), para que o rosto permaneça VISÍVEL
 * acima, nas laterais e abaixo da notificação:
 *   1. retrato amplo da MESMA foto do avatar, cobrindo o viewport,
 *      dissolve em luz pelas bordas (máscara radial + blend screen);
 *   2. rosto ampliado (crop do topo da foto via object-position), também
 *      fixo no viewport, com máscara macia — perceptível em qualquer área
 *      externa do modal, sem detecção facial (apenas enquadramento);
 *   3. aura cinematográfica Dourado Soft + Roxo Serenity;
 *   4. partículas de luz discretas;
 *   5. vinheta escura discreta (não opaca) que dá contraste ao painel.
 * Sem a foto, renderiza nada (comportamento preservado).
 */
function BirthdayWatermark({ photo }: { photo?: string | null }) {
  if (!photo) return null

  // Máscaras radiais: desvanecem bordas e corpo — dissolução de Double
  // Exposure sem recortes duros.
  const bodyMask =
    "radial-gradient(ellipse 78% 66% at 50% 34%, black 24%, rgba(0,0,0,0.35) 58%, transparent 86%)"
  const faceMask =
    "radial-gradient(ellipse 58% 48% at 50% 40%, black 20%, rgba(0,0,0,0.5) 52%, transparent 82%)"

  return (
    <div
      className="fixed inset-0 pointer-events-none bday-watermark"
      aria-hidden="true"
      style={{ zIndex: 52 }}
    >
      {/* Camada 1 — retrato amplo cobrindo a tela inteira, dissolvendo em
          luz pelas bordas: a foto sangra para além do modal. */}
      <img
        src={photo}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_28%] bday-watermark-veil"
        style={{
          mixBlendMode: "screen",
          maskImage: bodyMask,
          WebkitMaskImage: bodyMask,
        }}
      />

      {/* Camada 2 — rosto ampliado: mesma URL (cache do navegador), crop
          alto (rosto aproximadamente no terço superior da foto original),
          mesclado por máscara radial macia. Aparece acima, nas laterais e
          abaixo do painel do modal. */}
      <img
        src={photo}
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_16%] bday-watermark-face"
        style={{
          mixBlendMode: "screen",
          maskImage: faceMask,
          WebkitMaskImage: faceMask,
        }}
      />

      {/* Camada 3 — aura de luz dupla nas cores oficiais:
          dourado Soft atrás do rosto + roxo Serenity envolvendo o centro. */}
      <div
        className="absolute left-1/2 top-[8%] h-[52%] w-[86%] -translate-x-1/2 rounded-full bday-watermark-aura pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(250,204,21,0.22), rgba(124,58,237,0.18) 52%, transparent 76%)",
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

      {/* Camada 4 — partículas de luz discretas flutuando na tela toda */}
      {WATERMARK_MOTES.map((mote, i) => (
        <span
          key={`mote-${i}`}
          className="absolute rounded-full bday-watermark-mote"
          style={{
            left: mote.left,
            top: mote.top,
            width: mote.size,
            height: mote.size,
            background:
              i % 2 === 0 ? "rgba(253,230,138,0.9)" : "rgba(255,255,255,0.85)",
            boxShadow: "0 0 6px rgba(250,204,21,0.7)",
            animationDelay: `${mote.delay}s`,
            animationDuration: `${mote.duration}s`,
          }}
        />
      ))}

      {/* Camada 5 — vinheta escura discreta: escurece levemente o fundo
          para dar contraste ao painel, sem esconder o rosto. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(30,17,69,0.2) 0%, rgba(46,16,101,0.3) 45%, rgba(30,17,69,0.42) 100%)",
        }}
      />
    </div>
  )
}

export function BirthdayCelebration({
  user,
  isMe,
}: {
  user: any
  isMe: boolean
}) {
  const { t } = useT()
  const [isOpen, setIsOpen] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const query = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setPrefersReducedMotion(query.matches)
    update()
    query.addEventListener?.("change", update)
    return () => query.removeEventListener?.("change", update)
  }, [])

  useEffect(() => {
    if (!user || !isMe || !user.birthDate) return

    const today = new Date()
    const [year, month, day] = user.birthDate.split("-").map(Number)

    const isBirthday = month === today.getMonth() + 1 && day === today.getDate()

    if (isBirthday) {
      // Reabre TODAS as vezes que o usuário entra no perfil, no dia do
      // aniversário (sem dedupe diário até termos usuários reais).
      const timer = setTimeout(() => setIsOpen(true), 800)
      return () => clearTimeout(timer)
    }
  }, [user, isMe])

  // Partículas douradas + confete em cores GoPlay (geradas uma única vez)
  const particles = useMemo(() => {
    if (!isOpen) return []
    return Array.from({ length: 32 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 2.4,
      duration: 3.2 + Math.random() * 2.4,
      size: 6 + Math.random() * 8,
      drift: (Math.random() - 0.5) * 90,
      spin: Math.random() * 720 - 360,
      color:
        CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      round: Math.random() > 0.55,
    }))
  }, [isOpen])

  const emojis = useMemo(() => {
    if (!isOpen) return []
    return Array.from({ length: 10 }).map((_, i) => ({
      id: i,
      left: 6 + Math.random() * 88,
      delay: Math.random() * 3,
      duration: 3.5 + Math.random() * 2,
      char: ["🎉", "✨", "🏆", "💛", "🎊", "🥇"][Math.floor(Math.random() * 6)],
    }))
  }, [isOpen])

  const handleClose = () => {
    setIsOpen(false)
  }

  if (!isOpen) return null

  const age = user.birthDate ? computeAge(user.birthDate) : (user.age ?? null)
  const watermarkPhoto = user.avatar || null

  const motionClass = prefersReducedMotion
    ? "bday-reduced-motion"
    : "bday-animated"

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <style>{`
        /* Entrada cinematográfica: zoom + blur-in */
        .bday-animated { animation: bday-stage-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) both; }
        @keyframes bday-stage-in {
          0% { transform: scale(0.85); filter: blur(14px); opacity: 0; }
          60% { filter: blur(2px); opacity: 1; }
          100% { transform: scale(1); filter: blur(0); opacity: 1; }
        }

        /* Conteúdo em cascata */
        .bday-animated .bday-rise { animation: bday-rise-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .bday-animated .bday-rise-1 { animation-delay: 0.25s; }
        .bday-animated .bday-rise-2 { animation-delay: 0.4s; }
        .bday-animated .bday-rise-3 { animation-delay: 0.55s; }
        .bday-animated .bday-rise-4 { animation-delay: 0.7s; }
        .bday-animated .bday-rise-5 { animation-delay: 0.85s; }
        @keyframes bday-rise-in {
          0% { transform: translateY(20px) scale(0.95); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }

        /* Aurora de fundo (roxo Serenity + dourado) */
        .bday-animated .bday-aurora { animation: bday-aurora-breathe 6s ease-in-out infinite; }
        @keyframes bday-aurora-breathe {
          0%, 100% { opacity: 0.55; transform: scale(1) rotate(0deg); }
          50% { opacity: 0.9; transform: scale(1.12) rotate(6deg); }
        }

        /* Anel giratório de luz atrás do avatar */
        .bday-animated .bday-halo { animation: bday-spin 7s linear infinite; }
        @keyframes bday-spin { to { transform: rotate(360deg); } }

        /* Brilho varrendo o título */
        .bday-animated .bday-shimmer { animation: bday-sweep 2.6s ease-in-out infinite; }
        @keyframes bday-sweep {
          0% { transform: translateX(-130%) skewX(-18deg); }
          55%, 100% { transform: translateX(230%) skewX(-18deg); }
        }

        /* Glow pulsante no nome — onda dourada */
        .bday-animated .bday-glow { animation: bday-glow-gold 2.8s ease-in-out infinite; }
        @keyframes bday-glow-gold {
          0%, 100% { text-shadow: 0 0 14px rgba(250,204,21,0.35), 0 0 34px rgba(250,204,21,0.15); }
          50% { text-shadow: 0 0 24px rgba(250,204,21,0.75), 0 0 58px rgba(253,230,138,0.35); }
        }

        /* Glow pulsante no nome — onda roxa Serenity, defasada da dourada */
        .bday-animated .bday-glow-purple { animation: bday-glow-serenity 2.8s ease-in-out infinite; animation-delay: 1.4s; }
        @keyframes bday-glow-serenity {
          0%, 100% { text-shadow: 0 0 14px rgba(168,85,247,0.35), 0 0 34px rgba(124,58,237,0.15); }
          50% { text-shadow: 0 0 24px rgba(192,132,252,0.75), 0 0 58px rgba(124,58,237,0.4); }
        }

        /* Nome: transição cromática contínua dourado ↔ roxo Serenity */
        .bday-animated .bday-name-beam {
          background: linear-gradient(90deg, #FDE68A, #FACC15, #A855F7, #7C3AED, #FDE68A);
          background-size: 300% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: bday-hue-drift 5.6s linear infinite;
        }
        @keyframes bday-hue-drift {
          0% { background-position: 0% 50%; }
          100% { background-position: 300% 50%; }
        }

        /* Idade: número gigante radiante, dourado e roxo alternando em ciclos defasados */
        .bday-animated .bday-age-number {
          animation: bday-age-radiate 4.2s ease-in-out infinite;
        }
        @keyframes bday-age-radiate {
          0%, 100% {
            text-shadow:
              0 0 10px rgba(250,204,21,0.45),
              0 0 30px rgba(250,204,21,0.25),
              0 0 60px rgba(250,204,21,0.12);
            filter: brightness(1) saturate(1);
          }
          33% {
            text-shadow:
              0 0 18px rgba(253,230,138,0.8),
              0 0 44px rgba(250,204,21,0.45),
              0 0 90px rgba(250,204,21,0.2);
            filter: brightness(1.22) saturate(1.15);
          }
          66% {
            text-shadow:
              0 0 18px rgba(192,132,252,0.8),
              0 0 44px rgba(168,85,247,0.45),
              0 0 90px rgba(124,58,237,0.28);
            filter: brightness(1.22) saturate(1.15);
          }
        }

        /* Medalhão da idade: aura que respira em defasagem do número */
        .bday-animated .bday-age-medal {
          animation: bday-medal-breathe 4.2s ease-in-out infinite;
          animation-delay: 0.7s;
        }
        @keyframes bday-medal-breathe {
          0%, 100% { box-shadow: 0 0 18px rgba(250,204,21,0.4), inset 0 0 12px rgba(255,255,255,0.12); }
          50% { box-shadow: 0 0 34px rgba(168,85,247,0.55), 0 0 60px rgba(250,204,21,0.25), inset 0 0 18px rgba(255,255,255,0.2); }
        }

        /* Letras do título acendendo em sequência */
        .bday-animated .bday-letter {
          display: inline-block;
          animation: bday-letter-ignite 3.6s ease-in-out infinite;
        }
        @keyframes bday-letter-ignite {
          0%, 100% { opacity: 0.82; filter: brightness(0.95); transform: translateY(0) scale(1); }
          8% { opacity: 1; filter: brightness(1.45) drop-shadow(0 0 10px rgba(250,204,21,0.75)); transform: translateY(-2px) scale(1.06); }
          20% { opacity: 0.86; filter: brightness(1); transform: translateY(0) scale(1); }
        }

        /* Marca d'água double exposure — CAMADA FIXA DE TELA CHEIA:
           deriva contemplativa lentíssima, visível fora do painel. */
        .bday-animated .bday-watermark-veil {
          animation: bday-contemplate-veil 13s ease-in-out infinite;
          filter: blur(1.5px) brightness(0.9) saturate(0.7);
          opacity: 0.5;
        }
        @keyframes bday-contemplate-veil {
          0%, 100% { transform: scale(1) translateY(0); opacity: 0.45; }
          50% { transform: scale(1.04) translateY(-4px); opacity: 0.58; }
        }

        /* Marca d'água double exposure — rosto ampliado: respiração
           contemplativa muito lenta (~11s). */
        .bday-animated .bday-watermark-face {
          animation: bday-contemplate 11s ease-in-out infinite;
          filter: blur(0.5px) brightness(1.05) saturate(0.9);
          opacity: 0.62;
        }
        @keyframes bday-contemplate {
          0%, 100% { transform: scale(1) translateY(0); opacity: 0.56; }
          50% { transform: scale(1.04) translateY(-6px); opacity: 0.7; }
        }

        /* Aura dourada/roxa da marca d'água: brilho que respira */
        .bday-animated .bday-watermark-aura {
          animation: bday-watermark-aura-breathe 9s ease-in-out infinite;
        }
        @keyframes bday-watermark-aura-breathe {
          0%, 100% { opacity: 0.5; transform: translateX(-50%) scale(1); }
          50% { opacity: 0.85; transform: translateX(-50%) scale(1.08); }
        }

        /* Partículas de luz: deriva sutil para cima */
        .bday-animated .bday-watermark-mote {
          animation: bday-watermark-mote-float ease-in-out infinite;
        }
        @keyframes bday-watermark-mote-float {
          0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.15; }
          50% { transform: translate3d(5px, -14px, 0); opacity: 0.7; }
        }

        /* Confete dourado caindo (apenas transform/opacity) */
        .bday-animated .bday-confetti { animation: bday-fall linear forwards; will-change: transform, opacity; }
        @keyframes bday-fall {
          0% { transform: translate3d(0, -30px, 0) rotate(0deg); opacity: 0; }
          8% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translate3d(var(--bday-drift, 0px), 480px, 0) rotate(var(--bday-spin, 360deg)); opacity: 0; }
        }

        /* Emojis flutuando para cima */
        .bday-animated .bday-float-emoji { animation: bday-float-up linear forwards; }
        @keyframes bday-float-up {
          0% { transform: translateY(40px) scale(0.6) rotate(0deg); opacity: 0; }
          15% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(-320px) scale(1.4) rotate(340deg); opacity: 0; }
        }

        /* Troféu flutuando suavemente */
        .bday-animated .bday-trophy { animation: bday-hover-soft 3.4s ease-in-out infinite; }
        @keyframes bday-hover-soft {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-7px) rotate(3deg); }
        }

        /* Rayos radiais lentos */
        .bday-animated .bday-rays { animation: bday-spin 26s linear infinite; }

        /* Respeitar usuários que preferem movimento reduzido */
        @media (prefers-reduced-motion: reduce) {
          .bday-animated,
          .bday-animated .bday-rise,
          .bday-animated .bday-aurora,
          .bday-animated .bday-halo,
          .bday-animated .bday-shimmer,
          .bday-animated .bday-glow,
          .bday-animated .bday-glow-purple,
          .bday-animated .bday-name-beam,
          .bday-animated .bday-age-number,
          .bday-animated .bday-age-medal,
          .bday-animated .bday-letter,
          .bday-animated .bday-watermark-veil,
          .bday-animated .bday-watermark-face,
          .bday-animated .bday-watermark-aura,
          .bday-animated .bday-watermark-mote,
          .bday-animated .bday-confetti,
          .bday-animated .bday-float-emoji,
          .bday-animated .bday-trophy,
          .bday-animated .bday-rays {
            animation: none !important;
          }
        }
      `}</style>

      {/* Marca d'água FULL-VIEWPORT fora do painel (fixa, z-52) */}
      <BirthdayWatermark photo={watermarkPhoto} />

      <DialogContent
        className={`bday-modal !left-1/2 !top-1/2 !z-[60] !translate-x-[-50%] !translate-y-[-50%] w-[86vw] max-w-[420px] max-h-[86svh] overflow-y-auto rounded-3xl border-2 border-gold/50 p-0 shadow-[0_0_80px_rgba(250,204,21,0.25),0_0_120px_rgba(124,58,237,0.35)] ${motionClass}`}
        style={{
          backgroundColor: "rgba(30,17,69,0.94)",
          touchAction: "pan-y",
        }}
      >
        <div className="relative">
          {/* Fundo premium: gradiente Serenity profundo */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-950 via-[#2e1065] to-[#1e1145]" />

          {/* Aurora dourada/roxa */}
          <div className="absolute -top-24 -left-20 w-72 h-72 rounded-full bg-gold/25 blur-3xl bday-aurora pointer-events-none" />
          <div className="absolute -bottom-24 -right-16 w-64 h-64 rounded-full bg-primary/40 blur-3xl bday-aurora pointer-events-none" />
          {/* Raios radiais sutis */}
          <div
            className="absolute inset-0 bday-rays pointer-events-none opacity-30"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, rgba(250,204,21,0.14) 12deg, transparent 24deg, transparent 60deg, rgba(168,85,247,0.16) 72deg, transparent 84deg, transparent 120deg, rgba(250,204,21,0.12) 132deg, transparent 144deg, transparent 180deg, rgba(168,85,247,0.14) 192deg, transparent 204deg, transparent 240deg, rgba(250,204,21,0.14) 252deg, transparent 264deg, transparent 300deg, rgba(168,85,247,0.16) 312deg, transparent 324deg)",
            }}
          />

          {/* Confete + emojis (dentro do painel) */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
            {particles.map((p) => (
              <span
                key={`p-${p.id}`}
                className="bday-confetti absolute top-0"
                style={{
                  left: `${p.left}%`,
                  width: p.size,
                  height: p.round ? p.size : p.size * 0.45,
                  background: p.color,
                  borderRadius: p.round ? "9999px" : "2px",
                  animationDelay: `${p.delay}s`,
                  animationDuration: `${p.duration}s`,
                  ["--bday-drift" as never]: `${p.drift}px`,
                  ["--bday-spin" as never]: `${p.spin}deg`,
                  opacity: prefersReducedMotion ? 0.7 : undefined,
                }}
              />
            ))}
            {emojis.map((emoji) => (
              <div
                key={`e-${emoji.id}`}
                className="bday-float-emoji absolute bottom-0 text-2xl"
                style={{
                  left: `${emoji.left}%`,
                  animationDelay: `${emoji.delay}s`,
                  animationDuration: `${emoji.duration}s`,
                }}
              >
                {emoji.char}
              </div>
            ))}
          </div>

          <div className="relative z-30 px-5 py-6 text-center space-y-3.5">
            {/* Avatar com anel de luz giratório */}
            <div className="bday-rise bday-rise-1 flex justify-center">
              <div className="relative">
                <div
                  className="bday-halo absolute -inset-3 rounded-full pointer-events-none"
                  style={{
                    background:
                      "conic-gradient(from 0deg, #FACC15, #A855F7, #FDE68A, #7C3AED, #FACC15)",
                    filter: "blur(3px)",
                    opacity: 0.85,
                  }}
                />
                <div className="absolute -inset-3 rounded-full bg-purple-950/60 pointer-events-none" />
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || ""}
                    className="relative h-24 w-24 rounded-full object-cover border-4 border-gold/80 shadow-[0_0_40px_rgba(250,204,21,0.45)]"
                  />
                ) : (
                  <div className="relative h-24 w-24 rounded-full bg-gradient-to-br from-purple-700 to-purple-900 border-4 border-gold/80 shadow-[0_0_40px_rgba(250,204,21,0.45)] flex items-center justify-center">
                    <span className="text-3xl font-black text-gold">
                      {(user.name || "G")[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute -bottom-2 -right-1 h-9 w-9 rounded-full bg-gradient-to-br from-gold to-amber-500 border-2 border-purple-950 flex items-center justify-center shadow-[0_0_18px_rgba(250,204,21,0.6)]">
                  <PartyPopper className="h-4.5 w-4.5 text-purple-950" />
                </div>
              </div>
            </div>

            {/* Título com letras acendendo em sequência + brilho varrendo */}
            <div className="bday-rise bday-rise-2 relative inline-block overflow-hidden rounded-xl px-2">
              <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-tight leading-tight">
                {t("profile.birthday.title")
                  .split("")
                  .map((ch, i) => (
                    <span
                      key={`l-${i}`}
                      className="bday-letter bg-gradient-to-r from-gold via-amber-200 to-gold bg-clip-text text-transparent"
                      style={{
                        animationDelay: `${i * 0.07}s`,
                      }}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
              </h2>
              <span className="bday-shimmer pointer-events-none absolute top-0 bottom-0 w-10 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            </div>

            {/* Nome com gradiente beam + glows dourado/roxo defasados */}
            <div className="bday-rise bday-rise-3 space-y-2.5">
              <p
                className={`text-base md:text-lg font-black tracking-tight ${
                  prefersReducedMotion
                    ? "text-white bday-glow"
                    : "bday-name-beam bday-glow-purple"
                }`}
              >
                {t("profile.birthday.greeting", { name: user.name || "" })}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {age != null && (
                  <span
                    className={`bday-age-medal inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-gold to-amber-500 text-purple-950 text-sm font-black uppercase tracking-wider border border-amber-200/60 ${
                      prefersReducedMotion
                        ? "shadow-[0_0_20px_rgba(250,204,21,0.45)]"
                        : ""
                    }`}
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    <span
                      className={
                        prefersReducedMotion ? "" : "bday-age-number text-base"
                      }
                    >
                      {age}
                    </span>
                    <span className="text-[0.72rem] leading-none">
                      {t("profile.birthday.years")}
                    </span>
                  </span>
                )}
                {user.sport && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-800/70 text-purple-100 text-sm font-bold uppercase tracking-wider border border-purple-400/50 shadow-[0_0_16px_rgba(168,85,247,0.35)]">
                    <Flame className="h-3.5 w-3.5 text-gold" />
                    {user.sport}
                  </span>
                )}
              </div>
            </div>

            {/* Mensagem */}
            <p className="bday-rise bday-rise-4 text-sm md:text-base text-purple-100/90 leading-relaxed max-w-xs mx-auto">
              {t("profile.birthday.message")}
            </p>

            {/* CTA dourado */}
            <div className="bday-rise bday-rise-5 pt-0.5">
              <button
                onClick={handleClose}
                className="goplay-btn-gold goplay-btn-press w-full h-12 text-base"
              >
                {t("profile.birthday.cta")}
                <Sparkles className="w-5 h-5 ml-1" />
              </button>
            </div>
          </div>
        </div>

        <DialogTitle className="sr-only">
          {t("profile.birthday.title")}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {t("profile.birthday.message")}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
