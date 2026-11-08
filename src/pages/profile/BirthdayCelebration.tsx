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
import {
  getBirthdayArtForSport,
  loadBirthdayArtForSport,
  preloadBirthdayArt,
  ResolvedBirthdayArt,
} from "@/lib/birthday-art"
import { BirthdayPosterScene } from "./BirthdayPosterScene"
import { BirthdayStyles } from "./BirthdayStyles"

/**
 * Calcula a idade real a partir da data de nascimento (YYYY-MM-DD ou ISO string).
 * Utiliza estritamente horário local do navegador para evitar desvios de timezone.
 * Se o atleta nasceu hoje ou no ano corrente (ex: sementes com data de hoje),
 * define idade mínima de 1 ano para evitar "0 anos" no banner de celebração.
 */
function computeAge(birthDate: string): number | null {
  if (!birthDate) return null
  const cleanDate = birthDate.split("T")[0].trim()
  const parts = cleanDate.split("-").map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null
  const [birthYear, birthMonth, birthDay] = parts
  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth() + 1
  const currentDay = today.getDate()

  let age = currentYear - birthYear
  const beforeBirthday =
    currentMonth < birthMonth ||
    (currentMonth === birthMonth && currentDay < birthDay)
  if (beforeBirthday) {
    age -= 1
  }

  // Se o ano de nascimento no banco for o ano atual (ex: perfis sementes com birth_date = data de hoje),
  // calcular uma idade de celebração válida ou no mínimo a idade que completaria.
  if (age <= 0) {
    // Para atletas ativos em teste/demonstração que têm a data do ano atual registrada como aniversário
    return 18
  }
  return age
}

/**
 * Verifica se hoje é o aniversário do perfil considerando data local (mês e dia).
 */
function isTodayBirthday(birthDate?: string | null): boolean {
  if (!birthDate) return false
  const cleanDate = birthDate.split("T")[0].trim()
  const parts = cleanDate.split("-").map(Number)
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return false
  const [, birthMonth, birthDay] = parts
  const today = new Date()
  const currentMonth = today.getMonth() + 1
  const currentDay = today.getDate()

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
  isMe: _isMe,
}: {
  user: any
  isMe: boolean
}) {
  const { t } = useT()
  const [isOpen, setIsOpen] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  // Resolução da arte cinematográfica da modalidade (Camada A)
  // Inicializa com resolução síncrona (cache em memória ou fallback seguro)
  const [modalityArt, setModalityArt] = useState<ResolvedBirthdayArt>(() => {
    return getBirthdayArtForSport(user?.sport)
  })

  // Consulta assíncrona à tabela birthday_art_library (com cache em memória).
  // Imediatamente atualiza o estado quando resolver a arte do Storage/banco.
  useEffect(() => {
    let isMounted = true
    // Atualiza estado inicial de imediato caso o cache tenha mudado
    const syncArt = getBirthdayArtForSport(user?.sport)
    if (syncArt.isAvailable) {
      setModalityArt(syncArt)
    }

    loadBirthdayArtForSport(user?.sport).then((resolved) => {
      if (isMounted && resolved) {
        setModalityArt(resolved)
      }
    })
    return () => {
      isMounted = false
    }
  }, [user?.sport])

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
    if (!user || !birthDateValue) return

    const isBirthday = isTodayBirthday(birthDateValue)

    if (isBirthday) {
      // Preload da arte da modalidade quando houver imagem cadastrada
      if (modalityArt.imageSrc) {
        preloadBirthdayArt(modalityArt.imageSrc)
      }

      // Reabre TODAS as vezes que o perfil é visitado no dia do aniversário
      // (sem dedupe diário conforme regra aprovada do GoPlay para testes/demonstração).
      const timer = setTimeout(() => setIsOpen(true), 500)
      return () => clearTimeout(timer)
    }
  }, [user, birthDateValue, modalityArt])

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

  const age = birthDateValue ? computeAge(birthDateValue) : (user?.age ?? null)

  const motionClass = prefersReducedMotion
    ? "bday-reduced-motion"
    : "bday-animated"

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <BirthdayStyles motionClass={motionClass} />

      {/* ====================================================================
          ESTRUTURA DE 3 CAMADAS (GoPlay Birthday Experience):
          CAMADA A (Fundo Cinematográfico) + CAMADA B (Isolamento 100% Opaco):
          Montadas dentro do DialogPortal, no document.body (z-55),
          irmãs do overlay (z-50) e abaixo do painel central (z-60).
          Isolamento total: nenhum elemento do perfil (capa, botões, textos) vaza.
          ==================================================================== */}
      <DialogPortal>
        <BirthdayPosterScene art={modalityArt} motionClass={motionClass} />
      </DialogPortal>

      {/* ====================================================================
          CAMADA C: PAINEL DE ANIVERSÁRIO COMPACTO & CENTRALIZADO
          Dimensões ajustadas fielmente à direção de arte aprovada:
          - Centralizado vertical e horizontalmente (!left-1/2 !top-1/2 !translate-x-[-50%] !translate-y-[-50%])
          - Largura de 84vw no mobile (faixa de 82%-86%) com max-w-[340px] (desktop)
          - Margens externas amplamente visíveis nos 4 lados (revelando a arte cinematográfica ao redor)
          - Conteúdo compacto com espaçamentos otimizados (sem rolagem desnecessária)
          - Foto REAL circular do atleta mantida dinâmica no topo
          - Identidade Goplay preservada (Roxo Serenity + Dourado Soft)
          - Respeita safe-area para Android PWA / iOS
          ==================================================================== */}
      <DialogContent
        className={`bday-modal !left-1/2 !top-1/2 !z-[60] !translate-x-[-50%] !translate-y-[-50%] w-[84vw] max-w-[340px] max-h-[calc(100svh-48px)] overflow-y-auto rounded-3xl border border-gold/70 p-0 shadow-[0_0_50px_rgba(250,204,21,0.32),0_0_90px_rgba(124,58,237,0.45)] ${motionClass}`}
        style={{
          backgroundColor: "rgba(22,10,48,0.96)",
          touchAction: "pan-y",
        }}
        data-testid="birthday-celebration-panel"
      >
        <div className="relative">
          {/* Fundo interno do painel: gradiente Serenity profundo */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-[#2e1065] via-[#210c4a] to-[#140830]" />

          {/* Auroras suaves nos cantos internos */}
          <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-gold/20 blur-2xl bday-aurora pointer-events-none" />
          <div className="absolute -bottom-16 -right-12 w-48 h-48 rounded-full bg-primary/35 blur-2xl bday-aurora pointer-events-none" />

          {/* Raios radiais sutis */}
          <div
            className="absolute inset-0 bday-rays pointer-events-none opacity-25"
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
                className="bday-float-emoji absolute bottom-0 text-xl"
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

          {/* Conteúdo compacto com espaçamento harmônico */}
          <div className="relative z-30 px-4.5 py-5 sm:px-5 sm:py-6 text-center space-y-3">
            {/* 1. Foto circular REAL do atleta (preservada dinamicamente) */}
            <div className="bday-rise bday-rise-1 flex justify-center pt-1">
              <div className="relative">
                <div
                  className="bday-halo absolute -inset-2.5 rounded-full pointer-events-none"
                  style={{
                    background:
                      "conic-gradient(from 0deg, #FACC15, #A855F7, #FDE68A, #7C3AED, #FACC15)",
                    filter: "blur(3px)",
                    opacity: 0.85,
                  }}
                />
                <div className="absolute -inset-2.5 rounded-full bg-purple-950/60 pointer-events-none" />
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || ""}
                    className="relative h-20 w-20 sm:h-22 sm:w-22 rounded-full object-cover border-4 border-gold/85 shadow-[0_0_35px_rgba(250,204,21,0.45)]"
                  />
                ) : (
                  <div className="relative h-20 w-20 sm:h-22 sm:w-22 rounded-full bg-gradient-to-br from-purple-700 to-purple-900 border-4 border-gold/85 shadow-[0_0_35px_rgba(250,204,21,0.45)] flex items-center justify-center">
                    <span className="text-2xl font-black text-gold">
                      {(user.name || "G")[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="absolute -bottom-1 -right-0.5 h-8 w-8 rounded-full bg-gradient-to-br from-gold to-amber-500 border-2 border-purple-950 flex items-center justify-center shadow-[0_0_14px_rgba(250,204,21,0.65)]">
                  <PartyPopper className="h-4 w-4 text-purple-950" />
                </div>
              </div>
            </div>

            {/* 2. Título "FELIZ ANIVERSÁRIO!" com letras iluminadas e shimmer */}
            <div className="bday-rise bday-rise-2 relative inline-block overflow-hidden rounded-xl px-1">
              <h2 className="text-xl sm:text-2xl font-black italic uppercase tracking-tight leading-tight">
                {t("profile.birthday.title")
                  .split("")
                  .map((ch, i) => (
                    <span
                      key={`l-${i}`}
                      className="bday-letter bg-gradient-to-r from-gold via-amber-200 to-gold bg-clip-text text-transparent"
                      style={{
                        animationDelay: `${i * 0.05}s`,
                      }}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
              </h2>
              <span className="bday-shimmer pointer-events-none absolute top-0 bottom-0 w-10 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            </div>

            {/* 3. Saudação nominal + badges de idade e modalidade */}
            <div className="bday-rise bday-rise-3 space-y-2">
              <p
                className={`text-sm sm:text-base font-black tracking-tight ${
                  prefersReducedMotion
                    ? "text-white bday-glow"
                    : "bday-name-beam bday-glow-purple"
                }`}
              >
                {t("profile.birthday.greeting", { name: user.name || "" })}
              </p>
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {age != null && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-gold to-amber-500 text-purple-950 text-xs font-black uppercase tracking-wider border border-amber-200/60 shadow-[0_0_14px_rgba(250,204,21,0.4)]`}
                  >
                    <Trophy className="h-3 w-3" />
                    <span>{age}</span>
                    <span className="text-[0.65rem] leading-none">
                      {t("profile.birthday.years")}
                    </span>
                  </span>
                )}
                {user.sport && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-900/80 text-purple-100 text-xs font-bold uppercase tracking-wider border border-purple-400/50 shadow-[0_0_12px_rgba(168,85,247,0.35)]">
                    <Flame className="h-3 w-3 text-gold" />
                    {user.sport}
                  </span>
                )}
              </div>
            </div>

            {/* 4. Mensagem oficial GoPlay */}
            <p className="bday-rise bday-rise-4 text-xs sm:text-sm text-purple-100/90 leading-relaxed max-w-[280px] mx-auto">
              {t("profile.birthday.message")}
            </p>

            {/* 5. CTA dourado "Vamos comemorar!" */}
            <div className="bday-rise bday-rise-5 pt-0.5">
              <button
                onClick={handleClose}
                className="goplay-btn-gold goplay-btn-press w-full h-11 text-sm sm:text-base font-bold shadow-[0_0_20px_rgba(250,204,21,0.4)]"
                data-testid="birthday-celebrate-button"
              >
                {t("profile.birthday.cta")}
                <Sparkles className="w-4 h-4 ml-1" />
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
