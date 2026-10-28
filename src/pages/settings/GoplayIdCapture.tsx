import { useState, useRef, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  Camera,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  CameraOff,
  Sun,
  Eye,
  Scan,
  Sparkles,
  Info,
  Lock,
  ChevronRight,
  HelpCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { useT } from "@/context/LanguageContext"

type CaptureState = "requesting" | "streaming" | "captured" | "permission_denied" | "unsupported" | "device_error" | "generic_error" | "success" // Aguardando permissão do usuário // Câmera ativa em tempo real // Foto estática congelada em memória // Usuário negou ou bloqueou câmera // Navegador sem getUserMedia // Câmera ocupada ou indisponível // Erro genérico // Finalizado visualmente (protótipo concluído)

export default function GoplayIdCapture() {
  const navigate = useNavigate()
  const { t } = useT()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [state, setState] = useState<CaptureState>("requesting")
  const [errorMessage, setErrorMessage] = useState<string>("")
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [isFlashActive, setIsFlashActive] = useState<boolean>(false)
  const [showTipModal, setShowTipModal] = useState<boolean>(false)

  // Encerra a stream da câmera com segurança
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop()
        } catch {
          // ignore
        }
      })
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  // Inicializa a câmera frontal
  const startCamera = useCallback(async () => {
    stopStream()
    setState("requesting")
    setErrorMessage("")

    // Verifica compatibilidade de navegador
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setState("unsupported")
      setErrorMessage(
        "Seu navegador não oferece suporte à captura direta de câmera em tempo real. Tente abrir pelo Safari (iOS) ou Chrome (Android).",
      )
      return
    }

    try {
      // Solicita câmera frontal preferencialmente
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        // Reproduz explicitamente com tratamento de erro
        try {
          await videoRef.current.play()
        } catch {
          // Em alguns navegadores o autoplay pode resolver assincronamente
        }
      }

      setState("streaming")
    } catch (err: any) {
      console.warn("Goplay ID: Erro ao acessar câmera frontal:", err)

      if (
        err?.name === "NotAllowedError" ||
        err?.name === "PermissionDeniedError" ||
        err?.message?.includes("Permission denied")
      ) {
        setState("permission_denied")
        setErrorMessage(
          "O acesso à câmera frontal foi bloqueado. Para continuar, permita o acesso à câmera nas configurações do seu navegador ou do celular.",
        )
      } else if (
        err?.name === "NotFoundError" ||
        err?.name === "DevicesNotFoundError"
      ) {
        setState("device_error")
        setErrorMessage("Nenhuma câmera frontal detectada neste dispositivo.")
      } else if (
        err?.name === "NotReadableError" ||
        err?.name === "TrackStartError"
      ) {
        setState("device_error")
        setErrorMessage(
          "A câmera está em uso por outro aplicativo ou temporariamente indisponível. Feche outros apps e tente novamente.",
        )
      } else {
        setState("generic_error")
        setErrorMessage(
          err?.message ||
            "Não foi possível iniciar a captura de vídeo. Tente novamente.",
        )
      }
    }
  }, [stopStream])

  // Inicia a câmera na montagem
  useEffect(() => {
    startCamera()
    return () => {
      stopStream()
    }
  }, [startCamera, stopStream])

  // Vincula o stream novamente se o videoRef montar após permissão
  useEffect(() => {
    if (state === "streaming" && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current
        videoRef.current.play().catch(() => {})
      }
    }
  }, [state])

  // Ação: Capturar Selfie
  const handleCapture = () => {
    if (!videoRef.current) return

    const video = videoRef.current
    const videoWidth = video.videoWidth || 640
    const videoHeight = video.videoHeight || 480

    // Efeito de flash visual premium estilo banco digital
    setIsFlashActive(true)
    setTimeout(() => setIsFlashActive(false), 220)

    try {
      const canvas = canvasRef.current || document.createElement("canvas")
      canvas.width = videoWidth
      canvas.height = videoHeight

      const ctx = canvas.getContext("2d")
      if (!ctx) {
        toast({
          title: "Erro ao capturar",
          description: "Não foi possível gerar a moldura da selfie.",
          variant: "destructive",
        })
        return
      }

      // Espelhar imagem horizontalmente para a selfie corresponder ao preview do espelho
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      // Salva apenas em memória local do navegador (dataURL no estado)
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9)
      setCapturedImage(dataUrl)
      setState("captured")

      // Pausa / desliga a stream durante a revisão para economizar bateria
      stopStream()
    } catch (e: any) {
      console.error("Falha na captura local do frame:", e)
      toast({
        title: "Erro na captura",
        description: "Tente capturar novamente.",
        variant: "destructive",
      })
    }
  }

  // Ação: Tirar novamente
  const handleRetake = () => {
    setCapturedImage(null)
    startCamera()
  }

  // Ação: Continuar (finalização do protótipo)
  const handleContinue = () => {
    // Protótipo apenas: confirma localmente e descarta a imagem da memória
    setCapturedImage(null)
    setState("success")
    toast({
      title: "Goplay ID validado (Protótipo)",
      description:
        "Sua captura visual foi concluída com sucesso. Nenhuma foto foi salva nem enviada para servidores.",
    })
  }

  return (
    <div className="relative min-h-[100dvh] w-full bg-slate-950 text-white flex flex-col justify-between overflow-hidden select-none">
      {/* Canvas oculto para extração do snapshot */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      {/* Efeito flash de captura branca instantânea */}
      <div
        className={cn(
          "pointer-events-none fixed inset-0 z-50 bg-white transition-opacity duration-200",
          isFlashActive ? "opacity-90" : "opacity-0",
        )}
      />

      {/* ==================================================================== */}
      {/* CABEÇALHO SUPERIOR (Respeita safe-area-inset-top para iPhone e Android) */}
      {/* ==================================================================== */}
      <header className="relative z-20 w-full pt-safe px-4 pt-3 pb-2 flex items-center justify-between bg-gradient-to-b from-slate-950/90 via-slate-950/60 to-transparent">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            stopStream()
            navigate(-1)
          }}
          className="h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all backdrop-blur-md"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold tracking-wider uppercase text-white drop-shadow">
              Goplay <span className="text-gold">ID</span>
            </span>
            <Badge
              variant="outline"
              className="text-[9px] px-1.5 py-0 h-4 uppercase font-semibold border-gold/40 text-gold bg-gold/10 backdrop-blur-sm"
            >
              {t("goplayId.prototypeBadge")}
            </Badge>
          </div>
          <span className="text-[11px] text-slate-300 font-medium">
            {t("goplayId.subtitle")}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowTipModal(true)}
          className="h-10 w-10 rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all backdrop-blur-md"
          aria-label="Ajuda e dicas"
        >
          <HelpCircle className="h-5 w-5 text-gold" />
        </Button>
      </header>

      {/* ==================================================================== */}
      {/* ÁREA CENTRAL DE CAPTURA COM CÂMERA E MOLDURA OVAL BANCO DIGITAL      */}
      {/* ==================================================================== */}
      <main className="relative flex-1 w-full flex flex-col items-center justify-center px-4 py-2">
        {/* ESTADO: TRANSMISSÃO AO VIVO DA CÂMERA */}
        {state === "streaming" && (
          <div className="relative w-full max-w-sm aspect-[3/4] flex items-center justify-center">
            {/* Elemento de vídeo em tempo real (espelhado para selfie natural) */}
            <div className="absolute inset-0 rounded-[36px] overflow-hidden bg-black shadow-2xl border border-white/10">
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="w-full h-full object-cover transform -scale-x-100"
              />
              {/* Máscara de escurecimento periférico com recorte central */}
              <div className="absolute inset-0 bg-slate-950/40 pointer-events-none" />
            </div>

            {/* MOLDURA FACIAL OVAL (Estilo Bancos Digitais / Nubank / C6 / Inter) */}
            <div className="relative z-10 w-[78%] aspect-[3/4] max-h-[82%] rounded-[48%] pointer-events-none flex items-center justify-center transition-all duration-300">
              {/* Anel Externo Roxo Serenity pulsante suave */}
              <div className="absolute inset-0 rounded-[48%] border-2 border-primary/60 shadow-[0_0_24px_rgba(139,92,246,0.35)] animate-pulse" />

              {/* Anel Interno Dourado Soft com cantos de guia */}
              <div className="absolute inset-1 rounded-[48%] border-2 border-dashed border-gold/80" />

              {/* Guias nos 4 cantos da moldura */}
              <div className="absolute top-2 w-8 h-1 bg-gold rounded-full shadow-[0_0_8px_hsl(var(--gold))]" />
              <div className="absolute bottom-2 w-8 h-1 bg-gold rounded-full shadow-[0_0_8px_hsl(var(--gold))]" />
              <div className="absolute left-2 h-8 w-1 bg-gold rounded-full shadow-[0_0_8px_hsl(var(--gold))]" />
              <div className="absolute right-2 h-8 w-1 bg-gold rounded-full shadow-[0_0_8px_hsl(var(--gold))]" />

              {/* Linha de varredura biométrica suave */}
              <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-gold to-transparent opacity-75 animate-[bounce_3s_ease-in-out_infinite]" />
            </div>

            {/* Badge de status em tempo real sobreposto */}
            <div className="absolute bottom-3 z-10 flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 text-[11px] text-slate-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Câmera frontal ativa</span>
            </div>
          </div>
        )}

        {/* ESTADO: FOTO CAPTURADA (CONGELADA EM MEMÓRIA LOCAL) */}
        {state === "captured" && capturedImage && (
          <div className="relative w-full max-w-sm aspect-[3/4] flex items-center justify-center animate-in fade-in zoom-in-95 duration-200">
            <div className="relative w-full h-full rounded-[36px] overflow-hidden bg-black shadow-2xl border-2 border-gold/70">
              <img
                src={capturedImage}
                alt="Selfie capturada para o Goplay ID"
                className="w-full h-full object-cover"
              />
              {/* Overlay suave com grid de confirmação */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/30" />

              {/* Moldura de aprovação visual */}
              <div className="absolute inset-4 rounded-[32px] border border-gold/40 pointer-events-none" />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
                <Badge className="bg-emerald-500/90 hover:bg-emerald-500 text-white border-none gap-1 py-1 px-2.5 shadow-md">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selfie capturada com sucesso
                </Badge>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 bg-slate-900/85 backdrop-blur-md p-3 rounded-2xl border border-white/10 text-center">
                <p className="text-xs text-slate-200 font-medium">
                  Verifique se o seu rosto está nítido e bem iluminado antes de
                  continuar.
                </p>
                <p className="text-[10px] text-gold mt-1 flex items-center justify-center gap-1 font-mono">
                  <Lock className="h-3 w-3" /> Armazenada apenas na memória
                  local do app
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ESTADO: SOLICITANDO PERMISSÃO */}
        {state === "requesting" && (
          <div className="w-full max-w-sm aspect-[3/4] rounded-[36px] border border-white/10 bg-slate-900/60 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center space-y-4 animate-in fade-in">
            <div className="relative">
              <div className="h-24 w-24 rounded-full bg-primary/20 border-2 border-primary/50 flex items-center justify-center text-primary shadow-[0_0_30px_rgba(139,92,246,0.3)] animate-pulse">
                <Camera className="h-10 w-10 text-primary" />
              </div>
              <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-gold/20 border border-gold/50 flex items-center justify-center text-gold">
                <Scan className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">
                Solicitando acesso à câmera
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Por favor, toque em <strong>"Permitir"</strong> quando o
                navegador solicitar a autorização da câmera frontal.
              </p>
            </div>

            <div className="w-full pt-2">
              <div className="flex items-center justify-center gap-2 text-xs text-gold/90 bg-gold/10 border border-gold/20 rounded-xl py-2 px-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
                <span>
                  Privacidade garantida: nenhum dado sai deste celular.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ESTADO: PERMISSÃO NEGADA */}
        {state === "permission_denied" && (
          <div className="w-full max-w-sm rounded-[32px] border border-destructive/40 bg-slate-900/80 backdrop-blur-xl p-6 text-center space-y-4 shadow-xl">
            <div className="h-20 w-20 mx-auto rounded-full bg-destructive/15 border border-destructive/40 flex items-center justify-center text-destructive">
              <CameraOff className="h-9 w-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">
                Permissão de Câmera Negada
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {errorMessage ||
                  "O Goplay ID precisa de permissão da câmera frontal para exibir a moldura de captura."}
              </p>
            </div>

            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3 text-left space-y-2 text-xs text-slate-300">
              <p className="font-semibold text-white flex items-center gap-1.5">
                <Info className="h-4 w-4 text-gold" /> Como ativar no seu
                celular:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400">
                <li>
                  Toque no ícone de cadeado/permissões na barra de navegação;
                </li>
                <li>
                  Ative a opção de <strong>Câmera</strong>;
                </li>
                <li>
                  Recarregue ou toque em <strong>Tentar novamente</strong>{" "}
                  abaixo.
                </li>
              </ol>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={startCamera}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2 shadow-lg"
              >
                <RefreshCw className="h-4 w-4" />
                Tentar novamente
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className="w-full h-10 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Voltar às configurações
              </Button>
            </div>
          </div>
        )}

        {/* ESTADO: CÂMERA INDISPONÍVEL / ERRO DE DISPOSITIVO OU GENÉRICO */}
        {(state === "device_error" ||
          state === "generic_error" ||
          state === "unsupported") && (
          <div className="w-full max-w-sm rounded-[32px] border border-amber-500/40 bg-slate-900/80 backdrop-blur-xl p-6 text-center space-y-4 shadow-xl">
            <div className="h-20 w-20 mx-auto rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <AlertTriangle className="h-9 w-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-white">
                {state === "unsupported"
                  ? "Navegador não compatível"
                  : "Câmera Indisponível"}
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                {errorMessage ||
                  "Não foi possível acessar a câmera do aparelho no momento."}
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={startCamera}
                className="w-full h-11 rounded-xl bg-gold hover:bg-gold/90 text-slate-950 font-bold gap-2 shadow-lg"
              >
                <RefreshCw className="h-4 w-4" />
                Tentar novamente
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className="w-full h-10 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Voltar
              </Button>
            </div>
          </div>
        )}

        {/* ESTADO: SUCESSO (FINALIZAÇÃO DO PROTÓTIPO) */}
        {state === "success" && (
          <div className="w-full max-w-sm rounded-[32px] border border-emerald-500/40 bg-slate-900/90 backdrop-blur-xl p-6 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="h-20 w-20 mx-auto rounded-full bg-emerald-500/15 border-2 border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 animate-bounce" />
            </div>

            <div className="space-y-2">
              <Badge className="bg-gold/20 text-gold border-gold/40 text-[10px] uppercase font-bold">
                Protótipo Concluído
              </Badge>
              <h2 className="text-xl font-bold text-white">
                Captura Registrada Localmente!
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                A experiência visual do <strong>Goplay ID</strong> foi testada
                com sucesso. Nenhuma foto ou dado biométrico foi armazenado no
                banco ou enviado a servidores externos.
              </p>
            </div>

            <div className="bg-slate-950/70 border border-white/10 rounded-2xl p-3 text-left space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>100% em conformidade com as diretrizes:</span>
              </div>
              <p className="text-[11px] text-slate-400">
                • Câmera frontal executada via getUserMedia
                <br />• Imagem processada somente em memória local
                <br />• Nenhuma cobrança de API ou serviço terceiro
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button
                onClick={() => {
                  setState("requesting")
                  startCamera()
                }}
                variant="outline"
                className="w-full h-11 rounded-xl border-white/20 text-white hover:bg-white/10 font-medium gap-2"
              >
                <RefreshCw className="h-4 w-4 text-gold" />
                Testar captura novamente
              </Button>
              <Button
                onClick={() => navigate("/settings")}
                className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
              >
                Concluir e voltar
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* ==================================================================== */}
      {/* RODAPÉ: INSTRUÇÕES CURTAS + BOTÕES DE AÇÃO (Padrão Banco Digital)    */}
      {/* ==================================================================== */}
      <footer className="relative z-20 w-full pb-safe px-4 pb-4 pt-2 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent">
        <div className="max-w-sm mx-auto space-y-3">
          {/* Instruções curtas em cards de 3 passos */}
          {state === "streaming" && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center gap-1">
                <Scan className="h-4 w-4 text-gold" />
                <span className="text-[10px] leading-tight text-slate-300 font-medium">
                  Centralize o rosto
                </span>
              </div>
              <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center gap-1">
                <Sun className="h-4 w-4 text-gold" />
                <span className="text-[10px] leading-tight text-slate-300 font-medium">
                  Boa iluminação
                </span>
              </div>
              <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2 flex flex-col items-center justify-center gap-1">
                <Eye className="h-4 w-4 text-gold" />
                <span className="text-[10px] leading-tight text-slate-300 font-medium">
                  Olhe para a câmera
                </span>
              </div>
            </div>
          )}

          {/* BOTÕES PRINCIPAIS DE FLUXO */}
          {state === "streaming" && (
            <div className="pt-1">
              <Button
                onClick={handleCapture}
                className="w-full h-14 rounded-2xl bg-gradient-to-r from-primary to-purple-700 hover:from-primary/90 hover:to-purple-600 text-white font-bold text-base shadow-[0_0_25px_rgba(139,92,246,0.5)] active:scale-[0.98] transition-all gap-2.5 border border-primary/40"
              >
                <div className="h-7 w-7 rounded-full bg-white/20 flex items-center justify-center">
                  <Camera className="h-4 w-4 text-white" />
                </div>
                <span>Capturar selfie</span>
              </Button>
            </div>
          )}

          {state === "captured" && (
            <div className="flex gap-2.5 pt-1">
              <Button
                variant="outline"
                onClick={handleRetake}
                className="flex-1 h-13 rounded-2xl border-white/20 bg-white/5 hover:bg-white/15 text-white font-medium text-sm gap-2"
              >
                <RefreshCw className="h-4 w-4 text-gold" />
                <span>Tirar novamente</span>
              </Button>

              <Button
                onClick={handleContinue}
                className="flex-1 h-13 rounded-2xl bg-gradient-to-r from-gold via-amber-400 to-amber-500 hover:from-gold/90 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-[0_0_20px_hsl(var(--gold)/0.4)] gap-1.5"
              >
                <span>Continuar</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Aviso discreto de segurança e protótipo */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 pt-0.5">
            <Lock className="h-3 w-3 text-gold/80" />
            <span>
              Processamento 100% no navegador • Sem envio a servidores
            </span>
          </div>
        </div>
      </footer>

      {/* ==================================================================== */}
      {/* MODAL DE AJUDA E DICAS DE POSICIONAMENTO                            */}
      {/* ==================================================================== */}
      {showTipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-gold/20 flex items-center justify-center text-gold">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-white text-base">
                  Dicas Goplay ID
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTipModal(false)}
                className="h-8 w-8 p-0 rounded-full text-slate-400 hover:text-white"
              >
                ✕
              </Button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex gap-2.5 items-start bg-slate-950/60 p-3 rounded-xl border border-white/5">
                <Sun className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">
                    Iluminação Frontal
                  </strong>
                  <span>
                    Evite luz forte atrás de você (como janelas ou lâmpadas
                    acesas no fundo).
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 items-start bg-slate-950/60 p-3 rounded-xl border border-white/5">
                <Scan className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">
                    Ajuste na Moldura
                  </strong>
                  <span>
                    Mantenha o rosto alinhado dentro do contorno oval até os
                    cantos ficarem dourados.
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 items-start bg-slate-950/60 p-3 rounded-xl border border-white/5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">Protótipo Seguro</strong>
                  <span>
                    Esta tela é um protótipo visual. Nenhuma foto é transmitida
                    pela internet ou salva em nuvem.
                  </span>
                </div>
              </div>
            </div>

            <Button
              onClick={() => setShowTipModal(false)}
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold"
            >
              Entendido
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
