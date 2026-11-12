import {
  ArrowLeft,
  ShoppingCart,
  Settings,
  Palette,
  Sun,
  Moon,
  MoonStar,
  Check,
  User,
  MessageSquare,
  LogOut,
  CreditCard,
  Sparkles,
  CassetteTape,
  Tv,
  Film,
  Terminal,
  Trophy,
  Swords,
  Map,
  Lock,
  Eye,
  Shield,
  ShieldCheck,
  FileText,
} from "lucide-react"
import { useEffect } from "react"
import { useNavigate, useLocation, Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Logo } from "@/components/Logo"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import { useTheme } from "next-themes"
import { useThemeStore } from "@/stores/useThemeStore"
import { mockCurrentUser } from "@/lib/data"
import { NotificationMenu } from "@/components/NotificationMenu"
import { AthleteAura } from "@/components/AthleteAura"
import { useNostalgiaStore, NostalgiaPreset } from "@/stores/useNostalgiaStore"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { usePrivacyStore } from "@/stores/usePrivacyStore"
import { useAuthStore } from "@/stores/useAuthStore"
import { useAuth } from "@/hooks/use-auth"
import { COPA_2026_ENABLED } from "@/lib/features"
import { LanguageSelector } from "@/components/LanguageSelector"
import { useLanguage } from "@/context/LanguageContext"
import { GoplayUniverseButton } from "@/components/GoplayPlanetIcon"

export function TopBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setTheme, theme } = useTheme()
  const { color, setColor } = useThemeStore()
  const { isEnabled, toggle, preset, setPreset } = useNostalgiaStore()
  const { isPreviewLocked, setIsPreviewLocked } = usePrivacyStore()
  const { user, profile, signOut } = useAuth()
  const { logout } = useAuthStore()
  const { t } = useLanguage()

  const isMarket = location.pathname.includes("/marketplace")
  const isMove = location.pathname === "/move"

  // Pages where we don't show the back button (Main tabs and Landing Page)
  const showBack =
    location.pathname !== "/" &&
    location.pathname !== "/home" &&
    location.pathname !== "/universe" &&
    location.pathname !== "/move" &&
    location.pathname !== "/explore" &&
    location.pathname !== "/messages" &&
    location.pathname !== "/jobs" &&
    location.pathname !== "/marketplace" &&
    location.pathname !== "/store" &&
    location.pathname !== "/infinity-hub"

  const handleSelectPreset = (newPreset: NostalgiaPreset) => {
    setPreset(newPreset)
    if (!isEnabled) {
      toggle(true)
    }
    toast.success(t("topbar.nostalgiaApplied"), {
      description: t("topbar.nostalgiaFilterActive", {
        preset: newPreset.toUpperCase(),
      }),
      icon: <Sparkles className="w-4 h-4 text-gold" />,
    })
  }

  const handleSelectNoiteSerenity = () => setTheme("noite-serenity")

  const handleDisable = () => {
    toggle(false)
    toast.info(t("topbar.nostalgiaDisabled"), {
      description: t("topbar.nostalgiaReturningModern"),
    })
  }

  const handleLogout = async () => {
    try {
      await signOut({ scope: "local" })
    } catch {
      logout()
    }
    navigate("/login", { replace: true })
    toast.success(t("topbar.loggedOutSuccess"))
  }

  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || mockCurrentUser.name
  const displayEmail = user?.email || mockCurrentUser.username

  return (
    <div
      className={cn(
        "sticky top-0 z-40 w-full h-16 bg-background/80 backdrop-blur-xl border-b border-border/40 flex items-center justify-between px-4 transition-all shadow-sm",
        isMove &&
          "bg-black/90 border-white/10 text-white [&_*]:text-white/90 [&_.text-muted-foreground]:text-white/60",
      )}
    >
      <div className="flex items-center gap-3">
        {showBack && (
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 hover:bg-secondary/50 rounded-full"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}

        <Link
          to={location.pathname === "/" ? "/" : "/home"}
          className="flex items-center py-2 transition-opacity hover:opacity-80"
        >
          {/* Main Logo in TopBar has seasonal elements DISABLED to prevent leaking into internal UI */}
          <Logo className="h-8 text-xl" enableSeasonal={false} />
        </Link>
      </div>

      <div className="flex items-center gap-1">
        {/* Ícone Extraordinário do Universo GoPlay (Planeta girando continuamente + aceleração no toque) */}
        <GoplayUniverseButton variant="topbar" />

        {/* Seletor Global Premium de Idiomas GoPlay (Roxo Serenity + Dourado Soft) */}
        <LanguageSelector variant="icon" isMoveTheme={isMove} align="end" />

        {isMarket && (
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-secondary/50"
            onClick={() => navigate("/marketplace/cart")}
          >
            <ShoppingCart className="h-5 w-5" />
          </Button>
        )}

        {/* Nostalgia Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full transition-all duration-500 relative group",
                isEnabled
                  ? "bg-gold/10 text-gold hover:bg-gold/20"
                  : "hover:bg-secondary/50 text-muted-foreground hover:text-gold",
                isMove && !isEnabled && "text-white/70 hover:bg-white/10",
              )}
              title="Modo Nostalgia"
            >
              <Sparkles
                className={cn(
                  "h-5 w-5 transition-transform duration-500",
                  isEnabled ? "rotate-12 scale-110" : "group-hover:scale-110",
                )}
              />
              {isEnabled && (
                <span className="absolute inset-0 rounded-full animate-ping bg-gold/20 opacity-75 duration-1000" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{t("topbar.nostalgiaStudio")}</DropdownMenuLabel>
            <DropdownMenuSeparator />

            {isEnabled && (
              <>
                <DropdownMenuItem
                  onClick={handleDisable}
                  className="text-red-500 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/30 font-medium"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t("topbar.disableEffects")}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}

            <DropdownMenuItem onClick={() => handleSelectPreset("cassette")}>
              <CassetteTape className="mr-2 h-4 w-4" />
              <span>{t("topbar.cassette")}</span>
              {preset === "cassette" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSelectPreset("vhs")}>
              <Tv className="mr-2 h-4 w-4" />
              <span>{t("topbar.vhs")}</span>
              {preset === "vhs" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSelectPreset("90s")}>
              <Sparkles className="mr-2 h-4 w-4" />
              <span>{t("topbar.pop90s")}</span>
              {preset === "90s" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSelectPreset("retro")}>
              <Film className="mr-2 h-4 w-4" />
              <span>{t("topbar.classicCamera")}</span>
              {preset === "retro" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSelectPreset("digital")}>
              <Terminal className="mr-2 h-4 w-4" />
              <span>{t("topbar.retroDigital")}</span>
              {preset === "digital" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs">
              {t("topbar.specialThemes")}
            </DropdownMenuLabel>

            <DropdownMenuItem onClick={() => handleSelectPreset("pele")}>
              <Trophy className="mr-2 h-4 w-4 text-yellow-500" />
              <span>{t("topbar.soccer80s")}</span>
              {preset === "pele" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => handleSelectPreset("ali")}>
              <Swords className="mr-2 h-4 w-4 text-zinc-500" />
              <span>{t("topbar.boxingVintage")}</span>
              {preset === "ali" && isEnabled && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "rounded-full hover:bg-secondary/50",
                isMove && "hover:bg-white/10",
              )}
              title={t("topbar.appearance")}
            >
              <Palette className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{t("topbar.appearance")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setTheme("light")}>
              <Sun className="mr-2 h-4 w-4" />
              <span>{t("topbar.light")}</span>
              {theme === "light" && <Check className="ml-auto h-4 w-4" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("dark")}>
              <Moon className="mr-2 h-4 w-4" />
              <span>{t("topbar.dark")}</span>
              {theme === "dark" && <Check className="ml-auto h-4 w-4" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSelectNoiteSerenity}>
              <MoonStar className="mr-2 h-4 w-4" />
              <span>{t("topbar.noiteSerenity")}</span>
              {theme === "noite-serenity" && (
                <Check className="ml-auto h-4 w-4" />
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <Palette className="mr-2 h-4 w-4" />
                <span>{t("topbar.moreColors")}</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem onClick={() => setColor("default")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-[hsl(263.4,70%,50.4%)]" />
                  <span>{t("topbar.colorPurple")}</span>
                  {color === "default" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("blue")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-blue-600" />
                  <span>{t("topbar.colorBlue")}</span>
                  {color === "blue" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("green")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-green-600" />
                  <span>{t("topbar.colorGreen")}</span>
                  {color === "green" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("orange")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-orange-600" />
                  <span>{t("topbar.colorOrange")}</span>
                  {color === "orange" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("red")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-red-600" />
                  <span>{t("topbar.colorRed")}</span>
                  {color === "red" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("rose")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-rose-600" />
                  <span>{t("topbar.colorRose")}</span>
                  {color === "rose" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("gold")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-[hsl(43,84%,49%)]" />
                  <span>{t("topbar.colorGold")}</span>
                  {color === "gold" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("deep-purple")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-[hsl(263,60%,38%)]" />
                  <span>{t("topbar.colorDeepPurple")}</span>
                  {color === "deep-purple" && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("turquoise")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-[hsl(172,66%,34%)]" />
                  <span>{t("topbar.colorTurquoise")}</span>
                  {color === "turquoise" && (
                    <Check className="ml-auto h-4 w-4" />
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setColor("magenta")}>
                  <div className="mr-2 h-4 w-4 rounded-full bg-[hsl(320,76%,44%)]" />
                  <span>{t("topbar.colorMagenta")}</span>
                  {color === "magenta" && <Check className="ml-auto h-4 w-4" />}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>

        <NotificationMenu />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={cn(
                "relative h-10 w-10 rounded-full ml-1",
                isMove && "hover:bg-white/10",
              )}
            >
              <AthleteAura
                profile={{
                  ...mockCurrentUser,
                  name: displayName,
                  avatar: profile?.avatar_url || mockCurrentUser.avatar,
                }}
                size="sm"
                disableAnimation={false}
              >
                <Avatar className="h-9 w-9 border-2 border-border/50 hover:border-primary transition-colors">
                  <AvatarImage
                    src={profile?.avatar_url || mockCurrentUser.avatar}
                    alt={displayName}
                  />
                  <AvatarFallback>
                    {displayName.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </AthleteAura>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {displayName}
                </p>
                <p className="text-xs leading-none text-muted-foreground truncate">
                  {displayEmail}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            {/* Profile Views Entry with Admin Toggle */}
            <DropdownMenuItem
              onSelect={(e) => {
                const target = (e as any).originalEvent
                  ?.target as HTMLElement | undefined
                if (target?.closest?.(".admin-switch-container")) {
                  e.preventDefault()
                } else {
                  navigate("/profile/views")
                }
              }}
              className="justify-between group cursor-pointer"
            >
              <div className="flex items-center">
                <Eye className="mr-2 h-4 w-4" />
                <span>{t("topbar.profileViews")}</span>
              </div>
              <div
                className="admin-switch-container flex items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
                  {t("topbar.admin")}
                </span>
                <Switch
                  checked={isPreviewLocked}
                  onCheckedChange={setIsPreviewLocked}
                  className="scale-[0.65] origin-right data-[state=checked]:bg-gold"
                />
              </div>
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => navigate("/profile/me")}>
              <User className="mr-2 h-4 w-4" />
              <span>{t("topbar.myProfile")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/messages")}>
              <MessageSquare className="mr-2 h-4 w-4" />
              <span>{t("topbar.messages")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/wallet")}>
              <CreditCard className="mr-2 h-4 w-4" />
              <span>{t("topbar.wallet")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/timecapsule")}>
              <Lock className="mr-2 h-4 w-4 text-gold" />
              <span className="font-bold text-foreground">
                {t("topbar.timeCapsule")}
              </span>
              <Badge
                variant="secondary"
                className="ml-auto text-[8px] bg-gold/20 text-gold border-none px-1 py-0 h-4"
              >
                {t("topbar.badgePro")}
              </Badge>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/organizer")}>
              <Trophy className="mr-2 h-4 w-4 text-amber-500" />
              <span className="font-bold text-foreground">
                {t("topbar.clubSelectives")}
              </span>
              <Badge
                variant="secondary"
                className="ml-auto text-[8px] bg-amber-500/20 text-amber-600 border-none px-1 py-0 h-4 font-bold"
              >
                {t("topbar.badgeClub")}
              </Badge>
            </DropdownMenuItem>
            {COPA_2026_ENABLED && (
              <DropdownMenuItem onClick={() => navigate("/album")}>
                <Trophy className="mr-2 h-4 w-4 text-green-500" />
                <span className="font-bold text-foreground">
                  {t("topbar.albumCopa")}
                </span>
                <Badge
                  variant="secondary"
                  className="ml-auto text-[8px] bg-green-500/20 text-green-600 border-none px-1 py-0 h-4"
                >
                  {t("topbar.badgeNew")}
                </Badge>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => navigate("/app-map")}>
              <Map className="mr-2 h-4 w-4" />
              <span>{t("topbar.appMap")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <Settings className="mr-2 h-4 w-4" />
              <span>{t("topbar.settings")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/terms")}>
              <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>{t("topbar.termsOfUse")}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/privacy")}>
              <ShieldCheck className="mr-2 h-4 w-4 text-emerald-500" />
              <span>{t("topbar.privacyLgpd")}</span>
            </DropdownMenuItem>
            {profile?.is_admin && (
              <DropdownMenuItem onClick={() => navigate("/admin")}>
                <Shield className="mr-2 h-4 w-4 text-primary" />
                <span className="font-bold text-foreground">
                  {t("topbar.adminPanel")}
                </span>
                <Badge
                  variant="secondary"
                  className="ml-auto text-[8px] bg-primary/20 text-primary border-none px-1 py-0 h-4 font-bold"
                >
                  {t("topbar.badgeBeta")}
                </Badge>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>{t("topbar.logout")}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
