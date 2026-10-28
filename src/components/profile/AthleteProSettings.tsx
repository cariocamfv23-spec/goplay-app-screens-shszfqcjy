import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useT } from "@/context/LanguageContext"
import { proUnlockService, type ProfileUnlockItem } from "@/services/pro-unlock"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { toast } from "sonner"
import {
  ShieldCheck,
  Users,
  Loader2,
  Building2,
  UserCheck,
  Ban,
  Check,
  RefreshCw,
} from "lucide-react"

interface AthleteProSettingsProps {
  athleteId: string
  initialProEnabled?: boolean
  onToggleChange?: (enabled: boolean) => void
}

export function AthleteProSettings({
  athleteId,
  initialProEnabled = false,
  onToggleChange,
}: AthleteProSettingsProps) {
  const { profile: myProfile, refreshProfile } = useAuth()
  const { t } = useT()

  const [proEnabled, setProEnabled] = useState(
    myProfile?.pro_info_enabled ?? initialProEnabled,
  )
  const [updatingToggle, setUpdatingToggle] = useState(false)
  const [unlocks, setUnlocks] = useState<ProfileUnlockItem[]>([])
  const [loadingUnlocks, setLoadingUnlocks] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    if (myProfile?.pro_info_enabled !== undefined) {
      setProEnabled(Boolean(myProfile.pro_info_enabled))
    }
  }, [myProfile?.pro_info_enabled])

  const loadUnlocks = useCallback(async () => {
    if (!athleteId) return
    setLoadingUnlocks(true)
    const { data } = await proUnlockService.getAthleteUnlocks(athleteId)
    setUnlocks(data)
    setLoadingUnlocks(false)
  }, [athleteId])

  useEffect(() => {
    if (athleteId) {
      loadUnlocks()
    }
  }, [athleteId, loadUnlocks])

  const handleToggle = async (checked: boolean) => {
    setUpdatingToggle(true)
    try {
      const { success, error } = await proUnlockService.setProInfoEnabled(
        athleteId,
        checked,
      )
      if (error || !success) {
        toast.error(error?.message || t("profile.proUnlock.proToggleError"))
      } else {
        setProEnabled(checked)
        onToggleChange?.(checked)
        await refreshProfile()
        toast.success(t("profile.proUnlock.proToggleSuccess"))
      }
    } catch {
      toast.error(t("profile.proUnlock.proToggleError"))
    } finally {
      setUpdatingToggle(false)
    }
  }

  const handleRevoke = async (unlockId: string) => {
    setProcessingId(unlockId)
    try {
      const { success, error } = await proUnlockService.revokeUnlock(unlockId)
      if (error || !success) {
        toast.error(error?.message || t("profile.proUnlock.revokeError"))
      } else {
        toast.success(t("profile.proUnlock.revokeSuccess"))
        setUnlocks((prev) =>
          prev.map((item) =>
            item.id === unlockId ? { ...item, status: "revoked" } : item,
          ),
        )
      }
    } catch {
      toast.error(t("profile.proUnlock.revokeError"))
    } finally {
      setProcessingId(null)
    }
  }

  const handleReactivate = async (unlockId: string) => {
    setProcessingId(unlockId)
    try {
      const { success, error } =
        await proUnlockService.reactivateUnlock(unlockId)
      if (error || !success) {
        toast.error(error?.message || "Erro ao reativar acesso.")
      } else {
        toast.success("Acesso profissional reativado.")
        setUnlocks((prev) =>
          prev.map((item) =>
            item.id === unlockId ? { ...item, status: "active" } : item,
          ),
        )
      }
    } catch {
      toast.error("Erro ao reativar acesso.")
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <Card className="mb-6 overflow-hidden border border-border/60 bg-card/60 backdrop-blur-sm shadow-sm">
      <CardContent className="p-4 space-y-5">
        {/* Toggle Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5 rounded-xl bg-secondary/30 border border-border/50">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h4 className="text-sm font-bold text-foreground">
                {t("profile.proUnlock.athleteSettingsTitle")}
              </h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-md">
              {t("profile.proUnlock.athleteSettingsDesc")}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
            {updatingToggle && (
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            )}
            <Switch
              checked={proEnabled}
              onCheckedChange={handleToggle}
              disabled={updatingToggle}
              aria-label={t("profile.proUnlock.athleteToggleLabel")}
            />
            <span className="text-xs font-semibold text-foreground">
              {proEnabled ? "Ativado" : "Desativado"}
            </span>
          </div>
        </div>

        {/* Authorized Accessors Section */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t("profile.proUnlock.authorizedAccessorsTitle")}
              </h4>
              <Badge variant="outline" className="text-[10px] ml-1">
                {unlocks.length}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={loadUnlocks}
              disabled={loadingUnlocks}
              className="h-7 text-xs text-muted-foreground hover:text-foreground"
            >
              <RefreshCw
                className={`w-3 h-3 mr-1 ${
                  loadingUnlocks ? "animate-spin" : ""
                }`}
              />
              Atualizar
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            {t("profile.proUnlock.authorizedAccessorsDesc")}
          </p>

          {loadingUnlocks && (
            <div className="py-4 flex justify-center text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          )}

          {!loadingUnlocks && unlocks.length === 0 && (
            <div className="p-4 rounded-xl border border-dashed border-border/60 bg-secondary/10 text-center text-xs text-muted-foreground">
              {t("profile.proUnlock.noAccessorsYet")}
            </div>
          )}

          {!loadingUnlocks && unlocks.length > 0 && (
            <div className="space-y-2">
              {unlocks.map((item) => {
                const profile = item.accessor_profile
                const isRevoked = item.status === "revoked"
                const isProcessing = processingId === item.id

                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-secondary/20 border border-border/40 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-9 w-9 shrink-0 border border-border/50">
                        <AvatarImage src={profile?.avatar_url || undefined} />
                        <AvatarFallback>
                          {profile?.full_name?.[0] || "C"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-xs truncate text-foreground">
                            {profile?.full_name || "Clube / Treinador"}
                          </span>
                          <Badge
                            variant="secondary"
                            className={`text-[9px] px-1.5 py-0 uppercase ${
                              isRevoked
                                ? "bg-destructive/10 text-destructive border border-destructive/20"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            }`}
                          >
                            {isRevoked
                              ? t("profile.proUnlock.revokedBadge")
                              : t("profile.proUnlock.activeBadge")}
                          </Badge>
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {profile?.club_name ||
                            (profile?.account_type === "coach"
                              ? "Treinador Técnico"
                              : "Clube Esportivo")}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isRevoked ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleReactivate(item.id)}
                          disabled={isProcessing}
                          className="h-7 text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                        >
                          {isProcessing ? (
                            <Loader2 className="w-3 h-3 animate-spin mr-1" />
                          ) : (
                            <Check className="w-3 h-3 mr-1" />
                          )}
                          Restaurar
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevoke(item.id)}
                          disabled={isProcessing}
                          className="h-7 text-xs border-destructive/30 text-destructive hover:bg-destructive/10"
                        >
                          {isProcessing ? (
                            <Loader2 className="w-3 h-3 animate-spin mr-1" />
                          ) : (
                            <Ban className="w-3 h-3 mr-1" />
                          )}
                          {t("profile.proUnlock.revokeBtn")}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
