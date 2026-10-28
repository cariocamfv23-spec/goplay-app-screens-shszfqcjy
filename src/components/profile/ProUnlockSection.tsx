import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"
import { proUnlockService, type AthleteProDetails } from "@/services/pro-unlock"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Sparkles,
  Award,
  Target,
  CheckCircle2,
  Mail,
  Loader2,
  AlertCircle,
  Clock,
  Eye,
} from "lucide-react"

interface ProUnlockSectionProps {
  athleteId: string
  athleteName: string
}

export function ProUnlockSection({
  athleteId,
  athleteName,
}: ProUnlockSectionProps) {
  const { user: authUser, profile: myProfile } = useAuth()
  const { t } = useT()

  const [loading, setLoading] = useState(true)
  const [details, setDetails] = useState<AthleteProDetails | null>(null)
  const [unlocking, setUnlocking] = useState(false)
  const [contacting, setContacting] = useState(false)
  const [contactSent, setContactSent] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isClubOrCoach =
    myProfile?.account_type === "club" || myProfile?.account_type === "coach"

  const loadProDetails = useCallback(async () => {
    if (!athleteId || !authUser || !isClubOrCoach) return
    setLoading(true)
    setErrorMessage(null)
    const { data, error } =
      await proUnlockService.getAthleteProDetails(athleteId)
    if (error) {
      setErrorMessage(error.message)
    } else {
      setDetails(data)
    }
    setLoading(false)
  }, [athleteId, authUser, isClubOrCoach])

  useEffect(() => {
    if (isClubOrCoach && authUser && athleteId) {
      loadProDetails()
    }
  }, [athleteId, isClubOrCoach, authUser, loadProDetails])

  // Only render for authenticated clubs and coaches viewing an athlete
  if (!authUser || !isClubOrCoach) {
    return null
  }

  const handleUnlock = async () => {
    setUnlocking(true)
    try {
      const { data, error } = await proUnlockService.requestProUnlock(athleteId)
      if (error || !data?.ok) {
        const msg =
          error?.message || data?.error || t("profile.proUnlock.unlockError")
        toast.error(msg)
      } else {
        toast.success(t("profile.proUnlock.unlockSuccess"))
        await loadProDetails()
      }
    } catch {
      toast.error(t("profile.proUnlock.unlockError"))
    } finally {
      setUnlocking(false)
    }
  }

  const handleContact = async () => {
    setContacting(true)
    try {
      const { data, error } =
        await proUnlockService.requestProContact(athleteId)
      if (error) {
        toast.error(error.message || t("profile.proUnlock.contactError"))
      } else if (data?.reason === "minor") {
        toast.error(t("profile.proUnlock.contactMinorRefusal"))
      } else if (data?.already_requested) {
        setContactSent(true)
        toast.info(t("profile.proUnlock.contactAlreadySent"))
      } else if (data?.ok) {
        setContactSent(true)
        toast.success(t("profile.proUnlock.contactSuccess"))
      } else {
        toast.error(t("profile.proUnlock.contactError"))
      }
    } catch {
      toast.error(t("profile.proUnlock.contactError"))
    } finally {
      setContacting(false)
    }
  }

  return (
    <Card className="mb-6 overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-background via-card to-secondary/30 shadow-md">
      {/* Premium Header with Test Mode Badge */}
      <div className="bg-gradient-to-r from-primary/15 via-gold/15 to-primary/10 px-4 py-3 border-b border-border/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/20 text-primary">
            <Sparkles className="w-4 h-4 text-gold" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground tracking-tight flex items-center gap-1.5">
              {t("profile.proUnlock.sectionTitle")}
            </h3>
            <p className="text-[10px] text-muted-foreground">
              {t("profile.proUnlock.testModeNotice")}
            </p>
          </div>
        </div>

        <Badge
          variant="secondary"
          className="bg-gold text-black border-none text-[10px] font-black uppercase tracking-wider px-2 py-0.5 shadow-sm"
        >
          {t("profile.proUnlock.testModeBadge")}
        </Badge>
      </div>

      <CardContent className="p-4 space-y-4">
        {/* Loading State */}
        {loading && (
          <div className="py-6 flex flex-col items-center justify-center text-muted-foreground gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-xs">
              Carregando permissões profissionais...
            </span>
          </div>
        )}

        {/* Error Fallback */}
        {!loading && errorMessage && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadProDetails}
              className="h-7 text-xs bg-background"
            >
              Tentar novamente
            </Button>
          </div>
        )}

        {/* Minor Badge Indicator (always shown if minor is detected) */}
        {!loading && details?.is_minor && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">
                {t("profile.proUnlock.minorBadge")}
              </span>
              <p className="text-[11px] opacity-90 mt-0.5">
                {t("profile.proUnlock.minorNotice")}
              </p>
            </div>
          </div>
        )}

        {/* STATE 1: LOCKED (No active unlock) */}
        {!loading && !details?.has_unlock && (
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-secondary/30 border border-border/50">
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                <Lock className="w-5 h-5 text-gold" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-foreground">
                  {t("profile.proUnlock.lockedTitle")}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("profile.proUnlock.lockedDescription")}
                </p>
              </div>
            </div>

            <Button
              onClick={handleUnlock}
              disabled={unlocking}
              className="w-full bg-primary hover:bg-primary/90 text-white font-semibold shadow-md flex items-center justify-center gap-2 h-10"
            >
              {unlocking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("profile.proUnlock.unlocking")}</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>{t("profile.proUnlock.unlockBtn")}</span>
                </>
              )}
            </Button>
          </div>
        )}

        {/* STATE 2: UNLOCKED BUT ATHLETE PRO_INFO_ENABLED IS FALSE (Awaiting authorization) */}
        {!loading && details?.has_unlock && !details.authorized && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/60 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-foreground">
                    {t("profile.proUnlock.waitingAuthorizationTitle")}
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] border-amber-500/40 text-amber-600 dark:text-amber-400"
                  >
                    Pendente
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("profile.proUnlock.waitingAuthorizationDesc")}
                </p>
              </div>
            </div>

            {/* Contact button is available even while pro details are pending authorization */}
            <div className="pt-1">
              <Button
                onClick={handleContact}
                disabled={contacting || contactSent || details.is_minor}
                variant="outline"
                className="w-full border-primary/30 text-foreground hover:bg-primary/5 flex items-center justify-center gap-2 h-10 font-semibold"
              >
                {contacting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("profile.proUnlock.contacting")}</span>
                  </>
                ) : contactSent ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>Solicitação Enviada</span>
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4 text-primary" />
                    <span>{t("profile.proUnlock.contactBtn")}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* STATE 3: UNLOCKED AND AUTHORIZED (Show pro sports details) */}
        {!loading && details?.has_unlock && details.authorized && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-foreground">
                  {t("profile.proUnlock.proDetailsTitle")}
                </span>
              </div>
              <Badge
                variant="secondary"
                className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
              >
                Autorizado
              </Badge>
            </div>

            {/* Fields */}
            <div className="space-y-3 text-xs bg-secondary/20 p-3 rounded-xl border border-border/40">
              {details.previous_clubs ? (
                <div className="flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.previousClubs")}
                    </span>
                    <span className="text-foreground leading-relaxed">
                      {details.previous_clubs}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 opacity-60">
                  <Award className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.previousClubs")}
                    </span>
                    <span className="text-muted-foreground italic">
                      Não informado pelo atleta.
                    </span>
                  </div>
                </div>
              )}

              {details.sports_goals ? (
                <div className="flex items-start gap-2.5 pt-2 border-t border-border/30">
                  <Target className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.sportsGoals")}
                    </span>
                    <span className="text-foreground leading-relaxed">
                      {details.sports_goals}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 pt-2 border-t border-border/30 opacity-60">
                  <Target className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.sportsGoals")}
                    </span>
                    <span className="text-muted-foreground italic">
                      Não informado pelo atleta.
                    </span>
                  </div>
                </div>
              )}

              {details.experience ? (
                <div className="flex items-start gap-2.5 pt-2 border-t border-border/30">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.experience")}
                    </span>
                    <span className="text-foreground leading-relaxed">
                      {details.experience}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 pt-2 border-t border-border/30 opacity-60">
                  <CheckCircle2 className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-muted-foreground uppercase text-[10px] block">
                      {t("profile.experience")}
                    </span>
                    <span className="text-muted-foreground italic">
                      Não informado pelo atleta.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Contact Action */}
            <Button
              onClick={handleContact}
              disabled={contacting || contactSent || details.is_minor}
              className="w-full bg-primary hover:bg-primary/90 text-white font-semibold shadow-md flex items-center justify-center gap-2 h-10"
            >
              {contacting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t("profile.proUnlock.contacting")}</span>
                </>
              ) : contactSent ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Solicitação Enviada</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  <span>{t("profile.proUnlock.contactBtn")}</span>
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
