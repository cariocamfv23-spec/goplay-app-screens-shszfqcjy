// GOPLAY FOOD SPORT — F6: sheet de denúncia (post, comentário e editorial).
// Motivos da lista oficial do banco; feedback por toast; nunca revela ao autor
// quem denunciou. Visual aprovado: Roxo Serenity, Dourado Soft, branco/cinza.

import { useState } from "react"
import { Loader2, Flag, ShieldAlert } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import {
  FOOD_REPORT_REASONS,
  FOOD_REPORT_REASON_LABELS,
  FOOD_REPORT_REASON_DESCRIPTIONS,
  createFoodReport,
  type FoodReportContentType,
  type FoodReportReason,
} from "@/services/food-moderation"

interface FoodReportSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contentId: string
  contentType: FoodReportContentType
}

const SERENITY = "#7C6FD9"
const GOLD = "#D9B36A"

export function FoodReportSheet({
  open,
  onOpenChange,
  contentId,
  contentType,
}: FoodReportSheetProps) {
  const { toast } = useToast()
  const [reason, setReason] = useState<FoodReportReason | null>(null)
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const contentTypeLabel =
    contentType === "post"
      ? "publicação"
      : contentType === "comment"
        ? "comentário"
        : "conteúdo editorial"

  function reset() {
    setReason(null)
    setDescription("")
  }

  async function handleSubmit() {
    if (!reason || submitting) return
    setSubmitting(true)
    const result = await createFoodReport({
      contentId,
      contentType,
      reason,
      description: description.trim() || undefined,
    })
    setSubmitting(false)
    if (result.ok) {
      toast({
        title: "Denúncia enviada",
        description:
          "Obrigado por ajudar a manter a Food Sport segura. Nossa equipe vai analisar.",
      })
      reset()
      onOpenChange(false)
    } else {
      toast({
        title: "Não foi possível enviar",
        description: result.error ?? "Tente novamente em instantes.",
        variant: "destructive",
      })
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <SheetContent
        side="bottom"
        className="rounded-t-3xl max-h-[85dvh] overflow-y-auto"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5" style={{ color: SERENITY }} aria-hidden />
            Denunciar {contentTypeLabel}
          </SheetTitle>
          <SheetDescription>
            Sua denúncia é anônima para o autor do conteúdo. Escolha o motivo:
          </SheetDescription>
        </SheetHeader>

        <div
          className="px-4 pb-2 space-y-2"
          role="radiogroup"
          aria-label="Motivo da denúncia"
        >
          {FOOD_REPORT_REASONS.map((r) => {
            const selected = reason === r
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setReason(r)}
                className={cn(
                  "w-full text-left rounded-2xl border px-4 py-3 transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  selected
                    ? "border-transparent bg-[#7C6FD9]/10"
                    : "border-gray-200 bg-white hover:bg-gray-50",
                )}
                style={selected ? { borderColor: SERENITY } : undefined}
              >
                <span
                  className="block text-sm font-semibold"
                  style={{ color: selected ? SERENITY : undefined }}
                >
                  {FOOD_REPORT_REASON_LABELS[r]}
                </span>
                <span className="block text-xs text-gray-500 mt-0.5">
                  {FOOD_REPORT_REASON_DESCRIPTIONS[r]}
                </span>
              </button>
            )
          })}
        </div>

        <div className="px-4 pb-4 space-y-2">
          <div>
            <Label
              htmlFor="food-report-description"
              className="text-sm text-gray-700"
            >
              Descrição (opcional)
            </Label>
            <Textarea
              id="food-report-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Conte o que aconteceu, se quiser ajudar na análise."
              className="mt-1.5 rounded-2xl border-gray-200 focus-visible:ring-[#7C6FD9] min-h-[88px]"
              maxLength={600}
            />
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-[#D9B36A]/10 px-3 py-2.5">
            <ShieldAlert
              className="h-4 w-4 mt-0.5 shrink-0"
              style={{ color: GOLD }}
              aria-hidden
            />
            <p className="text-xs text-gray-600">
              Em caso de risco à saúde, denuncie — a equipe analisa antes de
              qualquer remoção. Denúncias falsas repetidas também são moderadas.
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1 rounded-full border-gray-200"
              onClick={() => {
                reset()
                onOpenChange(false)
              }}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              className="flex-1 rounded-full text-white"
              style={{ backgroundColor: SERENITY }}
              onClick={handleSubmit}
              disabled={!reason || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Enviando…
                </>
              ) : (
                "Enviar denúncia"
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
