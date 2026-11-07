import { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogPortal,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Sparkles, PartyPopper, Trophy, Flame } from "lucide-react"
import { useT } from "@/context/LanguageContext"
import { BirthdayPosterScene } from "./BirthdayPosterScene"
import { BirthdayStyles } from "./BirthdayStyles"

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
  const posterPhoto = user.avatar || null

  const motionClass = prefersReducedMotion
    ? "bday-reduced-motion"
    : "bday-animated"

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <BirthdayStyles motionClass={motionClass} />

      {/* Cena do pôster Double Exposure — DENTRO do portal do Radix
          (document.body), irmã do overlay escuro: z-55 acima do overlay
          (z-50) e abaixo do painel (z-60). Fundo OPAQUE próprio: nada do
          perfil aparece por trás da celebração. */}
      <DialogPortal>
        <BirthdayPosterScene photo={posterPhoto} motionClass={motionClass} />
      </DialogPortal>

      {/* Notificação MENOR e CENTRALIZADA (horizontal e vertical), com a
          composição do pôster visível acima, abaixo e nas laterais. */}
      <DialogContent
        className={`bday-modal !left-1/2 !top-1/2 !z-[60] !translate-x-[-50%] !translate-y-[-50%] w-[84vw] max-w-[380px] max-h-[min(78svh,640px)] overflow-y-auto rounded-3xl border-2 border-gold/50 p-0 shadow-[0_0_80px_rgba(250,204,21,0.25),0_0_120px_rgba(124,58,237,0.35)] ${motionClass}`}
        style={{
          backgroundColor: "rgba(26,15,58,0.94)",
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
