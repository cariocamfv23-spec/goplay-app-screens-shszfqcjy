import { useState, useEffect } from "react"
import { useNavigate, useLocation, Link } from "react-router-dom"
import { analyticsService } from "@/services/analytics"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Logo } from "@/components/Logo"
import {
  Loader2,
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle2,
} from "lucide-react"
import { toast } from "sonner"
import { SportsWallpaper } from "@/components/SportsWallpaper"
import { useAuth } from "@/hooks/use-auth"
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton"
import { useLanguage } from "@/context/LanguageContext"
import { LanguageSelector } from "@/components/LanguageSelector"

export default function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signUp, signInWithGoogle } = useAuth()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [awaitingEmailConfirmation, setAwaitingEmailConfirmation] =
    useState(false)

  // Captura código de convite da URL (?ref= ou ?code=) e preserva no localStorage
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const codeParam =
      params.get("ref") || params.get("code") || params.get("invite")
    if (codeParam) {
      try {
        localStorage.setItem(
          "goplay_referral_code",
          codeParam.trim().toUpperCase(),
        )
      } catch {
        // safe fallback
      }
    }
  }, [location.search])

  const handleGoogleSignup = async () => {
    setGoogleLoading(true)
    try {
      const params = new URLSearchParams(location.search)
      const redirectParam = params.get("redirect")
      const targetPath =
        redirectParam && redirectParam.startsWith("/")
          ? redirectParam
          : "/onboarding"

      const { error } = await signInWithGoogle(targetPath)
      if (error) {
        if (
          error.message?.includes("provider is not enabled") ||
          error.message?.includes("Unsupported provider") ||
          error.message?.includes("not supported")
        ) {
          toast.error(
            "O cadastro com Google ainda não está ativado no painel do Supabase.",
            {
              description:
                "Acesse Authentication > Providers > Google no painel Supabase para configurar as credenciais Client ID e Secret do Google Cloud.",
              duration: 6000,
            },
          )
        } else {
          toast.error(error.message || "Erro ao iniciar cadastro com Google.")
        }
      }
    } catch (err: any) {
      toast.error("Não foi possível conectar com o Google no momento.")
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanPassword = password.trim()

    if (!cleanName || !cleanEmail || !cleanPassword) {
      toast.error(t("auth.register.fillAllFields"))
      return
    }

    if (cleanPassword.length < 6) {
      toast.error(t("auth.register.passwordMinError"))
      return
    }

    setLoading(true)

    try {
      // Obtém código de convite da URL ou do localStorage
      const searchParams = new URLSearchParams(location.search)
      const urlCode =
        searchParams.get("ref") ||
        searchParams.get("code") ||
        searchParams.get("invite")
      let referralCode: string | undefined = urlCode
        ? urlCode.trim().toUpperCase()
        : undefined
      if (!referralCode) {
        try {
          const stored = localStorage.getItem("goplay_referral_code")
          if (stored) referralCode = stored.trim().toUpperCase()
        } catch {
          // safe
        }
      }

      const signupMetadata: Record<string, any> = {
        full_name: cleanName,
        account_type: "athlete",
      }
      if (referralCode) {
        signupMetadata.referral_code = referralCode
      }

      const { data, error } = await signUp(
        cleanEmail,
        cleanPassword,
        signupMetadata as any,
      )

      if (error) {
        if (
          error.message?.includes("User already registered") ||
          error.message?.includes("already registered")
        ) {
          toast.error(t("auth.register.alreadyRegistered"))
        } else {
          toast.error(error.message || t("common.error"))
        }
        return
      }

      const redirectUrl = searchParams.get("redirect")

      // Record signup telemetry event
      analyticsService.trackEvent({
        eventName: "user_signup_completed",
        userId: data?.user?.id || null,
        metadata: {
          account_type: "athlete",
          has_redirect: !!redirectUrl,
        },
      })

      // If user session is created immediately (e-mail confirmation disabled or confirmed)
      if (data?.session) {
        // Se houver código de convite persistido e a sessão já foi aberta imediatamente,
        // aciona claimReferralCode por garantia idempotente (caso o trigger já tenha processado, retorna already_processed)
        if (referralCode) {
          import("@/services/my-points")
            .then(({ myPointsService }) => {
              myPointsService.claimReferralCode(referralCode!)
            })
            .catch(() => {})
        }
        toast.success(t("auth.register.accountCreatedSuccess"))
        if (redirectUrl && redirectUrl.startsWith("/")) {
          navigate(redirectUrl, { replace: true })
        } else {
          navigate("/onboarding")
        }
      } else if (data?.user && !data?.session) {
        // Confirmation email required
        setAwaitingEmailConfirmation(true)
        toast.success(t("auth.register.registrationCompletedEmail"), {
          description: t("auth.register.confirmationLinkSent"),
        })
      } else {
        toast.success(t("auth.register.accountCreatedSuccess"))
        if (redirectUrl && redirectUrl.startsWith("/")) {
          navigate(redirectUrl, { replace: true })
        } else {
          navigate("/onboarding")
        }
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro inesperado ao cadastrar")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Global Background Pattern */}
      <SportsWallpaper />

      {/* Seletor Compacto no canto superior direito */}
      <div className="absolute top-4 right-4 z-20">
        <LanguageSelector variant="compact" align="end" />
      </div>

      <div className="relative z-10 w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex justify-center mb-8">
          <Logo variant="full" className="scale-125" />
        </div>

        <Card className="border-border/50 shadow-2xl bg-background/95 backdrop-blur-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">
              {awaitingEmailConfirmation
                ? t("auth.register.confirmEmailTitle")
                : t("auth.register.createAccount")}
            </CardTitle>
            <CardDescription className="text-center">
              {awaitingEmailConfirmation
                ? t("auth.register.confirmSubtitle", { email })
                : t("auth.register.createSubtitle")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {awaitingEmailConfirmation ? (
              <div className="py-6 flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("auth.register.confirmInstructions")}
                </p>
                <Button
                  onClick={() => navigate("/login")}
                  className="w-full mt-2 font-semibold"
                >
                  {t("auth.register.goToLogin")}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    {t("auth.register.fullNameLabel")}
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="name"
                      placeholder={t("auth.register.fullNamePlaceholder")}
                      className="pl-9"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">{t("auth.register.emailLabel")}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      placeholder={t("auth.register.emailPlaceholder")}
                      type="email"
                      className="pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">
                    {t("auth.register.passwordLabel")}
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      className="pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full font-black text-base shadow-[0_4px_20px_rgba(124,58,237,0.35)]"
                  disabled={loading || googleLoading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("auth.register.submittingButton")}
                    </>
                  ) : (
                    <>
                      {t("auth.register.submitButton")}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>

                {/* Separator */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border/60" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-3 text-muted-foreground font-medium">
                      {t("auth.register.orSignUpWith")}
                    </span>
                  </div>
                </div>

                {/* Google Sign up */}
                <GoogleSignInButton
                  onClick={handleGoogleSignup}
                  loading={googleLoading}
                  disabled={loading || googleLoading}
                />
              </form>
            )}
          </CardContent>
          <CardFooter className="flex flex-col items-center gap-3">
            <p className="text-[11px] text-muted-foreground text-center leading-relaxed max-w-sm px-2">
              Ao criar a conta você concorda com os{" "}
              <Link
                to="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold"
              >
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link
                to="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold"
              >
                Política de Privacidade
              </Link>{" "}
              (proteção a dados de atletas e menores de 18 anos conforme a
              LGPD).
            </p>

            <p className="text-sm text-muted-foreground">
              {t("auth.register.alreadyHaveAccount")}{" "}
              <Button
                variant="link"
                className="px-0 text-primary"
                onClick={() => navigate("/login")}
              >
                {t("auth.register.enterLink")}
              </Button>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
