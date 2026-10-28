import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  User,
  Bell,
  Lock,
  HelpCircle,
  LogOut,
  Moon,
  Sun,
  Laptop,
  CloudRain,
  Thermometer,
  Zap,
  GraduationCap,
  Camera,
  Film,
  Tv,
  Image as ImageIcon,
  Layers,
  Smartphone,
  Loader2,
  FileText,
  ShieldCheck,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Separator } from "@/components/ui/separator"
import { useTheme } from "next-themes"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { useWeatherStore } from "@/stores/useWeatherStore"
import { useScholarshipStore } from "@/stores/useScholarshipStore"
import { Label } from "@/components/ui/label"
import { useNostalgiaStore, NostalgiaPreset } from "@/stores/useNostalgiaStore"
import { useDepthStore } from "@/stores/useDepthStore"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import useSoundStore from "@/stores/useSoundStore"
import { useAuth } from "@/hooks/use-auth"
import { useAuthStore } from "@/stores/useAuthStore"
import { toast } from "sonner"
import { useLanguage } from "@/context/LanguageContext"
import { LanguageSelector } from "@/components/LanguageSelector"

export default function Settings() {
  const navigate = useNavigate()
  const { setTheme, theme } = useTheme()
  const { user, signOut } = useAuth()
  const { logout } = useAuthStore()
  const { t } = useLanguage()

  const [isLoading, setIsLoading] = useState(true)
  const weatherStore = useWeatherStore()
  const scholarshipStore = useScholarshipStore()

  const preferences = weatherStore?.preferences || {
    enabled: false,
    storm: false,
    heavyRain: false,
    intenseCold: false,
  }
  const toggleAll = weatherStore?.toggleAll || (() => {})
  const toggleType = weatherStore?.toggleType || (() => {})

  const scholarshipPrefs = scholarshipStore?.preferences || {
    notifications: false,
  }
  const toggleScholarshipNotifs =
    scholarshipStore?.toggleNotifications || (() => {})

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 100)
    return () => clearTimeout(timer)
  }, [])
  const {
    isEnabled: isNostalgiaEnabled,
    preset: nostalgiaPreset,
    toggle: toggleNostalgia,
    setPreset: setNostalgiaPreset,
  } = useNostalgiaStore()
  const {
    isEnabled: isDepthEnabled,
    intensity: depthIntensity,
    toggle: toggleDepth,
    setIntensity: setDepthIntensity,
  } = useDepthStore()
  const { notificationSoundsEnabled, setNotificationSoundsEnabled } =
    useSoundStore()

  const nostalgiaPresets: {
    id: NostalgiaPreset
    label: string
    icon: any
  }[] = [
    { id: "grain", label: "Granulado", icon: Film },
    { id: "retro", label: "Retro Tones", icon: Camera },
    { id: "vhs", label: "VHS", icon: Tv },
    { id: "90s", label: "Anos 90", icon: Zap },
    { id: "analog", label: "Analógico", icon: Camera },
    { id: "polaroid", label: "Polaroid", icon: ImageIcon },
  ]

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <div className="sticky top-0 bg-background z-20 p-4 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">{t("settings.title")}</h1>
        </div>
        <LanguageSelector variant="compact" align="end" />
      </div>

      <div className="p-4 space-y-6">
        {/* Seção Nova Dedicada: Idioma da Interface */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.languageSection")}
          </h3>
          <div className="px-2">
            <LanguageSelector variant="full" align="end" />
          </div>
        </div>

        <Separator />

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.appearance")}
          </h3>
          <div className="px-2 py-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    {theme === "light" && <Sun className="h-4 w-4" />}
                    {theme === "dark" && <Moon className="h-4 w-4" />}
                    {theme === "system" && <Laptop className="h-4 w-4" />}
                    {t("settings.theme")}
                  </span>
                  <span className="capitalize text-muted-foreground">
                    {theme === "system"
                      ? t("settings.themeSystem")
                      : theme === "dark"
                        ? t("settings.themeDark")
                        : t("settings.themeLight")}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => setTheme("light")}>
                  <Sun className="mr-2 h-4 w-4" />
                  {t("settings.themeLight")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("dark")}>
                  <Moon className="mr-2 h-4 w-4" />
                  {t("settings.themeDark")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("system")}>
                  <Laptop className="mr-2 h-4 w-4" />
                  {t("settings.themeSystem")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <Separator />

        {/* 3D Depth Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2 flex items-center gap-2">
            {t("settings.visualEffects")}
          </h3>
          <div className="px-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-500" />
                  <Label className="text-base">{t("settings.depth3d")}</Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("settings.depth3dDesc")}
                </p>
              </div>
              <Switch checked={isDepthEnabled} onCheckedChange={toggleDepth} />
            </div>

            {isDepthEnabled && (
              <div className="pt-2 space-y-3 animate-fade-in px-1">
                <div className="flex justify-between text-xs text-muted-foreground font-medium">
                  <span>{t("settings.depthSoft")}</span>
                  <span>{t("settings.depthIntense")}</span>
                </div>
                <Slider
                  value={[depthIntensity]}
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  onValueChange={(vals) => setDepthIntensity(vals[0])}
                  className="py-2"
                />
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Nostalgia Mode */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2 flex items-center gap-2">
            {t("settings.nostalgiaMode")}{" "}
            <Badge variant="secondary">{t("settings.nostalgiaBadge")}</Badge>
          </h3>

          <div className="px-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">
                  {t("settings.activateRetroFilters")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("settings.retroFiltersDesc")}
                </p>
              </div>
              <Switch
                checked={isNostalgiaEnabled}
                onCheckedChange={toggleNostalgia}
              />
            </div>

            {isNostalgiaEnabled && (
              <div className="grid grid-cols-2 gap-2 animate-fade-in">
                {nostalgiaPresets.map((p) => (
                  <Button
                    key={p.id}
                    variant={nostalgiaPreset === p.id ? "default" : "outline"}
                    size="sm"
                    className={cn(
                      "justify-start h-10",
                      nostalgiaPreset === p.id && "border-primary",
                    )}
                    onClick={() => setNostalgiaPreset(p.id)}
                  >
                    <p.icon className="mr-2 h-4 w-4" />
                    {p.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Sound Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2 flex items-center gap-2">
            {t("settings.soundsAlerts")}
          </h3>
          <div className="px-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <Label className="text-base">
                    {t("settings.notificationSounds")}
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("settings.notificationSoundsDesc")}
                </p>
              </div>
              <Switch
                checked={notificationSoundsEnabled}
                onCheckedChange={setNotificationSoundsEnabled}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Scholarships Alerts Section */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.opportunities")}
          </h3>

          <div className="px-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-emerald-500" />
                  <Label className="text-base">
                    {t("settings.newScholarships")}
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("settings.newScholarshipsDesc")}
                </p>
              </div>
              <Switch
                checked={scholarshipPrefs.notifications}
                onCheckedChange={toggleScholarshipNotifs}
              />
            </div>
          </div>
        </div>

        <Separator />

        <div className="space-y-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.weatherAlerts")}
          </h3>

          <div className="px-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base">
                  {t("settings.weatherNotifs")}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t("settings.weatherNotifsDesc")}
                </p>
              </div>
              <Switch
                checked={preferences.enabled}
                onCheckedChange={toggleAll}
              />
            </div>

            {preferences.enabled && (
              <div className="pl-4 space-y-4 border-l-2 border-border/50 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-yellow-500" />
                    <Label className="font-normal">
                      {t("settings.weatherStorm")}
                    </Label>
                  </div>
                  <Switch
                    checked={preferences.storm}
                    onCheckedChange={(c) => toggleType("storm", c)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CloudRain className="h-4 w-4 text-blue-500" />
                    <Label className="font-normal">
                      {t("settings.weatherHeavyRain")}
                    </Label>
                  </div>
                  <Switch
                    checked={preferences.heavyRain}
                    onCheckedChange={(c) => toggleType("heavyRain", c)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-cyan-500" />
                    <Label className="font-normal">
                      {t("settings.weatherIntenseCold")}
                    </Label>
                  </div>
                  <Switch
                    checked={preferences.intenseCold}
                    onCheckedChange={(c) => toggleType("intenseCold", c)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <Separator />

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.system")}
          </h3>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
            onClick={() => navigate("/settings/pwa")}
          >
            <Smartphone className="h-5 w-5" /> {t("settings.pwaSettings")}
          </Button>
        </div>

        <Separator />

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.account")}
          </h3>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
            onClick={() => navigate("/profile/me")}
          >
            <User className="h-5 w-5" /> {t("settings.editProfile")}
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
          >
            <Bell className="h-5 w-5" /> {t("settings.generalNotifs")}
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
            onClick={() => navigate("/settings/privacy")}
          >
            <Lock className="h-5 w-5" />{" "}
            {t("settings.privacySecurityBiometrics")}
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-between h-12 px-4 text-base font-normal"
            onClick={() => navigate("/goplay-id")}
          >
            <div className="flex items-center gap-3">
              <Camera className="h-5 w-5 text-primary" />
              <div className="flex flex-col items-start text-left">
                <span className="font-medium text-sm">
                  {t("settings.goplayIdCapture")}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {t("settings.facialCaptureDesc")}
                </span>
              </div>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] font-semibold border-gold/40 text-gold bg-gold/10"
            >
              {t("settings.prototypeBadge")}
            </Badge>
          </Button>
        </div>

        <Separator />

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-muted-foreground uppercase px-2">
            {t("settings.supportLegal")}
          </h3>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
            onClick={() => navigate("/terms")}
          >
            <FileText className="h-5 w-5 text-primary" />{" "}
            {t("settings.termsOfUse")}
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
            onClick={() => navigate("/privacy")}
          >
            <ShieldCheck className="h-5 w-5 text-emerald-500" />{" "}
            {t("settings.privacyPolicyLgpd")}
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start h-12 gap-3 text-base font-normal"
          >
            <HelpCircle className="h-5 w-5" /> {t("settings.helpFaq")}
          </Button>
        </div>

        <Separator />

        <Button
          variant="ghost"
          className="w-full justify-start h-12 gap-3 text-base font-medium text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={async () => {
            try {
              // Deactivate push notifications on this device before signing out
              const { pushNotificationService } = await import(
                "@/services/push-notifications"
              )
              await pushNotificationService.handleLogout(user?.id)
            } catch {
              /* non-blocking push cleanup */
            }
            try {
              await signOut({ scope: "local" })
            } catch {
              logout()
            }
            toast.success(t("topbar.loggedOutSuccess"))
            navigate("/login", { replace: true })
          }}
        >
          <LogOut className="h-5 w-5" /> {t("settings.signOut")}
        </Button>
      </div>
    </div>
  )
}
