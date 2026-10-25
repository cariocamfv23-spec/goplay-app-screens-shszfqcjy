import { useState, useRef, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { toast } from "sonner"
import {
  Video,
  Camera,
  FolderOpen,
  X,
  UploadCloud,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
} from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { feedService, PostItem } from "@/services/feed"

const MAX_VIDEO_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB (limite do bucket Supabase)
const ACCEPTED_EXTENSIONS = ["mp4", "webm", "mov", "m4v"]
const ACCEPTED_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]

export interface MoveCreateVideoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onVideoPublished?: (newPost: PostItem) => void
}

export function MoveCreateVideoModal({
  open,
  onOpenChange,
  onVideoPublished,
}: MoveCreateVideoModalProps) {
  const { user } = useAuth()

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null)
  const [caption, setCaption] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [videoDuration, setVideoDuration] = useState<number | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  const galleryInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const previewVideoRef = useRef<HTMLVideoElement>(null)
  const progressIntervalRef = useRef<any>(null)

  // Limpa URLs de objeto criadas para evitar vazamento de memória
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl)
      }
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }
  }, [videoPreviewUrl])

  const resetForm = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl)
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
      progressIntervalRef.current = null
    }
    setSelectedFile(null)
    setVideoPreviewUrl(null)
    setCaption("")
    setIsSubmitting(false)
    setUploadProgress(0)
    setVideoDuration(null)
    setValidationError(null)
    if (galleryInputRef.current) galleryInputRef.current.value = ""
    if (cameraInputRef.current) cameraInputRef.current.value = ""
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (isSubmitting) {
      // Impede fechar acidentalmente durante upload
      return
    }
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const validateAndSetFile = (file: File) => {
    setValidationError(null)

    // Validação de tipo MIME e extensão
    const ext = file.name.split(".").pop()?.toLowerCase() || ""
    const isMimeValid =
      file.type.startsWith("video/") || ACCEPTED_MIME_TYPES.includes(file.type)
    const isExtValid = ACCEPTED_EXTENSIONS.includes(ext)

    if (!isMimeValid && !isExtValid) {
      const msg =
        "Formato de vídeo não suportado. Por favor, envie vídeos em MP4 ou WebM."
      setValidationError(msg)
      toast.error(msg)
      return
    }

    // Validação de tamanho (limite 20 MB do Supabase)
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1)
      const msg = `O arquivo tem ${sizeMB} MB e excede o limite máximo de 20 MB do GoPlay. Selecione um vídeo mais curto ou com resolução menor.`
      setValidationError(msg)
      toast.error(msg, { duration: 5000 })
      return
    }

    if (file.size === 0) {
      const msg = "O arquivo de vídeo selecionado está vazio."
      setValidationError(msg)
      toast.error(msg)
      return
    }

    // Revoga prévia anterior se existente
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl)
    }

    const previewUrl = URL.createObjectURL(file)
    setSelectedFile(file)
    setVideoPreviewUrl(previewUrl)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      validateAndSetFile(file)
    }
  }

  const handleRemoveSelectedVideo = () => {
    if (isSubmitting) return
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl)
    }
    setSelectedFile(null)
    setVideoPreviewUrl(null)
    setVideoDuration(null)
    setValidationError(null)
    if (galleryInputRef.current) galleryInputRef.current.value = ""
    if (cameraInputRef.current) cameraInputRef.current.value = ""
  }

  const handlePublish = async () => {
    // Bloqueio rigoroso contra duplo envio
    if (isSubmitting) return

    if (!user?.id) {
      toast.error("Você precisa estar conectado para publicar um vídeo.")
      return
    }

    if (!selectedFile) {
      toast.error("Selecione ou grave um vídeo antes de publicar.")
      return
    }

    if (selectedFile.size > MAX_VIDEO_SIZE_BYTES) {
      toast.error("O vídeo excede o limite de 20 MB.")
      return
    }

    setIsSubmitting(true)
    setUploadProgress(10)

    // Simulação progressiva de progresso durante envio real
    progressIntervalRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 88) {
          return prev
        }
        return prev + 6
      })
    }, 250)

    try {
      const finalCaption = caption.trim()

      const { data, error } = await feedService.createPost({
        userId: user.id,
        content: finalCaption,
        mediaFiles: [selectedFile],
        postType: "video",
      })

      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
        progressIntervalRef.current = null
      }

      if (error || !data) {
        const errorMsg =
          error?.message || "Falha na conexão durante o envio do vídeo."
        console.error("[MoveCreateVideoModal] Erro ao publicar:", error)
        toast.error(`Não foi possível publicar o vídeo: ${errorMsg}`)
        setIsSubmitting(false)
        setUploadProgress(0)
        return
      }

      setUploadProgress(100)

      toast.success("Vídeo publicado com sucesso no MOVE! 🎉", {
        description: "Seu lance já está disponível no feed da comunidade.",
        duration: 4000,
      })

      if (onVideoPublished) {
        onVideoPublished(data)
      }

      // Pequeno timeout suave para exibir barra em 100% antes de fechar
      setTimeout(() => {
        resetForm()
        onOpenChange(false)
      }, 500)
    } catch (err: any) {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
        progressIntervalRef.current = null
      }
      setIsSubmitting(false)
      setUploadProgress(0)
      console.error("[MoveCreateVideoModal] Exceção:", err)
      toast.error(
        err?.message ||
          "Erro inesperado ao enviar o vídeo. Verifique sua conexão e tente novamente.",
      )
    }
  }

  const formatFileSize = (bytes: number) => {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg bg-zinc-950 text-white border-zinc-800 p-0 overflow-hidden shadow-2xl">
        {/* Cabeçalho estilizado Serenity + Soft Gold */}
        <div className="bg-gradient-to-r from-purple-900/60 via-purple-950/40 to-amber-900/30 p-5 border-b border-zinc-800/80 relative">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-purple-500 to-amber-500 p-[1px] shadow-lg">
              <div className="h-full w-full rounded-[11px] bg-zinc-950 flex items-center justify-center">
                <Video className="h-5 w-5 text-amber-400" />
              </div>
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                Publicar no MOVE
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-300 border border-amber-400/30">
                  Vídeo Vertical
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-400 mt-0.5">
                Compartilhe seu lance esportivo diretamente com a comunidade
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Inputs de arquivo ocultos (um para galeria, outro com capture para câmera) */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          className="hidden"
          onChange={handleFileChange}
          disabled={isSubmitting}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="video/mp4,video/webm,video/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
          disabled={isSubmitting}
        />

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
          {/* Área de Seleção / Pré-visualização do Vídeo */}
          {!videoPreviewUrl ? (
            <div className="space-y-3">
              <div className="border-2 border-dashed border-zinc-800 hover:border-purple-500/50 rounded-2xl p-6 transition-colors bg-zinc-900/40 text-center">
                <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-purple-500/20 to-amber-500/20 border border-purple-500/30 flex items-center justify-center mb-3">
                  <Video className="w-7 h-7 text-amber-400" />
                </div>
                <h4 className="text-sm font-semibold text-zinc-200 mb-1">
                  Escolha como deseja enviar seu lance
                </h4>
                <p className="text-xs text-zinc-400 max-w-xs mx-auto mb-4">
                  Vídeos no formato vertical (estilo TikTok/Reels) com até{" "}
                  <strong className="text-amber-300">20 MB</strong> em MP4 ou
                  WebM.
                </p>

                <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="border-zinc-700 bg-zinc-900/80 hover:bg-purple-950/40 hover:border-purple-500/60 text-white text-xs h-11 gap-2 font-medium"
                  >
                    <Camera className="w-4 h-4 text-purple-400" />
                    Gravar Câmera
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="border-zinc-700 bg-zinc-900/80 hover:bg-amber-950/40 hover:border-amber-500/60 text-white text-xs h-11 gap-2 font-medium"
                  >
                    <FolderOpen className="w-4 h-4 text-amber-400" />
                    Galeria / Arquivo
                  </Button>
                </div>
              </div>

              {validationError && (
                <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <p>{validationError}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Card de Prévia do Vídeo Vertical */}
              <div className="relative rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-xl max-h-80 flex items-center justify-center">
                <video
                  ref={previewVideoRef}
                  src={videoPreviewUrl}
                  controls
                  playsInline
                  className="max-h-80 w-auto object-contain mx-auto rounded-xl"
                  onLoadedMetadata={(e) => {
                    const dur = (e.target as HTMLVideoElement).duration
                    if (dur && !Number.isNaN(dur)) {
                      setVideoDuration(dur)
                    }
                  }}
                />

                {!isSubmitting && (
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    onClick={handleRemoveSelectedVideo}
                    className="absolute top-2.5 right-2.5 h-7 w-7 rounded-full shadow-lg opacity-90 hover:opacity-100"
                    title="Remover e escolher outro vídeo"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>

              {/* Informações do arquivo selecionado */}
              {selectedFile && (
                <div className="flex items-center justify-between text-[11px] px-3 py-2 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-300">
                  <div className="flex items-center gap-2 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate font-medium">
                      {selectedFile.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-zinc-400">
                    <span>{formatFileSize(selectedFile.size)}</span>
                    {videoDuration && (
                      <span>• {Math.round(videoDuration)}s</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Campo de Legenda */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="video-caption"
                className="text-xs font-semibold text-zinc-300"
              >
                Legenda do lance
              </Label>
              <span className="text-[10px] text-zinc-500 font-mono">
                {caption.length}/280
              </span>
            </div>
            <Textarea
              id="video-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value.slice(0, 280))}
              placeholder="Descreva a jogada, seu treino, táticas ou marque a modalidade... (ex: Lance final do campeonato! 🏀)"
              disabled={isSubmitting}
              className="min-h-[85px] bg-zinc-900/60 border-zinc-800 focus:border-purple-500 text-white placeholder:text-zinc-600 resize-none text-xs leading-relaxed"
            />
          </div>

          {/* Barra de Progresso durante Upload */}
          {isSubmitting && (
            <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-2 animate-in fade-in">
              <div className="flex items-center justify-between text-xs">
                <span className="text-purple-300 font-semibold flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                  {uploadProgress < 90
                    ? "Enviando arquivo ao GoPlay..."
                    : "Finalizando publicação..."}
                </span>
                <span className="text-amber-400 font-mono font-bold">
                  {uploadProgress}%
                </span>
              </div>
              <Progress
                value={uploadProgress}
                className="h-2 bg-zinc-800 [&>div]:bg-gradient-to-r [&>div]:from-purple-500 [&>div]:to-amber-400"
              />
              <p className="text-[10px] text-zinc-400 text-center">
                Não feche esta tela enquanto o vídeo está sendo processado.
              </p>
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div className="p-4 bg-zinc-950/80 border-t border-zinc-800/80 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
            className="text-zinc-400 hover:text-white text-xs"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            onClick={handlePublish}
            disabled={!selectedFile || isSubmitting}
            className="bg-gradient-to-r from-purple-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold text-xs px-6 h-10 shadow-lg shadow-purple-950/50 gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publicando...
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                Publicar Vídeo
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
