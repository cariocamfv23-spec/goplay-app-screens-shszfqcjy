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
 * Calcula a idade real a partir da data de nascimento (YYYY-MM-DD ou ISO string).
 * Utiliza estritamente horário local do navegador para evitar desvios de timezone.
 *
 * REGRA ESTRITA GoPlay:
 * - Se a idade calculada for <= 0 ou se a data for inválida, retorna null (ocultando o chip de idade).
 * - NUNCA exibe "0 ANOS" e NUNCA inventa idade fictícia.
 */
export function computeBirthdayAge(
  birthDate?: string | null,
  referenceDate: Date = new Date(),
): number | null {
  if (!birthDate) return null
  const cleanDate = birthDate.split("T")[0].trim()
  const parts = cleanDate.split("-").map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null
  const [birthYear, birthMonth, birthDay] = parts
  if (!birthYear || !birthMonth || !birthDay) return null

  const currentYear = referenceDate.getFullYear()
  const currentMonth = referenceDate.getMonth() + 1
  const currentDay = referenceDate.getDate()

  let age = currentYear - birthYear
  const beforeBirthday =
    currentMonth < birthMonth ||
    (currentMonth === birthMonth && currentDay < birthDay)
  if (beforeBirthday) {
    age -= 1
  }

  // Idades menores ou iguais a zero (ex: data cadastrada com o ano corrente ou futuro)
  // são inválidas para exibição do chip comemorativo: ocultar sem inventar valores.
  if (age <= 0) {
    return null
  }
  return age
}

/**
 * Verifica se a data de referência coincide com o dia e mês de aniversário do perfil (fuso local).
 */
export function isTodayBirthday(
  birthDate?: string | null,
  referenceDate: Date = new Date(),
): boolean {
  if (!birthDate) return false
  const cleanDate = birthDate.split("T")[0].trim()
  const parts = cleanDate.split("-").map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return false
  const [, birthMonth, birthDay] = parts
  const currentMonth = referenceDate.getMonth() + 1
  const currentDay = referenceDate.getDate()

  return birthMonth === currentMonth && birthDay === currentDay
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

  const birthDateValue =
    user?.birthDate || user?.birth_date || user?.rawProfile?.birth_date

  useEffect(() => {
    // REGRA DE GATILHO GOPLAY:
    // A celebração abre SEMPRE que o usuário abre o SEU PRÓPRIO perfil (isMe = true),
    // independente da data de aniversário ou do preenchimento da data de nascimento.
    // Ao abrir o perfil de TERCEIROS (isMe = false), a celebração NUNCA abre.
    if (!isMe || !user) {
      setIsOpen(false)
      return
    }

    // Reabre sempre ao visitar o próprio perfil (sem dedupe, comportamento aprovado).
    const timer = setTimeout(() => setIsOpen(true), 400)
    return () => clearTimeout(timer)
  }, [isMe, user])

  // Partículas douradas + confete em cores GoPlay (determinísticas para a sessão aberta)
  const particles = useMemo(() => {
    if (!isOpen) return []
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 2.2,
      duration: 3.0 + Math.random() * 2.2,
      size: 5 + Math.random() * 7,
      drift: (Math.random() - 0.5) * 80,
      spin: Math.random() * 720 - 360,
      color:
        CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      round: Math.random() > 0.55,
    }))
  }, [isOpen])

  const emojis = useMemo(() => {
    if (!isOpen) return []
    return Array.from({ length: 8 }).map((_, i) => ({
      id: i,
      left: 8 + Math.random() * 84,
      delay: Math.random() * 2.8,
      duration: 3.2 + Math.random() * 2,
      char: ["🎉", "✨", "🏆", "💛", "🎊", "🥇"][Math.floor(Math.random() * 6)],
    }))
  }, [isOpen])

  const handleClose = () => {
    setIsOpen(false)
  }

  if (!isOpen) return null

  // Cálculo de idade real com fuso local. Se <= 0 ou indefinida, o chip fica estritamente oculto (age = null).
  const computed = computeBirthdayAge(birthDateValue)
  const age =
    computed && computed > 0
      ? computed
      : typeof user?.age === "number" && user.age > 0
        ? user.age
        : null

  const motionClass = prefersReducedMotion
    ? "bday-reduced-motion"
    : "bday-animated"

  // Foto do perfil aberto para marca-d'água de fundo e avatar central
  const userPhoto = user?.avatar || user?.avatar_url || null
  const userName = user?.name || user?.full_name || "Atleta"
  const userSport = user?.sport || null

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <BirthdayStyles motionClass={motionClass} />

      {/* ====================================================================
          ESTRUTURA DE 3 CAMADAS (GoPlay Birthday Experience Original):
          CAMADA A (Foto Original do Perfil Ampliada como Marca-d'água)
          + CAMADA B (Isolamento 100% Opaco com gradiente Serenity):
          Montadas dentro do DialogPortal, no document.body (z-55),
          irmãs do overlay (z-50) e abaixo do painel central (z-60).
          Isolamento total: nenhum elemento do perfil vaza por trás.
          ==================================================================== */}
      <DialogPortal>
        <BirthdayPosterScene
          avatarUrl={userPhoto}
          userName={userName}
          sport={userSport}
          motionClass={motionClass}
        />
      </DialogPortal>

      {/* ====================================================================
          CAMADA C: PAINEL CENTRAL DE ANIVERSÁRIO (COMPACTO & CINEMATOGRÁFICO)
          - Largura refinada: w-[75vw] max-w-[280px] (permite visualizar a foto ao redor)
          - Altura enxuta e proporcional: paddings e espaçamentos internos harmônicos
          - Permite que a foto em marca-d'água de fundo respire e seja reconhecida
          - Tipografia de alto impacto GoPlay (Roxo Serenity + Dourado Soft)
          - Botão de ação e textos 100% legíveis sem rolagem interna
          ==================================================================== */}
      <DialogContent
        className={`bday-modal !left-1/2 !top-1/2 !z-[60] !-translate-x-1/2 !-translate-y-1/2 w-[75vw] max-w-[280px] max-h-[86vh] overflow-hidden rounded-2xl border border-gold/85 p-0 shadow-[0_0_32px_rgba(250,204,21,0.35),0_0_65px_rgba(124,58,237,0.5)] backdrop-blur-md ${motionClass}`}
        style={{
          backgroundColor: "rgba(22,10,48,0.96)",
        }}
        data-testid="birthday-celebration-panel"
      >
        <div className="relative">
          {/* Fundo interno do painel: gradiente Serenity profundo com acabamento luxuoso */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#2e1065] via-[#200c47] to-[#12072c]" />

          {/* Auroras suaves nos cantos internos */}
          <div className="absolute -top-12 -left-12 w-36 h-36 rounded-full bg-gold/20 blur-2xl bday-aurora pointer-events-none" />
          <div className="absolute -bottom-12 -right-8 w-36 h-36 rounded-full bg-primary/35 blur-2xl bday-aurora pointer-events-none" />

          {/* Raios radiais sutis */}
          <div
            className="absolute inset-0 bday-rays pointer-events-none opacity-20"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, rgba(250,204,21,0.12) 15deg, transparent 30deg, transparent 90deg, rgba(168,85,247,0.14) 105deg, transparent 120deg, transparent 180deg, rgba(250,204,21,0.12) 195deg, transparent 210deg, transparent 270deg, rgba(168,85,247,0.14) 285deg, transparent 300deg)",
            }}
          />

          {/* Confetes + emojis internos ao painel */}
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
                className="bday-float-emoji absolute bottom-0 text-sm sm:text-base"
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

          {/* Conteúdo compacto de alta precisão visual (sem rolagem interna) */}
          <div className="relative z-30 px-3 py-3 sm:px-3.5 sm:py-3.5 text-center space-y-1.5">
            {/* 1. Foto circular REAL do atleta com moldura dourada e halo */}
            <div className="bday-rise bday-rise-1 flex justify-center pt-0.5">
              <div className="relative">
                <div
                  className="bday-halo absolute -inset-1 rounded-full pointer-events-none"
                  style={{
                    background:
                      "conic-gradient(from 0deg, #FACC15, #A855F7, #FDE68A, #7C3AED, #FACC15)",
                    filter: "blur(2.5px)",
                    opacity: 0.85,
                  }}
                />
                <div className="absolute -inset-1 rounded-full bg-purple-950/60 pointer-events-none" />
                {userPhoto ? (
                  <img
                    src={userPhoto}
                    alt={userName}
                    className="relative h-13 w-13 sm:h-15 sm:w-15 rounded-full object-cover border-[2.5px] border-gold/90 shadow-[0_0_20px_rgba(250,204,21,0.45)]"
                  />
                ) : (
                  <div className="relative h-13 w-13 sm:h-15 sm:w-15 rounded-full bg-gradient-to-br from-purple-700 to-purple-900 border-[2.5px] border-gold/90 shadow-[0_0_20px_rgba(250,204,21,0.45)] flex items-center justify-center">
                    <span className="text-base sm:text-lg font-black text-gold">
                      {(userName || "G")[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 h-5.5 w-5.5 sm:h-6 sm:w-6 rounded-full bg-gradient-to-br from-gold to-amber-500 border-2 border-purple-950 flex items-center justify-center shadow-[0_0_8px_rgba(250,204,21,0.65)]">
                  <PartyPopper className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-purple-950" />
                </div>
              </div>
            </div>

            {/* 2. Título "FELIZ ANIVERSÁRIO!" com letras iluminadas e shimmer */}
            <div className="bday-rise bday-rise-2 relative inline-block overflow-hidden rounded-xl px-1">
              <h2 className="text-sm sm:text-base font-black italic uppercase tracking-tight leading-tight">
                {t("profile.birthday.title")
                  .split("")
                  .map((ch, i) => (
                    <span
                      key={`l-${i}`}
                      className="bday-letter bg-gradient-to-r from-gold via-amber-200 to-gold bg-clip-text text-transparent"
                      style={{
                        animationDelay: `${i * 0.04}s`,
                      }}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
              </h2>
              <span className="bday-shimmer pointer-events-none absolute top-0 bottom-0 w-8 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            </div>

            {/* 3. Saudação nominal + badges de idade e modalidade */}
            <div className="bday-rise bday-rise-3 space-y-1">
              <p
                className={`text-[0.75rem] sm:text-xs font-black tracking-tight leading-tight ${
                  prefersReducedMotion
                    ? "text-white bday-glow"
                    : "bday-name-beam bday-glow-purple"
                }`}
              >
                {t("profile.birthday.greeting", { name: userName })}
              </p>
              <div className="flex items-center justify-center gap-1 flex-wrap">
                {age !== null && age > 0 && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-gold to-amber-500 text-purple-950 text-[0.6rem] sm:text-[0.65rem] font-black uppercase tracking-wider border border-amber-200/60 shadow-[0_0_8px_rgba(250,204,21,0.4)]"
                    data-testid="birthday-age-badge"
                  >
                    <Trophy className="h-2.5 w-2.5" />
                    <span>{age}</span>
                    <span className="text-[0.55rem] leading-none">
                      {t("profile.birthday.years")}
                    </span>
                  </span>
                )}
                {userSport && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-purple-900/80 text-purple-100 text-[0.6rem] sm:text-[0.65rem] font-bold uppercase tracking-wider border border-purple-400/50 shadow-[0_0_8px_rgba(168,85,247,0.35)]">
                    <Flame className="h-2.5 w-2.5 text-gold" />
                    {userSport}
                  </span>
                )}
              </div>
            </div>

            {/* 4. Mensagem oficial GoPlay */}
            <p className="bday-rise bday-rise-4 text-[0.68rem] sm:text-[0.72rem] text-purple-100/90 leading-snug max-w-[240px] mx-auto px-1">
              {t("profile.birthday.message")}
            </p>

            {/* 5. CTA dourado "Vamos comemorar!" */}
            <div className="bday-rise bday-rise-5 pt-0.5">
              <button
                onClick={handleClose}
                className="goplay-btn-gold goplay-btn-press w-full h-8 sm:h-8.5 text-xs font-bold shadow-[0_0_14px_rgba(250,204,21,0.4)] flex items-center justify-center gap-1.5"
                data-testid="birthday-celebrate-button"
              >
                <span>{t("profile.birthday.cta")}</span>
                <Sparkles className="w-3.5 h-3.5" />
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
