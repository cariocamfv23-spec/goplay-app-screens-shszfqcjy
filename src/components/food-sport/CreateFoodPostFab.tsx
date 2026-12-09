import { Button } from "@/components/ui/button"
import { Plus, Image as ImageIcon, Utensils, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useState, useRef, useEffect } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  FOOD_CATEGORIES,
  createFoodPost,
  uploadFoodMedia,
  validateFoodMedia,
} from "@/services/food-posts"
import { useAuth } from "@/hooks/use-auth"

interface CreateFoodPostFabProps {
  onPosted?: () => void
  canPublish?: boolean
}

/** "Receita" casa com o valor real do enum food_content_type; as demais
 * categorias entram no campo livre `category` com content_type "texto". */
function contentTypeForCategory(category: string): string {
  return category === "Receita" ? "receita" : "texto"
}

export function CreateFoodPostFab({
  onPosted,
  canPublish,
}: CreateFoodPostFabProps) {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [content, setContent] = useState("")
  const [template, setTemplate] = useState("Alimentação saudável")
  const [publishing, setPublishing] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)

  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
  }

  useEffect(() => {
    return () => revokePreview()
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    const check = validateFoodMedia(file)
    if (!check.ok) {
      toast.error(check.error || "Arquivo inválido.")
      e.target.value = ""
      return
    }
    revokePreview()
    const url = URL.createObjectURL(file)
    previewUrlRef.current = url
    setSelectedFile(file)
    setPreviewUrl(url)
    e.target.value = ""
  }

  const clearSelectedMedia = () => {
    revokePreview()
    setSelectedFile(null)
    setPreviewUrl(null)
  }

  const handlePost = async () => {
    if (publishing) return // trava de duplo envio
    const text = content.trim()
    if (!text && !selectedFile) {
      toast.error("Escreva algo ou anexe uma foto para publicar.")
      return
    }
    if (!user) {
      toast.error("Faça login para publicar.")
      return
    }

    setPublishing(true)
    try {
      const mediaUrls: string[] = []
      if (selectedFile) {
        const upload = await uploadFoodMedia(selectedFile, user.id)
        if (!upload.ok || !upload.url) {
          toast.error(upload.error || "Falha no envio do arquivo.")
          return
        }
        mediaUrls.push(upload.url)
      }

      const result = await createFoodPost({
        content: text,
        contentType: contentTypeForCategory(template),
        category: template,
        sport: null,
        mediaUrls,
      })

      if (!result.ok) {
        toast.error(result.error || "Não foi possível publicar agora.")
        return
      }

      toast.success("Refeição compartilhada com sucesso!")
      setIsOpen(false)
      setContent("")
      setTemplate("Alimentação saudável")
      clearSelectedMedia()
      if (onPosted) onPosted()
    } finally {
      setPublishing(false)
    }
  }

  const canSubmit =
    canPublish && !publishing && (!!content.trim() || !!selectedFile)

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!publishing) setIsOpen(open)
      }}
    >
      <DialogTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-xl z-40 bg-orange-600 hover:bg-orange-700 text-white animate-in zoom-in duration-300"
          aria-label="Nova publicação Food Sport"
          disabled={canPublish === false}
        >
          <div className="relative flex items-center justify-center">
            <Plus className="h-6 w-6" />
            <div className="absolute -top-1 -right-1 bg-background rounded-full p-0.5">
              <Utensils className="w-3 h-3 text-orange-500" />
            </div>
          </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-600">
            <Utensils className="w-5 h-5" />
            Nova Publicação Food Sport
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Categoria</Label>
            <Select
              value={template}
              onValueChange={setTemplate}
              disabled={publishing}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a categoria" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                {FOOD_CATEGORIES.filter((c) => c !== "Todos").map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="fab-content">Ingredientes ou Descrição</Label>
            <Textarea
              id="fab-content"
              placeholder="Compartilhe sua receita, dieta ou dica nutricional..."
              className="min-h-[120px] resize-none"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={publishing}
            />
          </div>

          <div className="grid gap-2">
            <Label>Adicionar Foto/Vídeo da Refeição</Label>
            <Button
              variant="outline"
              className="w-full h-12 border-dashed gap-2 text-muted-foreground hover:text-orange-500 hover:border-orange-500/50 hover:bg-orange-500/10"
              onClick={() => fileInputRef.current?.click()}
              disabled={publishing}
            >
              <ImageIcon className="w-5 h-5" />
              {selectedFile ? "Trocar arquivo" : "Fazer Upload"}
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/jpeg,image/png,image/webp,video/mp4"
              onChange={handleFileSelect}
              aria-label="Selecionar foto ou vídeo da refeição"
            />
            {previewUrl && (
              <div className="relative rounded-xl overflow-hidden bg-black/5 aspect-video">
                <img
                  src={previewUrl}
                  alt="Pré-visualização da mídia selecionada"
                  className="w-full h-full object-cover"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8 rounded-full shadow-md"
                  onClick={clearSelectedMedia}
                  aria-label="Remover mídia selecionada"
                >
                  ✕
                </Button>
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              JPEG, PNG, WebP ou MP4 — até 15 MB.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handlePost}
            className="bg-orange-600 hover:bg-orange-700 font-bold px-8 shadow-md"
            disabled={!canSubmit}
          >
            {publishing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Publicando...
              </>
            ) : (
              "Publicar"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
