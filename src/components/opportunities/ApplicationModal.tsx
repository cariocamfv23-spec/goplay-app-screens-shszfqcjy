// C3 — Modal de candidatura com revisão dos dados do Passaporte.
// Dados vindos de useAuth().profile e usePassportStore — nada inventado.
// Consentimento expresso OBRIGATÓRIO; responsável legal quando menor.
// Interfaces nomeadas multilinhas — formatter-proof (convenção 0.0.1349).
import { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Loader2, ShieldCheck, Sparkles } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { usePassportStore } from "@/stores/usePassportStore"
import {
  applicationService,
  type ApplicationActionResult,
} from "@/services/sport-applications"
import { OpportunityHeroButton } from "@/pages/opportunities/opportunity-visuals"

export interface ApplicationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  opportunityId: string
  opportunityTitle: string
  opportunitySport: string | null
  onSubmitted: (result: ApplicationActionResult) => void
} // formatter-proof

/** Idade a partir da birth_date do perfil (ou null quando ausente). */
function ageFromBirthDate(birthDate: string | null | undefined): number | null {
  if (!birthDate) return null
  const parsed = new Date(birthDate)
  if (Number.isNaN(parsed.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - parsed.getFullYear()
  const monthDiff = now.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1
  }
  return age
}

export function ApplicationModal(props: ApplicationModalProps) {
  const {
    open,
    onOpenChange,
    opportunityId,
    opportunityTitle,
    opportunitySport,
    onSubmitted,
  } = props
  const { user, profile } = useAuth()
  const { competitions, certifications, goals, loadAthleteData } =
    usePassportStore()
  const [consentPassport, setConsentPassport] = useState(false)
  const [consentGuardian, setConsentGuardian] = useState(false)
  const [guardianName, setGuardianName] = useState("")
  const [guardianContact, setGuardianContact] = useState("")
  const [message, setMessage] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (open && user?.id) {
      void loadAthleteData(user.id)
    }
  }, [open, user?.id, loadAthleteData])

  useEffect(() => {
    if (open) {
      setConsentPassport(false)
      setConsentGuardian(false)
      setGuardianName("")
      setGuardianContact("")
      setMessage("")
      setContactPhone(profile?.phone ?? "")
      setContactEmail(user?.email ?? "")
      setErrorMessage(null)
    }
  }, [open, profile?.phone, user?.email])

  const age = useMemo(
    () => ageFromBirthDate(profile?.birth_date ?? null),
    [profile?.birth_date],
  )
  const isMinor = age != null && age < 18

  const fullName = profile?.full_name ?? user?.email ?? "Atleta"
  const sportMismatch =
    opportunitySport != null &&
    opportunitySport !== "" &&
    profile?.sport != null &&
    profile.sport !== "" &&
    profile.sport.toLowerCase() !== opportunitySport.toLowerCase()

  const canSubmit =
    consentPassport &&
    (!isMinor || (consentGuardian && guardianName.trim().length >= 3))

  const handleSubmit = async () => {
    if (!opportunityId || submitting) return
    setSubmitting(true)
    setErrorMessage(null)
    const result = await applicationService.submit({
      opportunityId,
      message: message.trim() || null,
      contactPhone: contactPhone.trim() || null,
      contactEmail: contactEmail.trim() || null,
      passportShareConsent: consentPassport,
      guardianConsent: isMinor && consentGuardian,
      guardianName: isMinor && consentGuardian ? guardianName.trim() : null,
      guardianContact:
        isMinor && consentGuardian ? guardianContact.trim() || null : null,
    })
    setSubmitting(false)
    if (result.ok) {
      onOpenChange(false)
    } else {
      setErrorMessage(result.error)
    }
    onSubmitted(result)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-400/30 bg-[#150e28] text-purple-50 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black">
            <Sparkles className="h-5 w-5 text-amber-300" aria-hidden />
            Candidatar-me
          </DialogTitle>
          <DialogDescription className="text-sm text-purple-200/80">
            Confirme os dados do seu Passaporte antes de enviar a candidatura
            para{" "}
            <span className="font-semibold text-amber-200">
              {opportunityTitle}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        {/* Revisão dos dados do Passaporte — somente dados reais do perfil */}
        <section
          aria-label="Revisão dos dados do Passaporte"
          className="rounded-2xl border border-purple-400/20 bg-white/5 p-4 text-sm"
        >
          <h3 className="font-semibold text-amber-200">Seus dados</h3>
          <dl className="mt-2 space-y-1.5 text-purple-100/85">
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-purple-200/60">Nome</dt>
              <dd className="font-medium">{fullName}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-purple-200/60">Modalidade</dt>
              <dd>
                {profile?.sport || (
                  <span className="italic text-purple-200/50">
                    não informada
                  </span>
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-purple-200/60">Posição</dt>
              <dd>
                {profile?.position || (
                  <span className="italic text-purple-200/50">
                    não informada
                  </span>
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-purple-200/60">Idade</dt>
              <dd>
                {age != null ? (
                  `${age} anos`
                ) : (
                  <span className="italic text-purple-200/50">
                    data de nascimento ausente
                  </span>
                )}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-28 shrink-0 text-purple-200/60">Experiência</dt>
              <dd>
                {profile?.experience || (
                  <span className="italic text-purple-200/50">
                    não informada
                  </span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-3 flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className="border-purple-400/30 text-purple-200"
            >
              {competitions.length} competição(ões)
            </Badge>
            <Badge
              variant="outline"
              className="border-amber-400/30 text-amber-200"
            >
              {certifications.length} certificação(ões)
            </Badge>
            <Badge
              variant="outline"
              className="border-emerald-400/30 text-emerald-200"
            >
              {goals.length} meta(s)
            </Badge>
          </div>

          {sportMismatch ? (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-2.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Sua modalidade no Passaporte ({profile?.sport}) difere da
              modalidade da vaga ({opportunitySport}
              ). O servidor pode recusar a candidatura por incompatibilidade.
            </p>
          ) : null}
        </section>

        {/* Mensagem e contatos opcionais */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="application-message" className="text-purple-100">
              Mensagem para o organizador (opcional)
            </Label>
            <textarea
              id="application-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              maxLength={600}
              className="w-full rounded-xl border border-purple-400/30 bg-white/5 px-3 py-2 text-sm text-purple-50 placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              placeholder="Conte brevemente sua experiência nesta modalidade..."
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="application-phone" className="text-purple-100">
                Telefone de contato (opcional)
              </Label>
              <Input
                id="application-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="border-purple-400/30 bg-white/5 text-purple-50 placeholder:text-purple-200/40"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="application-email" className="text-purple-100">
                E-mail de contato (opcional)
              </Label>
              <Input
                id="application-email"
                type="email"
                autoComplete="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="border-purple-400/30 bg-white/5 text-purple-50 placeholder:text-purple-200/40"
              />
            </div>
          </div>
        </div>

        {/* Consentimentos */}
        <section aria-label="Consentimentos" className="space-y-3">
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/25 bg-amber-400/5 p-3">
            <Checkbox
              id="consent-passport"
              checked={consentPassport}
              onCheckedChange={(v) => setConsentPassport(v === true)}
              className="mt-0.5 border-amber-400/50 data-[state=checked]:border-amber-400 data-[state=checked]:bg-amber-500"
            />
            <Label
              htmlFor="consent-passport"
              className="text-xs leading-relaxed text-purple-100"
            >
              Autorizo o compartilhamento dos dados do meu Passaporte Esportivo
              com o organizador desta oportunidade.{" "}
              <span className="font-bold text-amber-200">
                Consentimento expresso obrigatório.
              </span>
            </Label>
          </div>

          {isMinor ? (
            <div className="space-y-2 rounded-xl border border-purple-400/30 bg-purple-500/10 p-3">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="consent-guardian"
                  checked={consentGuardian}
                  onCheckedChange={(v) => setConsentGuardian(v === true)}
                  className="mt-0.5 border-purple-300/60 data-[state=checked]:border-purple-300 data-[state=checked]:bg-purple-600"
                />
                <Label
                  htmlFor="consent-guardian"
                  className="text-xs leading-relaxed text-purple-100"
                >
                  Confirmo que tenho autorização do responsável legal para esta
                  candidatura.
                </Label>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label
                    htmlFor="guardian-name"
                    className="text-xs text-purple-100"
                  >
                    Nome do responsável legal
                  </Label>
                  <Input
                    id="guardian-name"
                    autoComplete="off"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="border-purple-400/30 bg-white/5 text-purple-50"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="guardian-contact"
                    className="text-xs text-purple-100"
                  >
                    Contato do responsável (opcional)
                  </Label>
                  <Input
                    id="guardian-contact"
                    type="tel"
                    autoComplete="off"
                    value={guardianContact}
                    onChange={(e) => setGuardianContact(e.target.value)}
                    className="border-purple-400/30 bg-white/5 text-purple-50"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {errorMessage ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {errorMessage}
          </p>
        ) : null}

        <div className="flex items-center gap-3">
          <OpportunityHeroButton
            onClick={() => void handleSubmit()}
            disabled={!canSubmit || submitting}
            ariaLabel="Enviar candidatura"
            className="flex-1"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <ShieldCheck className="h-4 w-4" aria-hidden />
            )}
            {submitting ? "Enviando..." : "Enviar candidatura"}
          </OpportunityHeroButton>
        </div>
        <p className="text-center text-[11px] text-purple-200/50">
          Nenhum documento ou contato é publicado. O organizador vê apenas o que
          você autorizou.
        </p>
      </DialogContent>
    </Dialog>
  )
}

export default ApplicationModal
