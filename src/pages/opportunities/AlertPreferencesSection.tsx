// C4 — Preferências de alerta dentro da Central: lê/grava via RPC
// alert_preferences_get / alert_preferences_upsert. Reaproveita o sistema de
// notificações existente (não cria segundo sistema). Interfaces nomeadas
// multilinha — formatter-proof.
import { useCallback, useEffect, useState } from "react"
import { BellRing, Loader2, Save } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  opportunitiesIntelligenceService,
  type SportAlertPreferences,
} from "@/services/opportunities-intelligence"

interface AlertPreferencesSectionProps {
  noop?: never
}

interface FrequencyOption {
  value: SportAlertPreferences["frequency"]
  label: string
}

const FREQUENCY_OPTIONS: FrequencyOption[] = [
  { value: "instantaneo", label: "Instantâneo" },
  { value: "diario", label: "Diário (resumo)" },
  { value: "semanal", label: "Semanal (resumo)" },
]

function toTagList(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
}

export default function AlertPreferencesSection(
  _props: AlertPreferencesSectionProps,
) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [prefs, setPrefs] = useState<SportAlertPreferences>({
    alerts_enabled: true,
    sports: [],
    categories: [],
    opportunity_types: [],
    state: null,
    city: null,
    radius_km: 50,
    frequency: "instantaneo",
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await opportunitiesIntelligenceService.getAlertPreferences()
    if (result.error) {
      setError(result.error)
    } else if (result.data) {
      setPrefs(result.data)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const save = async () => {
    setSaving(true)
    setError(null)
    setSavedFlash(false)
    const result =
      await opportunitiesIntelligenceService.upsertAlertPreferences({
        alerts_enabled: prefs.alerts_enabled,
        sports: prefs.sports,
        categories: prefs.categories,
        opportunity_types: prefs.opportunity_types,
        state: prefs.state,
        city: prefs.city,
        radius_km: prefs.radius_km,
        frequency: prefs.frequency,
      })
    setSaving(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 2500)
  }

  return (
    <section
      aria-label="Preferências de alerta de oportunidades"
      className="rounded-2xl border border-amber-300/30 bg-gradient-to-b from-white/10 to-white/5 p-4 sm:p-5"
    >
      <header className="flex items-center gap-2">
        <BellRing className="h-5 w-5 shrink-0 text-amber-300" aria-hidden />
        <div>
          <h2 className="text-sm font-bold text-foreground sm:text-base">
            Alertas de oportunidades
          </h2>
          <p className="text-xs text-purple-200/80">
            Avisamos quando surgir vaga do seu interesse.
          </p>
        </div>
      </header>

      {loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-purple-200/80">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Carregando preferências...
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Label
              htmlFor="alerts-enabled"
              className="text-sm font-medium text-foreground"
            >
              Alertas ativados
            </Label>
            <Switch
              id="alerts-enabled"
              checked={prefs.alerts_enabled}
              onCheckedChange={(checked) =>
                setPrefs((prev) => ({ ...prev, alerts_enabled: checked }))
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="pref-sports"
              className="text-sm font-medium text-foreground"
            >
              Modalidades de interesse
            </Label>
            <input
              id="pref-sports"
              type="text"
              value={prefs.sports.join(", ")}
              onChange={(event) =>
                setPrefs((prev) => ({
                  ...prev,
                  sports: toTagList(event.target.value),
                }))
              }
              placeholder="Ex.: Futebol, Vôlei"
              disabled={!prefs.alerts_enabled}
              className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="pref-categories"
              className="text-sm font-medium text-foreground"
            >
              Categorias
            </Label>
            <input
              id="pref-categories"
              type="text"
              value={prefs.categories.join(", ")}
              onChange={(event) =>
                setPrefs((prev) => ({
                  ...prev,
                  categories: toTagList(event.target.value),
                }))
              }
              placeholder="Ex.: Sub-17, Adulto"
              disabled={!prefs.alerts_enabled}
              className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="pref-types"
              className="text-sm font-medium text-foreground"
            >
              Tipos de oportunidade
            </Label>
            <input
              id="pref-types"
              type="text"
              value={prefs.opportunity_types.join(", ")}
              onChange={(event) =>
                setPrefs((prev) => ({
                  ...prev,
                  opportunity_types: toTagList(event.target.value),
                }))
              }
              placeholder="Ex.: Peneira, Bolsa"
              disabled={!prefs.alerts_enabled}
              className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor="pref-state"
                className="text-sm font-medium text-foreground"
              >
                Estado
              </Label>
              <input
                id="pref-state"
                type="text"
                value={prefs.state ?? ""}
                onChange={(event) =>
                  setPrefs((prev) => ({
                    ...prev,
                    state: event.target.value || null,
                  }))
                }
                placeholder="SP"
                disabled={!prefs.alerts_enabled}
                className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="pref-city"
                className="text-sm font-medium text-foreground"
              >
                Cidade
              </Label>
              <input
                id="pref-city"
                type="text"
                value={prefs.city ?? ""}
                onChange={(event) =>
                  setPrefs((prev) => ({
                    ...prev,
                    city: event.target.value || null,
                  }))
                }
                placeholder="São Paulo"
                disabled={!prefs.alerts_enabled}
                className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground placeholder:text-purple-200/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="pref-radius"
              className="text-sm font-medium text-foreground"
            >
              Raio: {prefs.radius_km} km
            </Label>
            <input
              id="pref-radius"
              type="range"
              min={5}
              max={300}
              step={5}
              value={prefs.radius_km}
              onChange={(event) =>
                setPrefs((prev) => ({
                  ...prev,
                  radius_km: Number(event.target.value),
                }))
              }
              disabled={!prefs.alerts_enabled}
              className="w-full accent-amber-400"
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="pref-frequency"
              className="text-sm font-medium text-foreground"
            >
              Frequência
            </Label>
            <select
              id="pref-frequency"
              value={prefs.frequency}
              onChange={(event) =>
                setPrefs((prev) => ({
                  ...prev,
                  frequency: event.target
                    .value as SportAlertPreferences["frequency"],
                }))
              }
              disabled={!prefs.alerts_enabled}
              className="h-10 w-full rounded-xl border border-purple-400/30 bg-[#160f2b] px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
            >
              {FREQUENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200"
            >
              {error}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-800 via-amber-600 to-amber-500 px-5 text-sm font-bold text-white shadow-[0_4px_18px_rgba(245,158,11,0.35)] transition-transform motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Save className="h-4 w-4" aria-hidden />
            )}
            {savedFlash ? "Preferências salvas!" : "Salvar preferências"}
          </button>
        </div>
      )}
    </section>
  )
}
