/**
 * GoPlay Stories — Fase 2.4: Editor Criativo de Stories
 * CreateStoryDialog com toolbar de criação (texto personalizado, figurinhas
 * esportivas e emojis) e camada de gestos (arrastar/girar/redimensionar),
 * preservando 100% do fluxo de publicação real (upload + INSERT em stories).
 */

import { useMemo, useRef, useState } from "react"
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
import {
  Camera,
  ImageIcon,
  Loader2,
  Plus,
  Smile,
  Trash2,
  Video,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  storiesService,
  validateImageFile,
  validateVideoFile,
} from "@/services/stories"
import type { StoryVisibility } from "@/services/stories"
import {
  MAX_STORY_ELEMENTS,
  createAvatarElement,
  createEmojiElement,
  createPhotoElement,
  createStickerElement,
  createTextElement,
  type StoryCreativeElement,
  type StoryTextStyles,
  type StoryUniformColors,
} from "./story-elements"
import { StoryAvatarPicker } from "./StoryAvatarPicker"
import {
  StoryEmojiPicker,
  StoryStickerPicker,
  StoryTextEditor,
} from "./StoryCreativeToolbar"
import {
  EditableElementLayer,
  type StoryGestureLockRef,
} from "./StoryCreativeLayer"
import {
  DEFAULT_PHOTO_TRANSFORM,
  StoryPhotoLayer,
  type PhotoTransform,
} from "./StoryPhotoLayer"

interface CreateStoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  /** Modalidade sugerida (vem do perfil do atleta) */
  defaultSport?: string | null
  onPublished: () => void
}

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

  // ---- Editor Criativo (Fase 2.4) ----
  const [elements, setElements] = useState<StoryCreativeElement[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  /**
   * Transformação da FOTO de fundo (padrão Instagram) — manipulada por gestos
   * diretos na própria foto (StoryPhotoLayer), sem menus de direção.
   * É persistida como elemento type="photo" em stories.elements.
   */
  const [photoTransform, setPhotoTransform] = useState<PhotoTransform>(
    DEFAULT_PHOTO_TRANSFORM,
  )
  /** true quando o usuário já manipulou a foto (há transformação a publicar). */
  const [photoTouched, setPhotoTouched] = useState(false)
  const [textEditorOpen, setTextEditorOpen] = useState(false)
  const [stickerPickerOpen, setStickerPickerOpen] = useState(false)
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false)
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false)
  /** Elemento em edição (id) — quando null e o editor de texto abre, é criação. */
  const [editingTextId, setEditingTextId] = useState<string | null>(null)
  /**
   * Trava compartilhada entre foto e figurinha: quando um gesto multitouch
   * começa em um deles, o outro ignora novos ponteiros (sem "disputa").
   */
  const gestureLockRef =
    useRef<StoryGestureLockRef extends React.MutableRefObject<infer T>
      ? T
      : never>(null)
  /** Rascunho do texto/estilos do editor de texto. */
  const [textDraft, setTextDraft] = useState<{
    content: string
    styles: StoryTextStyles
  }>(() => {
    const base = createTextElement("Seu texto", 0)
    return { content: "", styles: base.styles! }
  })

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
    setElements([])
    setSelectedId(null)
    setPhotoTransform(DEFAULT_PHOTO_TRANSFORM)
    setPhotoTouched(false)
    setTextEditorOpen(false)
    setStickerPickerOpen(false)
    setEmojiPickerOpen(false)
    setAvatarPickerOpen(false)
    setEditingTextId(null)
  }

  const handleOpenChange = (next: boolean) => {
    if (!publishing) {
      if (!next) reset()
    }
    onOpenChange(next)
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
    setElements([])
    setSelectedId(null)
    setPhotoTransform(DEFAULT_PHOTO_TRANSFORM)
    setPhotoTouched(false)
  }

  const onInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = "" // permite re-selecionar o mesmo arquivo
    if (f) await acceptFile(f)
  }

  const handlePick = (ref: React.RefObject<HTMLInputElement | null>) => {
    ref.current?.click()
  }

  // ---- Ações do editor criativo ----
  const maxLayerOrder = useMemo(
    () => elements.reduce((m, e) => Math.max(m, e.layerOrder), -1),
    [elements],
  )

  /** Foto: gesto direto na imagem (arrastar/pinça/rodar/duplo toque). */
  const handlePhotoTransform = (t: PhotoTransform) => {
    setPhotoTransform(t)
    setPhotoTouched(true)
  }

  /**
   * Publica a transformação da foto como elemento type="photo".
   * composed=true (imagens): a mídia publicada JÁ É o canvas 9:16 composto
   * com a transformação aplicada — o visualizador não a reaplica.
   */
  const buildElementsForPublish = (
    composed: boolean,
  ): StoryCreativeElement[] => {
    const others = elements.filter((e) => e.type !== "photo")
    if (!photoTouched) {
      // Mesmo sem gesto, a imagem sai composta (canvas 9:16 padrão).
      return composed
        ? [{ ...createPhotoElement(-1), composed: true, layerOrder: 0 }]
        : others
    }
    const photoEl = createPhotoElement(-1)
    return [
      { ...photoEl, ...photoTransform, composed, layerOrder: -1 },
      ...others,
    ]
  }

  const addTextElement = () => {
    if (elements.length >= MAX_STORY_ELEMENTS) return
    const el = createTextElement("", maxLayerOrder + 1)
    setElements((prev) => [...prev, el])
    setEditingTextId(el.id)
    setTextDraft({ content: "", styles: el.styles! })
    setTextEditorOpen(true)
    setSelectedId(el.id)
  }

  const addStickerElement = (stickerId: string) => {
    if (elements.length >= MAX_STORY_ELEMENTS) return
    const el = createStickerElement(stickerId, maxLayerOrder + 1)
    setElements((prev) => [...prev, el])
    setSelectedId(el.id)
  }

  const addEmojiElement = (emoji: string) => {
    if (elements.length >= MAX_STORY_ELEMENTS) return
    const el = createEmojiElement(emoji, maxLayerOrder + 1)
    setElements((prev) => [...prev, el])
    setSelectedId(el.id)
  }

  const addAvatarElement = (
    avatarId: string,
    animationId: string,
    assetSrc: string,
    fps: number,
    uniform?: StoryUniformColors,
  ) => {
    // PoC: 1 Motion Avatar por Story — ignora se já houver um.
    if (elements.some((e) => e.type === "avatar")) return
    if (elements.length >= MAX_STORY_ELEMENTS) return
    const el = createAvatarElement(
      avatarId,
      animationId,
      assetSrc,
      fps,
      maxLayerOrder + 1,
      uniform,
    )
    setElements((prev) => [...prev, el])
    setSelectedId(el.id)
  }

  const updateElement = (id: string, patch: Partial<StoryCreativeElement>) => {
    setElements((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    )
  }

  const bringForward = (id: string) => {
    setElements((prev) => {
      const target = prev.find((e) => e.id === id)
      if (!target) return prev
      const maxOrder = prev.reduce((m, e) => Math.max(m, e.layerOrder), -1)
      if (target.layerOrder === maxOrder) return prev
      return prev.map((e) =>
        e.id === id ? { ...e, layerOrder: maxOrder + 1 } : e,
      )
    })
  }

  const sendBackward = (id: string) => {
    setElements((prev) => {
      const target = prev.find((e) => e.id === id)
      if (!target) return prev
      const minOrder = prev.reduce(
        (m, e) => Math.min(m, e.layerOrder),
        Infinity,
      )
      if (target.layerOrder === minOrder) return prev
      // Reordena: vai para a base, deslocando os demais acima
      return prev
        .map((e) =>
          e.id === id
            ? { ...e, layerOrder: minOrder - 1 }
            : e.layerOrder < target.layerOrder && e.layerOrder >= minOrder
              ? { ...e, layerOrder: e.layerOrder + 1 }
              : e,
        )
        .map((e) => (e.layerOrder < 0 ? { ...e, layerOrder: 0 } : e))
    })
  }

  const confirmTextDraft = () => {
    const content = textDraft.content.trim()
    if (!content) {
      // Texto vazio: descarta o elemento recém-criado
      if (editingTextId) {
        setElements((prev) => prev.filter((e) => e.id !== editingTextId))
      }
      setTextEditorOpen(false)
      setEditingTextId(null)
      return
    }
    setElements((prev) =>
      prev.map((e) =>
        e.id === editingTextId
          ? { ...e, content, styles: textDraft.styles }
          : e,
      ),
    )
    setTextEditorOpen(false)
    setEditingTextId(null)
    setSelectedId(null)
  }

  const cancelTextDraft = () => {
    if (editingTextId) {
      const existing = elements.find((e) => e.id === editingTextId)
      // Criação cancelada (conteúdo vazio): remove o elemento placeholder
      if (!existing?.content?.trim()) {
        setElements((prev) => prev.filter((e) => e.id !== editingTextId))
      }
    }
    setTextEditorOpen(false)
    setEditingTextId(null)
    setSelectedId(null)
  }

  const deleteSelected = () => {
    if (!selectedId) return
    setElements((prev) => prev.filter((e) => e.id !== selectedId))
    setSelectedId(null)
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
        // Postagem PADRÃO 9:16 (1080×1920): a imagem publicada é um canvas
        // composto — fundo desfocado cobrindo TODO o quadro + foto completa
        // (contain) com a transformação ajustada no editor. Igual a redes
        // sociais: proporção fixa, sem faixa preta e sem sair na proporção
        // da foto original. Fallback: compressImage comum (proporção da foto).
        try {
          const { renderStoryImageBlob, renderStoryThumbBlob } = await import(
            "./story-canvas-render"
          )
          payload = await renderStoryImageBlob({
            src: previewUrl,
            transform: photoTouched ? photoTransform : null,
          })
          thumbBlob = await renderStoryThumbBlob({
            src: previewUrl,
            transform: photoTouched ? photoTransform : null,
          })
        } catch (composeErr) {
          console.warn(
            "[CreateStoryDialog] Composição 9:16 indisponível, usando foto original:",
            composeErr,
          )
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
      }

      const { error: publishError } = await storiesService.publishStory({
        userId,
        file: payload,
        mediaType: isVideo ? "video" : "image",
        caption: caption.trim() || null,
        sport,
        visibility,
        thumbBlob,
        elements: buildElementsForPublish(
          !isVideo, // imagens saem compostas em canvas 9:16 (1080×1920)
        ),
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
      <DialogContent className="max-w-[calc(100vw-1.5rem)] bg-background border-border p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Seu Story</DialogTitle>
          {!previewUrl && (
            <DialogDescription>
              Publique uma foto ou vídeo que desaparece em 24 horas.
            </DialogDescription>
          )}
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
          accept="image/jpeg,image/png,image.webp"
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
          <div className="space-y-3">
            {/* Um ÚNICO campo de mídia: o quadro do editor 9:16 (mesmo do
                visualizador). Fotos NÃO têm prévia duplicada — aparecem só
                aqui, inteiras (modo fit). Vídeo mantém player com controles. */}
            {isVideo && (
              <div className="relative overflow-hidden rounded-xl border border-border bg-black/40">
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  className="max-h-72 w-full object-contain"
                />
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
                    setElements([])
                    setSelectedId(null)
                  }}
                  aria-label="Remover mídia"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* ====== EDITOR CRIATIVO (Fase 2.4) ======
                Frame 9:16 — MESMO aspecto do visualizador (StoryViewerModal):
                o que o autor ajusta aqui é exatamente o que é publicado.
                É o ÚNICO campo da foto (sem prévia duplicada).
                Campo COMPLETO (0.0.1366): a largura ocupa TODO o diálogo e a
                altura vem do aspecto 9:16 — no celular o frame cobre ~60%+ da
                tela (antes era h-96 fixo, metade da tela). O teto de 78dvh
                vale só para telas largas (desktop/tablet).
                PADRÃO PRODUÇÃO (0.0.1369): a largura é limitada DUAS vezes —
                pela viewport (diálogo com max-w calc(100vw-24px) e paddings
                fixos) e pelo teto de altura (78dvh × 9/16). Nenhuma dessas
                cotas usa 100%, então o max-width sempre vence com folga e o
                quadro NUNCA estoura a tela (A54 360–412px incluído). A moldura
                é a própria borda 1px do quadro (sem padding fantasma). */}
            {!publishing && (
              <div
                className="relative mx-auto aspect-[9/16] w-full max-w-[min(calc(100vw-3.5rem),calc(78dvh*0.5625))] overflow-hidden rounded-xl border border-border bg-black/40"
                onMouseDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null)
                }}
              >
                {/* Remover mídia (0.0.1369): pequeno e discreto, DENTRO do
                    quadro no canto superior direito — fundo escuro
                    semitransparente com blur, sem borda vermelha gigante. */}
                {!isVideo && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="absolute right-2 top-2 z-40 h-9 w-9 rounded-full border border-white/15 bg-black/50 text-white/90 backdrop-blur-sm hover:bg-black/70 hover:text-white"
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl)
                      setFile(null)
                      setPreviewUrl(null)
                      setIsVideo(false)
                      setElements([])
                      setSelectedId(null)
                    }}
                    aria-label="Remover mídia"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
                {/* Foto manipulável por gestos diretos (padrão Instagram):
                    arrastar / pinça / girar / duplo toque — sem menus. */}
                <StoryPhotoLayer
                  src={previewUrl}
                  isVideo={isVideo}
                  transform={photoTransform}
                  onChange={handlePhotoTransform}
                  gestureLockRef={gestureLockRef}
                  paused={selectedId !== null}
                  onGestureStart={() => setSelectedId(null)}
                />
                <EditableElementLayer
                  elements={elements}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onChange={updateElement}
                  gestureLockRef={gestureLockRef}
                  onEditRequest={(id) => {
                    const el = elements.find((e) => e.id === id)
                    if (!el || el.type !== "text") return
                    setEditingTextId(id)
                    setTextDraft({ content: el.content, styles: el.styles! })
                    setTextEditorOpen(true)
                  }}
                  onBringForward={bringForward}
                  onSendBackward={sendBackward}
                  onDelete={(id) => {
                    setElements((prev) => prev.filter((e) => e.id !== id))
                    setSelectedId((cur) => (cur === id ? null : cur))
                  }}
                />
              </div>
            )}

            {/* Toolbar do editor: somente na etapa de pré-visualização */}
            {!publishing && (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addTextElement}
                    disabled={elements.length >= MAX_STORY_ELEMENTS}
                  >
                    <Plus className="mr-1 h-4 w-4" /> Texto
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setStickerPickerOpen(true)}
                    disabled={elements.length >= MAX_STORY_ELEMENTS}
                  >
                    Figurinhas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAvatarPickerOpen(true)}
                    disabled={
                      elements.length >= MAX_STORY_ELEMENTS ||
                      elements.some((e) => e.type === "avatar")
                    }
                  >
                    Motion Avatar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEmojiPickerOpen(true)}
                    disabled={elements.length >= MAX_STORY_ELEMENTS}
                  >
                    <Smile className="mr-1 h-4 w-4" /> Emoji
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!selectedId}
                    onClick={deleteSelected}
                  >
                    Excluir
                  </Button>
                </div>
                <p className="text-center text-[10px] text-muted-foreground">
                  Toque e arraste a foto para mover; pinça para zoom, dois dedos
                  girando para rotacionar; duplo toque enquadra de novo. Toque
                  num texto/figurinha para selecioná-lo.
                </p>
              </div>
            )}

            {/* Editor de texto, figurinhas e emojis (dialogs) */}
            <StoryTextEditor
              open={textEditorOpen}
              onOpenChange={(next) => {
                if (!next) cancelTextDraft()
                return next
              }}
              value={textDraft.content}
              onValueChange={(v) => setTextDraft((d) => ({ ...d, content: v }))}
              styles={textDraft.styles}
              onStylesChange={(patch) =>
                setTextDraft((d) => ({
                  ...d,
                  styles: { ...d.styles, ...patch },
                }))
              }
              onConfirm={confirmTextDraft}
              onDelete={
                editingTextId
                  ? () => {
                      setElements((prev) =>
                        prev.filter((e) => e.id !== editingTextId),
                      )
                      setTextEditorOpen(false)
                      setEditingTextId(null)
                      setSelectedId(null)
                    }
                  : undefined
              }
            />
            <StoryStickerPicker
              open={stickerPickerOpen}
              onOpenChange={setStickerPickerOpen}
              onPick={addStickerElement}
            />
            <StoryEmojiPicker
              open={emojiPickerOpen}
              onOpenChange={setEmojiPickerOpen}
              onPick={addEmojiElement}
            />
            <StoryAvatarPicker
              open={avatarPickerOpen}
              onOpenChange={setAvatarPickerOpen}
              onPick={addAvatarElement}
            />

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
  "Basquete",
  "Vôlei",
  "Natação",
  "Corrida",
  "Ciclismo",
  "Tênis",
  "Judô",
  "Boxe",
  "Musculação",
  "Crossfit",
  "Handebol",
  "Rugby",
  "Atletismo",
]
