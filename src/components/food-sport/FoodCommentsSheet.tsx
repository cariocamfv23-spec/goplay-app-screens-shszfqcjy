// GOPLAY FOOD SPORT — F4: painel de comentários reais de um post.
// Sheet inferior (mobile-first) com autor real (avatar Goplay), data relativa,
// edição e exclusão do PRÓPRIO comentário (guard de propriedade no servidor),
// envio de comentário novo. Nada fictício: lista vem de food_post_comments
// via RPC/RLS (só 'publicado' e não deletado).
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useRef, useState } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import {
  Loader2,
  Send,
  Pencil,
  Trash2,
  X,
  MessageCircle,
  Flag,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth"
import { foodTimeLabel } from "@/services/food-posts"
import { FoodReportSheet } from "./FoodReportSheet"
import {
  createFoodComment,
  deleteFoodComment,
  fetchFoodComments,
  updateFoodComment,
  type FoodCommentView,
} from "@/services/food-interactions"

export const MAX_COMMENT_LENGTH = 2000

export interface FoodCommentsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  postId: string
  /** Notifica o card quando o total de comentários muda (contador real). */
  onCountChange?: (postId: string, count: number) => void
}

export function FoodCommentsSheet({
  open,
  onOpenChange,
  postId,
  onCountChange,
}: FoodCommentsSheetProps) {
  const { user } = useAuth()
  const [comments, setComments] = useState<FoodCommentView[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [newComment, setNewComment] = useState("")
  const [sending, setSending] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<string | null>(null)
  const listEndRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    const result = await fetchFoodComments(postId)
    setLoading(false)
    if (!result.ok) {
      setLoadError(result.error || "Falha ao carregar comentários.")
      setComments([])
      return
    }
    setComments(result.comments)
    if (onCountChange) onCountChange(postId, result.comments.length)
  }, [postId, onCountChange])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  const handleSend = async () => {
    if (sending) return
    const text = newComment.trim()
    if (!text) return
    if (!user) {
      toast.error("Faça login para comentar.")
      return
    }
    setSending(true)
    try {
      const result = await createFoodComment({ postId, content: text })
      if (!result.ok) {
        toast.error(result.error || "Não foi possível comentar agora.")
        return
      }
      setNewComment("")
      await load()
      listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    } finally {
      setSending(false)
    }
  }

  const startEdit = (comment: FoodCommentView) => {
    setEditingId(comment.id)
    setEditText(comment.content)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditText("")
  }

  const handleSaveEdit = async () => {
    if (!editingId || savingEdit) return
    const text = editText.trim()
    if (!text) {
      toast.error("O comentário não pode ficar vazio.")
      return
    }
    setSavingEdit(true)
    try {
      const result = await updateFoodComment(editingId, text)
      if (!result.ok) {
        toast.error(result.error || "Não foi possível editar agora.")
        return
      }
      setComments((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? {
                ...c,
                content: text,
                updatedAt: result.updated_at || c.updatedAt,
              }
            : c,
        ),
      )
      toast.success("Comentário atualizado.")
      cancelEdit()
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (commentId: string) => {
    if (deletingId) return
    setDeletingId(commentId)
    try {
      const result = await deleteFoodComment(commentId)
      if (!result.ok) {
        toast.error(result.error || "Não foi possível excluir agora.")
        return
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      if (onCountChange) onCountChange(postId, comments.length - 1)
      toast.success("Comentário excluído.")
    } finally {
      setDeletingId(null)
    }
  }

  const canSubmit = !!user && newComment.trim().length > 0 && !sending

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[75dvh] max-w-2xl mx-auto rounded-t-2xl flex flex-col p-0"
      >
        <SheetHeader className="p-4 pb-2 border-b border-border/40 shrink-0">
          <SheetTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4 text-orange-500" />
            Comentários
          </SheetTitle>
          <SheetDescription className="sr-only">
            Comentários reais dos usuários nesta publicação.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading && (
            <div
              className="py-8 flex justify-center"
              aria-live="polite"
              aria-busy="true"
            >
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && loadError && (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => void load()}
              >
                Tentar novamente
              </Button>
            </div>
          )}

          {!loading && !loadError && comments.length === 0 && (
            <div className="py-10 text-center text-sm text-muted-foreground flex flex-col items-center">
              <MessageCircle className="h-8 w-8 opacity-20 mb-2" />
              <p>Nenhum comentário ainda.</p>
              <p className="text-xs">Seja o primeiro a comentar!</p>
            </div>
          )}

          {!loading &&
            !loadError &&
            comments.map((comment) => {
              const isOwn = !!user && user.id === comment.author.id
              const isEditing = editingId === comment.id
              return (
                <div key={comment.id} className="flex gap-2.5">
                  <Avatar className="h-8 w-8 border border-border shrink-0">
                    <AvatarImage
                      src={comment.author.avatar || undefined}
                      alt={`Avatar de ${comment.author.name}`}
                    />
                    <AvatarFallback>
                      {comment.author.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="space-y-2">
                        <Textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          maxLength={MAX_COMMENT_LENGTH}
                          className="min-h-[64px] resize-none bg-secondary/30 text-sm"
                          aria-label="Editar comentário"
                        />
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-full h-7"
                            onClick={cancelEdit}
                            disabled={savingEdit}
                          >
                            <X className="h-3.5 w-3.5 mr-1" />
                            Cancelar
                          </Button>
                          <Button
                            size="sm"
                            className="rounded-full h-7 bg-orange-600 hover:bg-orange-700 text-white"
                            onClick={() => void handleSaveEdit()}
                            disabled={savingEdit || !editText.trim()}
                          >
                            {savingEdit ? (
                              <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                            ) : null}
                            Salvar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-secondary/30 px-3 py-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold">
                            {comment.author.name}
                          </span>
                          <Badge
                            variant="secondary"
                            className="h-3.5 px-1 text-[8px] rounded-sm font-normal bg-secondary/50 text-muted-foreground uppercase"
                          >
                            {comment.author.typeLabel}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground">
                            • {foodTimeLabel(comment.createdAt)}
                            {comment.updatedAt ? " (editado)" : ""}
                          </span>
                        </div>
                        <p className="text-sm mt-1 whitespace-pre-wrap break-words">
                          {comment.content}
                        </p>
                      </div>
                    )}
                    {!isOwn && (
                      <div className="mt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-destructive rounded-full"
                          onClick={() => setReportTarget(comment.id)}
                          aria-label={`Denunciar comentário de ${comment.author.name}`}
                        >
                          <Flag className="h-3 w-3 mr-1" />
                          Denunciar
                        </Button>
                      </div>
                    )}
                    {isOwn && !isEditing && (
                      <div className="flex items-center gap-1 mt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground rounded-full"
                          onClick={() => startEdit(comment)}
                          aria-label={`Editar meu comentário de ${comment.author.name}`}
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-destructive rounded-full"
                          onClick={() => void handleDelete(comment.id)}
                          disabled={deletingId === comment.id}
                          aria-label={`Excluir meu comentário de ${comment.author.name}`}
                        >
                          {deletingId === comment.id ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3 mr-1" />
                          )}
                          Excluir
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          <div ref={listEndRef} />
        </div>

        <div className="p-3 border-t border-border/40 shrink-0 bg-card">
          <div className="flex items-end gap-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={
                user
                  ? "Escreva um comentário..."
                  : "Faça login para comentar..."
              }
              maxLength={MAX_COMMENT_LENGTH}
              disabled={!user || sending}
              className="min-h-[44px] max-h-[120px] resize-none bg-secondary/30 text-sm rounded-xl"
              aria-label="Novo comentário"
            />
            <Button
              size="icon"
              className={cn(
                "h-10 w-10 rounded-full shrink-0",
                "bg-orange-600 hover:bg-orange-700 text-white",
              )}
              onClick={() => void handleSend()}
              disabled={!canSubmit}
              aria-label="Enviar comentário"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {!user && (
            <p className="text-[11px] text-muted-foreground mt-1">
              Entre na sua conta para comentar.
            </p>
          )}
        </div>

        <FoodReportSheet
          open={reportTarget !== null}
          onOpenChange={(next) => {
            if (!next) setReportTarget(null)
          }}
          contentId={reportTarget ?? ""}
          contentType="comment"
        />
      </SheetContent>
    </Sheet>
  )
}
