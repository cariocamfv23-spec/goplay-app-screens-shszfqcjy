import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Camera, ImageIcon, Loader2, Trash2, Video } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  storiesService,
  validateImageFile,
  validateVideoFile,
} from "@/services/stories"
import type { StoryVisibility } from "@/services/stories"

interface CreateStoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  /** Modalidade sugerida (vem do perfil do atleta) */
  defaultSport?: string | null
  onPublished: () => void
}

type PickMode = "camera" | "gallery"

export function CreateStoryDialog({
  open,
  onOpenChange,
  userId,
  defaultSport,
  onPublished,
}: CreateStoryDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isVideo, setIsVideo] = useState(false)
  const [caption, setCaption] = useState("")
  const [sport, setSport] = useState<string>(defaultSport || "Futebol")
  const [visibility, setVisibility] = useState<StoryVisibility>("followers")
  const [publishing, setPublishing] = useState(false)
  const [progressStep, setProgressStep] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryImageRef = useRef<HTMLInputElement>(null)
  const galleryVideoRef = useRef<HTMLInputElement>(null)

  const reset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    setIsVideo(false)
    setCaption("")
    setSport(defaultSport || "Futebol")
    setVisibility("followers")
    setPublishing(false)
    setProgressStep(null)
    setError(null)
  }

  const handleOpenChange = (next: boolean) => {
    if (!publishing) {
      if (!next) reset()
      onOpenChange(next)
    }
  }

  const acceptFile = async (picked: File) => {
    setError(null)
    if (picked.type.startsWith("video/")) {
      const v = await validateVideoFile(picked)
      if (!v.ok) {
        setError(v.error || "Vídeo inválido.")
        return
      }
      setIsVideo(true)
    } else {
      const v = validateImageFile(picked)
      if (!v.ok) {
        setError(v.error || "Imagem inválida.")
        return
      }
      setIsVideo(false)
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(picked)
    setPreviewUrl(URL.createObjectURL(picked))
  }

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = "" // permite re-selecionar o mesmo arquivo
    if (f) await acceptFile(f)
  }

  const handlePick = (ref: React.RefObject<HTMLInputElement | null>) => {
    ref.current?.click()
  }

  const handlePublish = async () => {
    if (!file || publishing) return
    setPublishing(true)
    setError(null)

    try {
      let payload: Blob = file
      let thumbBlob: Blob | null = null

      if (!isVideo) {
        setProgressStep("compressing")
        const { compressImage } = await import("@/lib/chat-media-upload")
        payload = await compressImage(file, {
          maxWidth: 1080,
          maxHeight: 1080,
          quality: 0.8,
        })
        thumbBlob = await compressImage(file, {
          maxWidth: 200,
          maxHeight: 200,
          quality: 0.7,
        })
      }

      const { error: publishError } = await storiesService.publishStory({
        userId,
        file: payload,
        mediaType: isVideo ? "video" : "image",
        caption: caption.trim() || null,
        sport,
        visibility,
        thumbBlob,
        onProgress: (step) =>
          setProgressStep(step === "uploading" ? "uploading" : step),
      })

      if (publishError) {
        setError(publishError.message)
        setPublishing(false)
        setProgressStep(null)
        return
      }

      reset()
      onOpenChange(false)
      onPublished()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setPublishing(false)
      setProgressStep(null)
    }
  }

  const stepLabel: Record<string, string> = {
    compressing: "Comprimindo mídia…",
    uploading: "Enviando ao servidor…",
    saving: "Registrando story…",
    done: "Publicado!",
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md bg-background border-border">
        <DialogHeader>
          <DialogTitle>Seu Story</DialogTitle>
          <DialogDescription>
            Publique uma foto ou vídeo que desaparece em 24 horas.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          className="hidden"
          onChange={onInputChange}
        />
        <input
          ref={galleryImageRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={onInputChange}
        />
        <input
          ref={galleryVideoRef}
          type="file"
          accept="video/mp4,video/webm,video/*"
          className="hidden"
          onChange={onInputChange}
        />

        {!previewUrl ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handlePick(cameraInputRef)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
            >
              <Camera className="h-6 w-6" />
              Câmera
            </button>
            <button
              type="button"
              onClick={() => handlePick(galleryImageRef)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
            >
              <ImageIcon className="h-6 w-6" />
              Galeria (foto)
            </button>
            <button
              type="button"
              onClick={() => handlePick(galleryVideoRef)}
              className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground hover:border-primary hover:text-foreground transition-colors"
            >
              <Video className="h-4 w-4" />
              Galeria (vídeo · máx. 60s / 50MB)
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-xl border border-border bg-black/40">
              {isVideo ? (
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  className="max-h-72 w-full object-contain"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt="Pré-visualização do story"
                  className="max-h-72 w-full object-contain"
                />
              )}
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="absolute right-2 top-2 h-8 w-8"
                onClick={() => {
                  if (previewUrl) URL.revokeObjectURL(previewUrl)
                  setFile(null)
                  setPreviewUrl(null)
                  setIsVideo(false)
                }}
                aria-label="Remover mídia"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="story-caption">Legenda (opcional)</Label>
              <Input
                id="story-caption"
                value={caption}
                maxLength={300}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Conta o que aconteceu no treino…"
              />
              <p className="text-xs text-muted-foreground">
                {caption.length}/300
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Modalidade</Label>
                <Select value={sport} onValueChange={setSport}>
                  <SelectTrigger>
                    <SelectValue placeholder="Modalidade" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {SPORT_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quem pode ver</Label>
                <Select
                  value={visibility}
                  onValueChange={(v) => setVisibility(v as StoryVisibility)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="followers">Seguidores</SelectItem>
                    <SelectItem value="public">Público</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {publishing && progressStep && (
          <div className="space-y-2">
            <Progress value={undefined} className="h-1" />
            <p className="text-xs text-muted-foreground animate-pulse">
              {stepLabel[progressStep] || "Processando…"}
            </p>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={publishing}
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!file || publishing}
            onClick={handlePublish}
            className={cn(publishing && "opacity-70")}
          >
            {publishing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Publicando…
              </>
            ) : (
              "Publicar"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Lista curta de modalidades para o seletor (top do catálogo)
const SPORT_OPTIONS = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei de quadra",
  "Vôlei de praia",
  "Handebol",
  "Natação",
  "Judô",
  "Jiu-jitsu",
  "Boxe",
  "Atletismo",
  "Ciclismo",
  "Corrida",
  "Tênis",
  "Surfe",
  "Crossfit",
]
