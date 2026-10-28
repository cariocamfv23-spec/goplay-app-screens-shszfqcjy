import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  MapPin,
  Wallet,
  MessageSquare,
  Trophy,
  GraduationCap,
  Plane,
  Globe,
  Apple,
  Stethoscope,
  Dumbbell,
  Camera,
  Car,
  Baby,
  Calendar,
  ArrowRight,
  Search,
  Activity,
  Star,
  ChevronRight,
  TrendingUp,
  LayoutGrid,
  Scan,
  ShoppingBag,
  Ticket,
  Compass,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { mockCurrentUser, mockMatches } from "@/lib/data"
import { cn } from "@/lib/utils"
import { WeatherWidget } from "@/components/WeatherWidget"
import { GoalCard } from "@/components/GoalCard"
import { AiToolsRail } from "@/components/AiToolsRail"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NostalgiaStudio } from "@/components/NostalgiaStudio"
import { Replay3DWizardDialog } from "@/components/Replay3DWizardDialog"
import { Replay3DIcon } from "@/components/icons/Replay3DIcon"
import { DepthContainer } from "@/components/DepthContainer"
import { GoplayUniverseButton } from "@/components/GoplayPlanetIcon"
import { useLanguage } from "@/context/LanguageContext"

/**
 * Universo GoPlay — Tela dedicada que centraliza toda a experiência que antes
 * vivia no rodapé da Home unificada (migrada, não duplicada):
 * Widgets (próximo compromisso, clima, metas), Atalhos premium (check-in,
 * wallet, mensagens, ranking, loja, Replay3D, matchmaking) e Grupos de
 * Recursos (carreira / saúde / serviços), mantendo intacto o acabamento
 * visual premium padrão MOVE (Roxo Serenity, Dourado Soft, cinza premium).
 */
export default function Universe() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const nextMatch = mockMatches[0]
  const [wizardOpen, setWizardOpen] = useState(false)

  // Priority Shortcuts Configuration — Padrão visual premium aprovado da aba MOVE
  // Roxo Serenity, Dourado Soft, branco e cinza premium; fundos 10-20% opacidade, cantos generosos, elevação
  const shortcuts = [
    {
      label: t("home.shortcuts.checkin"),
      icon: MapPin,
      path: "/check-in",
      iconColor: "text-primary",
      glowColor: "shadow-purple-950/25",
      containerBg:
        "bg-gradient-to-br from-primary/15 via-primary/10 to-transparent border border-primary/25",
      ringColor: "ring-primary/20",
    },
    {
      label: t("home.shortcuts.wallet"),
      icon: Wallet,
      path: "/wallet",
      iconColor: "text-gold",
      glowColor: "shadow-amber-950/25",
      containerBg:
        "bg-gradient-to-br from-gold/20 via-gold/10 to-transparent border border-gold/30",
      ringColor: "ring-gold/20",
    },
    {
      label: t("home.shortcuts.messages"),
      icon: MessageSquare,
      path: "/messages",
      iconColor: "text-foreground",
      glowColor: "shadow-primary/15",
      containerBg:
        "bg-gradient-to-br from-secondary/80 via-primary/10 to-transparent border border-white/10 dark:border-white/10",
      ringColor: "ring-white/15",
    },
    {
      label: t("home.shortcuts.ranking"),
      icon: Trophy,
      path: "/ranking",
      iconColor: "text-gold",
      glowColor: "shadow-amber-950/30",
      containerBg:
        "bg-gradient-to-br from-gold/25 via-gold/15 to-primary/10 border border-gold/40",
      ringColor: "ring-gold/30",
    },
    {
      label: t("home.shortcuts.store"),
      icon: ShoppingBag,
      path: "/marketplace",
      iconColor: "text-primary",
      glowColor: "shadow-purple-950/25",
      containerBg:
        "bg-gradient-to-br from-primary/20 via-primary/10 to-purple-900/10 border border-primary/30",
      ringColor: "ring-primary/20",
    },
    {
      label: t("home.shortcuts.replay3d"),
      icon: Replay3DIcon,
      path: "#",
      action: () => setWizardOpen(true),
      iconColor: "text-white",
      glowColor: "shadow-purple-950/40",
      containerBg:
        "bg-gradient-to-tr from-primary via-purple-700 to-gold/90 text-white border border-gold/40 shadow-md",
      ringColor: "ring-gold/40",
      isNew: true,
      badgeText: "3D",
    },
    {
      label: t("home.shortcuts.bookGame"),
      icon: Trophy,
      path: "/matchmaking",
      iconColor: "text-gold",
      glowColor: "shadow-purple-950/30",
      containerBg:
        "bg-gradient-to-br from-primary/20 via-purple-950/20 to-gold/20 border border-primary/30",
      ringColor: "ring-gold/30",
      isNew: true,
      badgeText: t("home.shortcuts.newBadge"),
    },
  ]

  // Grouped Features Configuration — Padrão visual premium MOVE com Roxo Serenity, Dourado Soft e Cinza Premium
  const featureGroups = [
    {
      title: t("home.featureGroups.careerTitle"),
      description: t("home.featureGroups.careerDesc"),
      icon: TrendingUp,
      accentGlow: "from-gold/20 via-gold/5 to-transparent",
      badgeBorder: "border-gold/30",
      iconBg:
        "bg-gradient-to-br from-gold/25 via-gold/15 to-transparent border border-gold/30 text-gold shadow-sm",
      items: [
        {
          label: t("home.featureGroups.scholarships"),
          icon: GraduationCap,
          path: "/explore/scholarships",
          iconColor: "text-gold",
          bg: "bg-gradient-to-br from-gold/15 via-gold/10 to-transparent border border-gold/25",
        },
        {
          label: t("home.featureGroups.agencies"),
          icon: Plane,
          path: "/explore/agencies",
          iconColor: "text-foreground",
          bg: "bg-gradient-to-br from-secondary/80 via-secondary/40 to-transparent border border-border/60",
        },
        {
          label: t("home.featureGroups.worldwide"),
          icon: Globe,
          path: "/explore/international",
          iconColor: "text-primary",
          bg: "bg-gradient-to-br from-primary/15 via-primary/10 to-transparent border border-primary/25",
        },
        {
          label: t("home.featureGroups.jobs"),
          icon: Ticket,
          path: "/explore/jobs",
          iconColor: "text-gold",
          bg: "bg-gradient-to-br from-gold/15 via-primary/10 to-transparent border border-gold/20",
        },
      ],
    },
    {
      title: t("home.featureGroups.healthTitle"),
      description: t("home.featureGroups.healthDesc"),
      icon: Activity,
      accentGlow: "from-primary/20 via-primary/5 to-transparent",
      badgeBorder: "border-primary/30",
      iconBg:
        "bg-gradient-to-br from-primary/25 via-primary/15 to-transparent border border-primary/30 text-primary shadow-sm",
      items: [
        {
          label: t("home.featureGroups.nutrition"),
          icon: Apple,
          path: "/explore/nutrition",
          iconColor: "text-gold",
          bg: "bg-gradient-to-br from-gold/15 via-gold/10 to-transparent border border-gold/25",
        },
        {
          label: t("home.featureGroups.clinics"),
          icon: Stethoscope,
          path: "/explore/clinics",
          iconColor: "text-primary",
          bg: "bg-gradient-to-br from-primary/15 via-primary/10 to-transparent border border-primary/25",
        },
        {
          label: t("home.featureGroups.gyms"),
          icon: Dumbbell,
          path: "/explore/gyms",
          iconColor: "text-foreground",
          bg: "bg-gradient-to-br from-secondary/80 via-secondary/40 to-transparent border border-border/60",
        },
      ],
    },
    {
      title: t("home.featureGroups.servicesTitle"),
      description: t("home.featureGroups.servicesDesc"),
      icon: Star,
      accentGlow: "from-primary/15 via-gold/10 to-transparent",
      badgeBorder: "border-primary/30",
      iconBg:
        "bg-gradient-to-br from-primary/25 via-gold/15 to-transparent border border-primary/30 text-primary shadow-sm",
      items: [
        {
          label: t("home.featureGroups.photos"),
          icon: Camera,
          path: "/explore/photographers",
          iconColor: "text-primary",
          bg: "bg-gradient-to-br from-primary/15 via-primary/10 to-transparent border border-primary/25",
        },
        {
          label: t("home.featureGroups.driver"),
          icon: Car,
          path: "/explore/drivers",
          iconColor: "text-gold",
          bg: "bg-gradient-to-br from-gold/15 via-gold/10 to-transparent border border-gold/25",
        },
        {
          label: t("home.featureGroups.kids"),
          icon: Baby,
          path: "/explore/kids",
          iconColor: "text-foreground",
          bg: "bg-gradient-to-br from-secondary/80 via-secondary/40 to-transparent border border-border/60",
        },
        {
          label: t("home.featureGroups.events"),
          icon: Calendar,
          path: "/explore/events",
          iconColor: "text-gold",
          bg: "bg-gradient-to-br from-gold/15 via-primary/10 to-transparent border border-gold/20",
        },
      ],
    },
  ]

  return (
    <div className="min-h-screen bg-background pb-28 animate-in fade-in duration-500 relative">
      <Replay3DWizardDialog open={wizardOpen} onOpenChange={setWizardOpen} />

      {/* 1. Header do Universo GoPlay — Identidade Planeta */}
      <div className="px-4 pt-5 pb-3 border-b border-border/30 bg-gradient-to-b from-purple-950/15 via-background to-background backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <GoplayUniverseButton variant="header" />
            <div className="space-y-0.5 min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate flex items-center gap-2">
                <span>{t("universe.title")}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/30">
                  MOVE
                </span>
              </h1>
              <p className="text-xs text-muted-foreground truncate">
                {t("universe.subtitle")}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => navigate("/home")}
          >
            <ArrowRight className="w-4 h-4 rotate-180 mr-1" />
            {t("universe.backToHome")}
          </Button>
        </div>
      </div>

      {/* 2. Dashboard / Nostalgia tabs — Preservadas Integralmente */}
      <div className="px-5 pt-4">
        <Tabs defaultValue="dashboard" className="w-full">
          <div className="flex justify-center mb-6">
            <TabsList className="grid w-full grid-cols-2 bg-secondary/50 border border-border/60 h-11 p-1 shadow-md rounded-2xl backdrop-blur-md">
              <TabsTrigger
                value="dashboard"
                className="font-bold text-xs h-full rounded-xl transition-all data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary/20 data-[state=active]:via-primary/10 data-[state=active]:to-gold/15 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-primary/20"
              >
                {t("home.tabs.dashboard")}
              </TabsTrigger>
              <TabsTrigger
                value="nostalgia"
                className="font-bold text-xs h-full rounded-xl data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary/20 data-[state=active]:via-purple-600/15 data-[state=active]:to-gold/20 data-[state=active]:text-foreground data-[state=active]:border data-[state=active]:border-gold/30 relative overflow-hidden group transition-all"
              >
                <span className="relative z-10 flex items-center gap-1.5 bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-500 to-gold group-data-[state=active]:text-foreground">
                  <Sparkles className="w-3.5 h-3.5 text-gold animate-pulse" />
                  {t("home.tabs.nostalgia")}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-gold/10 opacity-0 group-data-[state=active]:opacity-100 transition-opacity" />
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value="dashboard"
            className="space-y-6 animate-in slide-in-from-left-4 duration-300 m-0"
          >
            {/* Search Bar & Scan */}
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t("universe.searchPlaceholder")}
                  className="pl-9 bg-secondary border-none rounded-xl shadow-inner"
                  onClick={() => navigate("/explore")}
                  readOnly
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="rounded-xl border-dashed border-2 shrink-0 hover:border-primary/50"
                onClick={() => navigate("/explore")}
                title="Scan / Explorar"
              >
                <Scan className="h-5 w-5 text-muted-foreground" />
              </Button>
            </div>

            {/* Priority Shortcuts — Padrão visual premium da aba MOVE */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mb-6 mt-2">
              {shortcuts.map((shortcut, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    shortcut.action
                      ? shortcut.action()
                      : navigate(shortcut.path)
                  }
                  className="flex flex-col items-center gap-2 group relative p-2 rounded-2xl hover:bg-secondary/40 active:scale-95 transition-all duration-200"
                >
                  <div
                    className={cn(
                      "w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center relative backdrop-blur-md transition-all duration-300 shadow-lg group-hover:shadow-xl group-hover:-translate-y-1 group-active:scale-95 group-hover:ring-2",
                      shortcut.containerBg,
                      shortcut.glowColor,
                      shortcut.ringColor,
                    )}
                  >
                    <shortcut.icon
                      className={cn(
                        "w-6 h-6 transition-transform duration-300 group-hover:scale-110 drop-shadow-sm",
                        shortcut.iconColor,
                      )}
                    />
                    {shortcut.isNew && !shortcut.badgeText && (
                      <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary border-2 border-background"></span>
                      </span>
                    )}
                    {shortcut.badgeText && (
                      <span className="absolute -top-2 -right-1.5 bg-gradient-to-r from-purple-600 via-primary to-gold text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full shadow-lg shadow-purple-950/60 border border-gold/40 whitespace-nowrap animate-in fade-in">
                        {shortcut.badgeText}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors truncate w-full text-center tracking-tight">
                    {shortcut.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Widgets Row (Weather & Goals) */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <DepthContainer maxRotation={4}>
                <WeatherWidget />
              </DepthContainer>
              <DepthContainer maxRotation={4}>
                <GoalCard />
              </DepthContainer>
            </div>

            {/* Highlight Card - Next Activity */}
            <div className="mb-6">
              <div className="flex items-center justify-between px-1 mb-2">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("home.nextActivity")}
                </h3>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => navigate("/profile/passport")}
                >
                  {t("home.viewSchedule")}
                </Button>
              </div>
              <DepthContainer maxRotation={3}>
                <Card
                  className="border-none shadow-lg bg-gradient-to-br from-primary/90 to-purple-900 text-white overflow-hidden relative cursor-pointer group hover:shadow-xl transition-all h-full"
                  onClick={() => navigate("/profile/stats")}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />

                  <CardHeader className="pb-2 relative z-10 translate-z-10">
                    <div className="flex justify-between items-center">
                      <Badge className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-sm shadow-md">
                        {t("home.confirmed")}
                      </Badge>
                      <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 transition-transform" />
                    </div>
                    <CardTitle className="text-xl mt-2 flex items-center gap-2 drop-shadow-md">
                      {nextMatch
                        ? nextMatch.teamName
                        : t("home.noMatchesScheduled")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="relative z-10 translate-z-10">
                    {nextMatch ? (
                      <div className="flex items-center gap-4 text-sm text-white/90">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" />
                          <span>{nextMatch.time.split(",")[0]}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" />
                          <span className="truncate max-w-[120px]">
                            {nextMatch.location}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-white/80">
                        {t("home.scheduleNextMatchDesc")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </DepthContainer>
            </div>

            {/* AI Suite Rail */}
            <div className="mb-6">
              <AiToolsRail />
            </div>

            {/* Feature Groups Grid */}
            <div className="space-y-6">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-primary" />
                  {t("universe.featureGroupsTitle")}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {featureGroups.map((group, groupIdx) => (
                  <DepthContainer key={groupIdx} maxRotation={2}>
                    <Card className="relative overflow-hidden border border-border/50 bg-card/60 backdrop-blur-md rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 h-full group/card">
                      {/* Background glow inspirado no MOVE */}
                      <div
                        className={cn(
                          "absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-60 pointer-events-none transition-opacity duration-500 bg-gradient-to-br",
                          group.accentGlow,
                        )}
                      />
                      <CardHeader className="pb-3 relative z-10">
                        <div className="flex items-center gap-2.5 mb-1">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover/card:scale-105",
                              group.iconBg,
                            )}
                          >
                            <group.icon className="w-4.5 h-4.5" />
                          </div>
                          <CardTitle className="text-base font-bold tracking-tight">
                            {group.title}
                          </CardTitle>
                        </div>
                        <CardDescription className="text-xs text-muted-foreground">
                          {group.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="relative z-10">
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                          {group.items.map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => navigate(item.path)}
                              className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary/50 active:scale-95 transition-all duration-200 group/item"
                            >
                              <div
                                className={cn(
                                  "w-11 h-11 rounded-2xl flex items-center justify-center backdrop-blur-sm transition-all duration-300 shadow-sm group-hover/item:shadow-md group-hover/item:scale-110 group-hover/item:-translate-y-0.5",
                                  item.bg,
                                  item.iconColor,
                                )}
                              >
                                <item.icon className="w-5 h-5 drop-shadow-sm" />
                              </div>
                              <span className="text-[10px] font-semibold text-center leading-tight text-muted-foreground group-hover/item:text-foreground transition-colors truncate w-full">
                                {item.label}
                              </span>
                            </button>
                          ))}
                        </div>
                        <Button
                          variant="ghost"
                          className="w-full mt-3 text-xs h-8 text-muted-foreground hover:text-foreground hover:bg-secondary/60 rounded-xl transition-colors font-medium"
                          onClick={() => navigate("/explore")}
                        >
                          {t("home.viewFullCategory")}
                          <ChevronRight className="w-3.5 h-3.5 ml-1 text-gold" />
                        </Button>
                      </CardContent>
                    </Card>
                  </DepthContainer>
                ))}
              </div>

              {/* Quick Access to Full Explore — Padrão MOVE Premium */}
              <div className="pt-2">
                <Button
                  variant="outline"
                  className="w-full h-12 rounded-2xl border-2 border-dashed border-primary/30 hover:border-gold/50 bg-gradient-to-r from-primary/5 via-secondary/30 to-gold/5 hover:from-primary/10 hover:to-gold/10 group shadow-sm hover:shadow-lg transition-all duration-300 active:scale-[0.99]"
                  onClick={() => navigate("/explore")}
                >
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-primary to-gold/80 flex items-center justify-center text-white shadow-sm mr-2 group-hover:scale-105 transition-transform">
                    <Search className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-xs sm:text-sm text-foreground/90 group-hover:text-foreground transition-colors">
                    {t("universe.explorePrompt")}
                  </span>
                  <ArrowRight className="w-4 h-4 ml-auto text-gold group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value="nostalgia"
            className="h-[600px] animate-in slide-in-from-right-4 duration-300 m-0"
          >
            <NostalgiaStudio />
          </TabsContent>
        </Tabs>
      </div>

      {/* Floating Compass Icon as subtle universe signature */}
      <div className="fixed bottom-24 right-4 md:bottom-8 pointer-events-none opacity-30 hidden">
        <Compass className="w-8 h-8 text-gold" />
      </div>
    </div>
  )
}
