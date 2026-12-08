import "@/lib/pwa-inject"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { Toaster } from "@/components/ui/toaster"
import { Toaster as Sonner } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import Layout from "./components/Layout"
import { Suspense, lazy, useEffect, useLayoutEffect, useCallback } from "react"
import { PageLoader } from "./components/PageLoader"
import { ChunkLoadErrorBoundary } from "./components/ChunkLoadErrorBoundary"
import { BrandingProvider } from "@/stores/useBrandingStore"
import { CartProvider } from "@/stores/useCartStore"
import { ThemeProvider } from "@/components/ThemeProvider"
import { LanguageProvider } from "@/context/LanguageContext"
import { AuthProvider } from "@/hooks/use-auth"
import { useThemeStore } from "@/stores/useThemeStore"
import { useTheme } from "@/components/ThemeProvider"
import useSoundStore from "@/stores/useSoundStore"
import { ProtectedRoute } from "./components/ProtectedRoute"
import { FlashbackModal } from "@/components/FlashbackModal"
import { SplashScreen } from "@/components/SplashScreen"
import { COPA_2026_ENABLED } from "@/lib/features"
import Index from "./pages/Index"
import { useInvisiblePresenceStore } from "@/stores/useInvisiblePresenceStore"
import { isProfileOrStatsRoute } from "@/lib/route-guards"
import { prefetchMainRoutes } from "@/lib/prefetch-routes"
import UniformMaskProof from "@/components/stories/UniformMaskProof"

// Lazy load pages
const Login = lazy(() => import("./pages/auth/Login"))
const Register = lazy(() => import("./pages/auth/Register"))
const InviteLanding = lazy(() => import("./pages/auth/InviteLanding"))
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"))
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"))
const AuthCallback = lazy(() => import("./pages/auth/AuthCallback"))
const Onboarding = lazy(() => import("./pages/auth/Onboarding"))
const ProfileSelection = lazy(() => import("./pages/auth/ProfileSelection"))

// Retrospective & Memory Pages
const Retrospective = lazy(() => import("./pages/retrospective/Retrospective"))
const MemoryViewer = lazy(() => import("./pages/memory/MemoryViewer"))

// Matchmaking
const Matchmaking = lazy(() => import("./pages/matchmaking/Matchmaking"))

// Sticker Album (Copa 2026)
const CopaHub = lazy(() => import("./pages/album/CopaHub"))
const StickerAlbum = lazy(() => import("./pages/album/StickerAlbum"))
const CopaStatsDashboard = lazy(
  () => import("./pages/album/CopaStatsDashboard"),
)
const CopaMatchSchedule = lazy(() => import("./pages/album/CopaMatchSchedule"))
const CopaUnavailable = lazy(() => import("./pages/album/CopaUnavailable"))

// App Map
const AppMap = lazy(() => import("./pages/AppMap"))

const TermsOfService = lazy(() => import("./pages/legal/TermsOfService"))
const PrivacyPolicy = lazy(() => import("./pages/legal/PrivacyPolicy"))
const UnsubscribePage = lazy(() => import("./pages/legal/UnsubscribePage"))

const Home = lazy(() => import("./pages/home/Home"))
const Universe = lazy(() => import("./pages/universe/Universe"))
const Feed = lazy(() => import("./pages/feed/Feed"))
const Move = lazy(() => import("./pages/move/Move"))
const Explore = lazy(() => import("./pages/explore/Explore"))
const CheckIn = lazy(() => import("./pages/checkin/CheckIn"))

// Nexus
const NexusHub = lazy(() => import("./pages/nexus/NexusHub"))
const TribeProfile = lazy(() => import("./pages/nexus/TribeProfile"))

// Infinity Hub
const InfinityHub = lazy(() => import("./pages/infinity-hub/InfinityHub"))

// Arena Go
const ArenaGo = lazy(() => import("./pages/arena/ArenaGo"))
const OrganizerSignupPage = lazy(
  () => import("./pages/arena/OrganizerSignupPage"),
)
const OpportunitySubmitPage = lazy(
  () => import("./pages/opportunities/OpportunitySubmitPage"),
)

// Central de Oportunidades + Goplay Match — Onda 2
const OpportunitiesHub = lazy(
  () => import("./pages/opportunities/OpportunitiesHub"),
)
const OpportunitiesListPage = lazy(
  () => import("./pages/opportunities/OpportunitiesListPage"),
)
const OpportunityDetailPage = lazy(
  () => import("./pages/opportunities/OpportunityDetailPage"),
)
const TeamSeekingFormPage = lazy(
  () => import("./pages/opportunities/TeamSeekingFormPage"),
)
const AthleteSeekingFormPage = lazy(
  () => import("./pages/opportunities/AthleteSeekingFormPage"),
)
const MyMatchesPage = lazy(() => import("./pages/opportunities/MyMatchesPage"))
const MyApplicationsPage = lazy(
  () => import("./pages/opportunities/MyApplicationsPage"),
)
const ArenaCompetitionDetail = lazy(
  () => import("./pages/arena/ArenaCompetitionDetail"),
)

// Food Sport
const FoodSport = lazy(() => import("./pages/food-sport/FoodSport"))

// Contracts & Organizer Pages
const LiveContractsDashboard = lazy(
  () => import("./pages/contracts/LiveContractsDashboard"),
)
const CreateContract = lazy(() => import("./pages/contracts/CreateContract"))
const ContractDetails = lazy(() => import("./pages/contracts/ContractDetails"))
const ChampionshipsList = lazy(
  () => import("./pages/organizer/ChampionshipsList"),
)
const CreateChampionship = lazy(
  () => import("./pages/organizer/CreateChampionship"),
)
const ChampionshipDashboard = lazy(
  () => import("./pages/organizer/ChampionshipDashboard"),
)

// Explore Lists
const TalentsList = lazy(() => import("./pages/explore/TalentsList"))
const InvisibleTalentMap = lazy(
  () => import("./pages/explore/InvisibleTalentMap"),
)
const PhotographersList = lazy(
  () => import("./pages/explore/PhotographersList"),
)
const DriversList = lazy(() => import("./pages/explore/DriversList"))
const EventsList = lazy(() => import("./pages/explore/EventsList"))
const VenuesList = lazy(() => import("./pages/explore/VenuesList"))
const GymsList = lazy(() => import("./pages/explore/GymsList"))
const NutritionList = lazy(() => import("./pages/explore/NutritionList"))
const ClinicsList = lazy(() => import("./pages/explore/ClinicsList"))
const Scholarships = lazy(() => import("./pages/explore/Scholarships"))
const AgenciesList = lazy(() => import("./pages/explore/AgenciesList"))
const MapEvents = lazy(() => import("./pages/explore/MapEvents"))
const InternationalMatch = lazy(
  () => import("./pages/explore/InternationalMatch"),
)
const LiveEvents = lazy(() => import("./pages/explore/LiveEvents"))
const LiveStream = lazy(() => import("./pages/explore/LiveStream"))
const ReplayStream = lazy(() => import("./pages/explore/ReplayStream"))
const FuelCredits = lazy(() => import("./pages/explore/FuelCredits"))
const PartnerGasStations = lazy(
  () => import("./pages/explore/PartnerGasStations"),
)
const KidsFriendlyList = lazy(() => import("./pages/explore/KidsFriendlyList"))
const FlyerCreator = lazy(() => import("./pages/explore/FlyerCreator"))
const SponsorshipMatch = lazy(() => import("./pages/sponsors/SponsorshipMatch"))

// Details
const EventDetails = lazy(() => import("./pages/explore/EventDetails"))
const VenueDetails = lazy(() => import("./pages/venues/VenueDetails"))
const GymDetails = lazy(() => import("./pages/gyms/GymDetails"))
const NutritionPartnerDetails = lazy(
  () => import("./pages/nutrition/NutritionPartnerDetails"),
)
const ClinicDetails = lazy(() => import("./pages/clinics/ClinicDetails"))
const HortifrutiDetails = lazy(
  () => import("./pages/explore/HortifrutiDetails"),
)
const ScholarshipDetails = lazy(
  () => import("./pages/explore/ScholarshipDetails"),
)
const AgencyDetails = lazy(() => import("./pages/explore/AgencyDetails"))
const ScholarshipApplication = lazy(
  () => import("./pages/explore/ScholarshipApplication"),
)

// Profile & Stats
const Profile = lazy(() => import("./pages/profile/Profile"))
const StatsDetail = lazy(() => import("./pages/profile/StatsDetail"))
const FinancialStatement = lazy(
  () => import("./pages/profile/FinancialStatement"),
)
const Wallet = lazy(() => import("./pages/wallet/Wallet"))
const TransactionHistory = lazy(
  () => import("./pages/financials/TransactionHistory"),
)
const ProfileViews = lazy(() => import("./pages/profile/ProfileViews"))
const EvolutionTimeline = lazy(
  () => import("./pages/profile/EvolutionTimeline"),
)
const EvolutionMode = lazy(() => import("./pages/profile/EvolutionMode"))
const SportsPassport = lazy(() => import("./pages/profile/SportsPassport"))
const ReferralProgram = lazy(() => import("./pages/profile/ReferralProgram"))

// Messages & Marketplace
const MessagesList = lazy(() => import("./pages/messages/MessagesList"))
const ChatRoom = lazy(() => import("./pages/messages/ChatRoom"))
const NewChat = lazy(() => import("./pages/messages/NewChat"))
const Marketplace = lazy(() => import("./pages/marketplace/Marketplace"))
const ProductDetails = lazy(() => import("./pages/marketplace/ProductDetails"))
const Cart = lazy(() => import("./pages/marketplace/Cart"))
const OrderHistory = lazy(() => import("./pages/marketplace/OrderHistory"))
const OrderDetails = lazy(() => import("./pages/marketplace/OrderDetails"))

// Loja Oficial Goplay & Cartão Goplay
const StoreCatalog = lazy(() => import("./pages/store/StoreCatalog"))
const StoreProductDetails = lazy(
  () => import("./pages/store/StoreProductDetails"),
)
const StoreOrderHistory = lazy(() => import("./pages/store/StoreOrderHistory"))
const StoreOrderDetails = lazy(() => import("./pages/store/StoreOrderDetails"))
const StoreCart = lazy(() => import("./pages/store/StoreCart"))
const StoreFavorites = lazy(() => import("./pages/store/StoreFavorites"))
const GoplayCardWallet = lazy(() => import("./pages/store/GoplayCardWallet"))

// Jobs
const JobsList = lazy(() => import("./pages/jobs/JobsList"))
const JobDetails = lazy(() => import("./pages/jobs/JobDetails"))
const RecruiterDashboard = lazy(() => import("./pages/jobs/RecruiterDashboard"))

// Services & Driver
const ScheduledRides = lazy(() => import("./pages/services/ScheduledRides"))
const RideRequest = lazy(() => import("./pages/services/RideRequest"))
const DriverDashboard = lazy(() => import("./pages/driver/DriverDashboard"))
const DriverRequests = lazy(() => import("./pages/driver/DriverRequests"))
const DriverRewards = lazy(() => import("./pages/driver/DriverRewards"))
const DriverHistory = lazy(() => import("./pages/driver/DriverHistory"))
const DriverSettings = lazy(() => import("./pages/driver/DriverSettings"))

const Settings = lazy(() => import("./pages/settings/Settings"))
const PrivacySettings = lazy(() => import("./pages/settings/Privacy"))
const PWASettings = lazy(() => import("./pages/settings/PWASettings"))
const GoplayIdCapture = lazy(() => import("./pages/settings/GoplayIdCapture"))
const NotFound = lazy(() => import("./pages/NotFound"))
const Ranking = lazy(() => import("./pages/gamification/Ranking"))
const MyPoints = lazy(() => import("./pages/gamification/MyPoints"))
const Notifications = lazy(() => import("./pages/notifications/Notifications"))

// AI
const AiCoach = lazy(() => import("./pages/ai/AiCoach"))
const MotionAnalysis = lazy(() => import("./pages/ai/MotionAnalysis"))
const InjuryScanner = lazy(() => import("./pages/ai/InjuryScanner"))
const ExerciseLibrary = lazy(() => import("./pages/ai/ExerciseLibrary"))
const VarzeaEditor = lazy(() => import("./pages/ai/VarzeaEditor"))
const GhostPlay = lazy(() => import("./pages/ai/GhostPlay"))
const ArenaMode = lazy(() => import("./pages/ai/ArenaMode"))
const AiCoachSettings = lazy(() => import("./pages/ai/AiCoachSettings"))
const PerformanceReports = lazy(() => import("./pages/ai/PerformanceReports"))
const GoalsDashboard = lazy(() => import("./pages/goals/GoalsDashboard"))
const AiAvatar = lazy(() => import("./pages/ai/AiAvatar"))
const Oracle = lazy(() => import("./pages/ai/Oracle"))
const NftCreator = lazy(() => import("./pages/ai/NftCreator"))
const BotDaVerdade = lazy(() => import("./pages/ai/BotDaVerdade"))

// Time Shift & Move Map
const TimeShift = lazy(() => import("./pages/timeshift/TimeShift"))
const KidsZoneMap = lazy(() => import("./pages/move/KidsZoneMap"))

// Live Broadcast
const CreateLiveBroadcast = lazy(
  () => import("./pages/live/CreateLiveBroadcast"),
)

// Time Capsule
const TimeCapsuleDashboard = lazy(
  () => import("./pages/timecapsule/TimeCapsuleDashboard"),
)
const CreateCapsule = lazy(() => import("./pages/timecapsule/CreateCapsule"))
const CapsuleDetail = lazy(() => import("./pages/timecapsule/CapsuleDetail"))

// Admin Dashboard
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"))

const App = () => {
  const { color } = useThemeStore()
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove(
      "theme-blue",
      "theme-green",
      "theme-orange",
      "theme-red",
      "theme-rose",
      "theme-gold",
      "theme-deep-purple",
      "theme-turquoise",
      "theme-magenta",
    )
    if (color !== "default") {
      root.classList.add(`theme-${color}`)
    }
  }, [color])

  // "Noite Serenity" e o par dark/light: ÚNICO ponto de verdade de classes no
  // <html>. next-themes conhece "noite-serenity" (themes do ThemeProvider) e
  // persiste no localStorage, mas não sabe que esse literal é um dark — então
  // aqui garantimos "dark" + "noite-serenity" juntos, tratando também o system
  // (o usuário pode trocar o esquema do aparelho com o app aberto). Roda no
  // mesmo tick do setState do next-themes (layout effect): 1 toque = 1 troca.
  useLayoutEffect(() => {
    const root = window.document.documentElement
    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const syncThemeClasses = () => {
      const isNoite = theme === "noite-serenity"
      const isDarkExplicit = theme === "dark"
      const isDarkSystem = theme === "system" && media.matches
      const isLightExplicit = theme === "light"

      if (isNoite) {
        root.classList.add("dark", "noite-serenity")
      } else {
        root.classList.remove("noite-serenity")
      }

      if (isNoite || isDarkExplicit || isDarkSystem) {
        root.classList.add("dark")
      } else if (isLightExplicit || theme === "system") {
        // Sistema claro ou light explícito: garante remoção do dark mesmo se um
        // estado anterior inconsistente o deixou pendurado (sem reload).
        root.classList.remove("dark")
      }
    }

    syncThemeClasses()
    media.addEventListener("change", syncThemeClasses)
    return () => media.removeEventListener("change", syncThemeClasses)
  }, [theme])

  useEffect(() => {
    const handleInteraction = () => {
      useSoundStore.getState().initAudio()
    }
    document.addEventListener("click", handleInteraction, { once: true })
    document.addEventListener("touchstart", handleInteraction, { once: true })
    return () => {
      document.removeEventListener("click", handleInteraction)
      document.removeEventListener("touchstart", handleInteraction)
    }
  }, [])

  const handleSplashComplete = useCallback(() => {
    try {
      const hasPending = sessionStorage.getItem("goplay_pending_motivational")
      if (hasPending) {
        // Consumo estritamente destrutivo (leitura e remoção imediata)
        sessionStorage.removeItem("goplay_pending_motivational")

        // Não dispara se a rota for de foco esportivo nem se já tiver disparado na sessão
        const currentPath = window.location.pathname
        if (!isProfileOrStatsRoute(currentPath)) {
          const store = useInvisiblePresenceStore.getState()
          if (!store.hasTriggeredLoginSession) {
            store.triggerLoginSession()
          }
        }
      }
    } catch {
      // Ignora erro de acesso ao sessionStorage em contextos restritos
    }
  }, [])

  // Navegação instantânea entre abas: pré-carrega os chunks das rotas
  // principais na primeira janela ociosa pós-mount, para que o 1º clique em
  // cada aba não precise buscar o chunk sob demanda (sem fallback de
  // carregamento na 1ª visita).
  useEffect(() => {
    prefetchMainRoutes()
  }, [])

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      themes={["light", "dark", "noite-serenity", "system"]}
      enableColorScheme
    >
      <LanguageProvider>
        <SplashScreen onComplete={handleSplashComplete} />
        <BrowserRouter
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <AuthProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <FlashbackModal />
              <BrandingProvider>
                <CartProvider>
                  <ChunkLoadErrorBoundary>
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        {/* Public Authentication and Setup Routes */}
                        <Route path="/" element={<Index />} />
                        {/* Public Legal & Compliance Routes */}
                        <Route path="/terms" element={<TermsOfService />} />
                        <Route path="/privacy" element={<PrivacyPolicy />} />
                        <Route
                          path="/unsubscribe/:userId"
                          element={<UnsubscribePage />}
                        />

                        <Route
                          path="/debug/avatar-mask"
                          element={<UniformMaskProof />}
                        />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route
                          path="/invite/:code"
                          element={<InviteLanding />}
                        />
                        <Route
                          path="/forgot-password"
                          element={<ForgotPassword />}
                        />
                        <Route
                          path="/reset-password"
                          element={<ResetPassword />}
                        />
                        <Route
                          path="/auth/callback"
                          element={<AuthCallback />}
                        />
                        <Route path="/onboarding" element={<Onboarding />} />
                        <Route
                          path="/profile-selection"
                          element={<ProfileSelection />}
                        />
                        {/* Public Standalone Shareable Routes (Direct access without login) */}
                        <Route
                          path="/passport/:id"
                          element={<SportsPassport />}
                        />
                        <Route path="/passport" element={<SportsPassport />} />
                        <Route path="/p/:id" element={<SportsPassport />} />
                        <Route path="/events/:id" element={<EventDetails />} />
                        <Route path="/events" element={<EventsList />} />
                        {/* Public Watchable Live Stream Route (Espectador assiste sem cair no login; ação de participar exige sessão) */}
                        <Route
                          path="/explore/live/:id"
                          element={<LiveStream />}
                        />

                        {/* Protected Full-Screen Routes */}
                        <Route element={<ProtectedRoute />}>
                          <Route
                            path="/live/broadcast"
                            element={<CreateLiveBroadcast />}
                          />
                          <Route
                            path="/retrospective"
                            element={<Retrospective />}
                          />
                          <Route
                            path="/memory/:id"
                            element={<MemoryViewer />}
                          />
                          <Route path="/timeshift" element={<TimeShift />} />
                          <Route
                            path="/goplay-id"
                            element={<GoplayIdCapture />}
                          />
                        </Route>

                        {/* Layout Routes */}
                        <Route element={<Layout />}>
                          {/* Rota de Perfil dentro do Layout: mantém TopBar/BottomNav visíveis e
    reseta o scroll para o topo (cabeçalho) ao abrir — permanece pública
    para recrutadores e visitantes (o Layout não exige autenticação). */}
                          <Route path="/profile" element={<Profile />} />
                          <Route path="/profile/:id" element={<Profile />} />
                          <Route
                            path="/scheduled-rides"
                            element={<ScheduledRides />}
                          />
                          {/* All Inner Layout Pages are Protected */}
                          <Route element={<ProtectedRoute />}>
                            <Route path="/home" element={<Home />} />{" "}
                            <Route path="/universe" element={<Universe />} />
                            <Route path="/feed" element={<Feed />} />
                            {/* Rotas do Módulo Copa 2026 — preservadas integralmente; protegidas por flag de desativação temporária */}
                            <Route
                              path="/album"
                              element={
                                COPA_2026_ENABLED ? (
                                  <CopaHub />
                                ) : (
                                  <CopaUnavailable />
                                )
                              }
                            />
                            <Route
                              path="/album/stickers"
                              element={
                                COPA_2026_ENABLED ? (
                                  <StickerAlbum />
                                ) : (
                                  <CopaUnavailable />
                                )
                              }
                            />
                            <Route
                              path="/album/stats"
                              element={
                                COPA_2026_ENABLED ? (
                                  <CopaStatsDashboard />
                                ) : (
                                  <CopaUnavailable />
                                )
                              }
                            />
                            <Route
                              path="/album/stats/table"
                              element={
                                COPA_2026_ENABLED ? (
                                  <CopaMatchSchedule />
                                ) : (
                                  <CopaUnavailable />
                                )
                              }
                            />
                            <Route path="/move" element={<Move />} />
                            <Route
                              path="/move/kids-map"
                              element={<KidsZoneMap />}
                            />
                            <Route path="/explore" element={<Explore />} />
                            <Route
                              path="/matchmaking"
                              element={<Matchmaking />}
                            />
                            <Route path="/check-in" element={<CheckIn />} />
                            <Route path="/app-map" element={<AppMap />} />
                            {/* Nexus Routes */}
                            <Route path="/nexus" element={<NexusHub />} />
                            <Route
                              path="/nexus/:id"
                              element={<TribeProfile />}
                            />
                            <Route
                              path="/infinity-hub"
                              element={<InfinityHub />}
                            />
                            <Route path="/arena" element={<ArenaGo />} />
                            <Route
                              path="/arena/competicao/:id"
                              element={<ArenaCompetitionDetail />}
                            />
                            <Route
                              path="/arena/organizador"
                              element={<OrganizerSignupPage />}
                            />
                            <Route
                              path="/oportunidades/enviar"
                              element={<OpportunitySubmitPage />}
                            />
                            {/* Central de Oportunidades + Goplay Match — Onda 2 */}
                            <Route
                              path="/oportunidades"
                              element={<OpportunitiesHub />}
                            />
                            <Route
                              path="/oportunidades/lista"
                              element={<OpportunitiesListPage />}
                            />
                            <Route
                              path="/oportunidades/v/:id"
                              element={<OpportunityDetailPage />}
                            />
                            <Route
                              path="/oportunidades/meu-time-procura"
                              element={<TeamSeekingFormPage />}
                            />
                            <Route
                              path="/oportunidades/procurando-equipe"
                              element={<AthleteSeekingFormPage />}
                            />
                            <Route
                              path="/oportunidades/meus-matches"
                              element={<MyMatchesPage />}
                            />
                            {/* C3 — Minhas Candidaturas */}
                            <Route
                              path="/oportunidades/candidaturas"
                              element={<MyApplicationsPage />}
                            />
                            <Route path="/food-sport" element={<FoodSport />} />
                            <Route
                              path="/contracts"
                              element={<LiveContractsDashboard />}
                            />
                            <Route
                              path="/contracts/create"
                              element={<CreateContract />}
                            />
                            <Route
                              path="/contracts/:id"
                              element={<ContractDetails />}
                            />
                            <Route
                              path="/organizer"
                              element={<ChampionshipsList />}
                            />
                            <Route
                              path="/organizer/create"
                              element={<CreateChampionship />}
                            />
                            <Route
                              path="/organizer/:id"
                              element={<ChampionshipDashboard />}
                            />
                            <Route
                              path="/explore/sponsorship"
                              element={<SponsorshipMatch />}
                            />
                            <Route
                              path="/explore/talents"
                              element={<TalentsList />}
                            />
                            <Route
                              path="/explore/talent-map"
                              element={<InvisibleTalentMap />}
                            />
                            <Route
                              path="/explore/photographers"
                              element={<PhotographersList />}
                            />
                            <Route
                              path="/explore/drivers"
                              element={<DriversList />}
                            />
                            <Route
                              path="/explore/events"
                              element={<EventsList />}
                            />
                            <Route
                              path="/explore/venues"
                              element={<VenuesList />}
                            />
                            <Route
                              path="/explore/gyms"
                              element={<GymsList />}
                            />
                            <Route
                              path="/explore/nutrition"
                              element={<NutritionList />}
                            />
                            <Route
                              path="/explore/clinics"
                              element={<ClinicsList />}
                            />
                            <Route
                              path="/explore/scholarships"
                              element={<Scholarships />}
                            />
                            <Route
                              path="/explore/agencies"
                              element={<AgenciesList />}
                            />
                            <Route
                              path="/explore/jobs"
                              element={<JobsList />}
                            />
                            <Route
                              path="/explore/map-events"
                              element={<MapEvents />}
                            />
                            <Route
                              path="/explore/international"
                              element={<InternationalMatch />}
                            />
                            <Route
                              path="/explore/live"
                              element={<LiveEvents />}
                            />
                            <Route
                              path="/explore/replay/:id"
                              element={<ReplayStream />}
                            />
                            <Route
                              path="/explore/fuel"
                              element={<FuelCredits />}
                            />
                            <Route
                              path="/explore/fuel/stations"
                              element={<PartnerGasStations />}
                            />
                            <Route
                              path="/explore/kids"
                              element={<KidsFriendlyList />}
                            />
                            <Route
                              path="/explore/flyer-creator"
                              element={<FlyerCreator />}
                            />
                            <Route
                              path="/venues/:id"
                              element={<VenueDetails />}
                            />
                            <Route path="/gyms/:id" element={<GymDetails />} />
                            <Route
                              path="/nutrition/:id"
                              element={<NutritionPartnerDetails />}
                            />
                            <Route
                              path="/clinics/:id"
                              element={<ClinicDetails />}
                            />
                            <Route
                              path="/hortifrutis/:id"
                              element={<HortifrutiDetails />}
                            />
                            <Route
                              path="/explore/scholarships/:id"
                              element={<ScholarshipDetails />}
                            />
                            <Route
                              path="/explore/agencies/:id"
                              element={<AgencyDetails />}
                            />
                            <Route
                              path="/explore/scholarships/:id/apply"
                              element={<ScholarshipApplication />}
                            />
                            <Route
                              path="/profile/stats"
                              element={<StatsDetail />}
                            />
                            <Route
                              path="/profile/financial-statement"
                              element={<FinancialStatement />}
                            />
                            <Route
                              path="/profile/views"
                              element={<ProfileViews />}
                            />
                            <Route
                              path="/profile/timeline"
                              element={<EvolutionTimeline />}
                            />
                            <Route
                              path="/profile/evolution"
                              element={<EvolutionMode />}
                            />
                            <Route
                              path="/profile/passport"
                              element={<SportsPassport />}
                            />
                            <Route
                              path="/profile/referral"
                              element={<ReferralProgram />}
                            />
                            <Route path="/wallet" element={<Wallet />} />
                            <Route
                              path="/financials/transactions"
                              element={<TransactionHistory />}
                            />
                            <Route path="/goals" element={<GoalsDashboard />} />
                            <Route
                              path="/messages"
                              element={<MessagesList />}
                            />
                            <Route
                              path="/messages/:id"
                              element={<ChatRoom />}
                            />
                            <Route path="/messages/new" element={<NewChat />} />
                            <Route
                              path="/marketplace"
                              element={<Marketplace />}
                            />
                            <Route
                              path="/marketplace/product/:id"
                              element={<ProductDetails />}
                            />
                            <Route
                              path="/marketplace/cart"
                              element={<Cart />}
                            />
                            <Route
                              path="/marketplace/orders"
                              element={<OrderHistory />}
                            />
                            <Route
                              path="/marketplace/orders/:id"
                              element={<OrderDetails />}
                            />
                            {/* Rotas da Loja Oficial & Cartão Goplay */}
                            <Route path="/store" element={<StoreCatalog />} />
                            <Route
                              path="/store/product/:id"
                              element={<StoreProductDetails />}
                            />
                            <Route
                              path="/store/orders"
                              element={<StoreOrderHistory />}
                            />
                            <Route
                              path="/store/orders/:id"
                              element={<StoreOrderDetails />}
                            />
                            <Route path="/store/cart" element={<StoreCart />} />
                            <Route
                              path="/store/favorites"
                              element={<StoreFavorites />}
                            />
                            <Route
                              path="/goplay-card"
                              element={<GoplayCardWallet />}
                            />
                            <Route path="/jobs" element={<JobsList />} />
                            <Route path="/jobs/:id" element={<JobDetails />} />
                            <Route
                              path="/jobs/dashboard"
                              element={<RecruiterDashboard />}
                            />
                            <Route path="/ranking" element={<Ranking />} />
                            <Route path="/my-points" element={<MyPoints />} />
                            {/* Aliases de compatibilidade para links legados de notificações /gamification */}
                            <Route
                              path="/gamification/my-points"
                              element={<MyPoints />}
                            />
                            <Route
                              path="/gamification/mypoints"
                              element={<MyPoints />}
                            />
                            <Route
                              path="/notifications"
                              element={<Notifications />}
                            />
                            <Route path="/settings" element={<Settings />} />
                            <Route
                              path="/settings/privacy"
                              element={<PrivacySettings />}
                            />
                            <Route
                              path="/settings/pwa"
                              element={<PWASettings />}
                            />
                            <Route path="/admin" element={<AdminDashboard />} />
                            <Route path="/ai/coach" element={<AiCoach />} />
                            <Route
                              path="/ai/settings"
                              element={<AiCoachSettings />}
                            />
                            <Route
                              path="/ai/reports"
                              element={<PerformanceReports />}
                            />
                            <Route
                              path="/ai/library"
                              element={<ExerciseLibrary />}
                            />
                            <Route
                              path="/ai/motion-analysis"
                              element={<MotionAnalysis />}
                            />
                            <Route
                              path="/ai/injury-scanner"
                              element={<InjuryScanner />}
                            />
                            <Route
                              path="/ai/editor"
                              element={<VarzeaEditor />}
                            />
                            <Route
                              path="/ai/ghost-play"
                              element={<GhostPlay />}
                            />
                            <Route
                              path="/ai/arena-mode"
                              element={<ArenaMode />}
                            />
                            <Route path="/ai/avatar" element={<AiAvatar />} />
                            <Route path="/ai/oracle" element={<Oracle />} />
                            <Route
                              path="/ai/nft-creator"
                              element={<NftCreator />}
                            />
                            <Route
                              path="/ai/bot-da-verdade"
                              element={<BotDaVerdade />}
                            />
                            {/* Time Capsule Routes */}
                            <Route
                              path="/timecapsule"
                              element={<TimeCapsuleDashboard />}
                            />
                            <Route
                              path="/timecapsule/create"
                              element={<CreateCapsule />}
                            />
                            <Route
                              path="/timecapsule/:id"
                              element={<CapsuleDetail />}
                            />
                          </Route>
                        </Route>

                        {/* Protected Driver Routes */}
                        <Route element={<ProtectedRoute />}>
                          <Route
                            path="/ride/request/:driverId"
                            element={<RideRequest />}
                          />
                          <Route
                            path="/driver/dashboard"
                            element={<DriverDashboard />}
                          />
                          <Route
                            path="/driver/requests"
                            element={<DriverRequests />}
                          />
                          <Route
                            path="/driver/rewards"
                            element={<DriverRewards />}
                          />
                          <Route
                            path="/driver/history"
                            element={<DriverHistory />}
                          />
                          <Route
                            path="/driver/settings"
                            element={<DriverSettings />}
                          />
                        </Route>

                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </ChunkLoadErrorBoundary>
                </CartProvider>
              </BrandingProvider>
            </TooltipProvider>
          </AuthProvider>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
