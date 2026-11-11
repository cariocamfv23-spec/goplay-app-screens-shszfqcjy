/**
 * GoPlay Creative Stories — Fase 2.4
 * Toolbar e paletas de edição do editor de Stories.
 */

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import {
  STORY_TEXT_BGS,
  STORY_TEXT_COLORS,
  STORY_TEXT_FONTS,
} from "./story-elements"
import { STORY_STICKERS, STORY_STICKER_GROUPS } from "./story-stickers"
import { getStickerById } from "./story-stickers"
import type { StickerArt } from "./story-stickers"
import { Library3dCompareDialog } from "./Library3dCompareDialog"
import { useState } from "react"
import type React from "react"

export const STORY_EMOJI_OPTIONS: string[] = [
  "⚽",
  "🏀",
  "🏐",
  "🏊",
  "🏃",
  "🚴",
  "🎾",
  "🥊",
  "🏋️",
  "🤾",
  "🤸",
  "🏆",
  "🥇",
  "🎯",
  "💪",
  "🔥",
  "⚡",
  "⭐",
  "🎉",
  "👏",
  "😍",
  "🥳",
  "😂",
  "🙌",
  "💜",
  "✨",
  "🚀",
  "🧠",
  "📈",
  "🥋",
  "⛳",
  "🏈",
]

const EMOJI_ROW_SIZE = "h-10 w-10"

export function StoryEmojiPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (emoji: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle>Escolha um emoji</DialogTitle>
          <DialogDescription>
            Toque para adicionar sobre o Story.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-8 gap-1">
          {STORY_EMOJI_OPTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={cn(
                EMOJI_ROW_SIZE,
                "flex items-center justify-center rounded-lg text-2xl hover:bg-muted active:scale-90 transition-transform",
              )}
              onClick={() => {
                onPick(emoji)
                onOpenChange(false)
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface StoryTextEditorProps {
  open: boolean
  onOpenChange: (open: boolean) => boolean
  value: string
  onValueChange: (v: string) => void
  styles: {
    fontFamily: string
    fontPx: number
    color: string
    bgColor: string | null
    outlineColor: string | null
    bold: boolean
    italic: boolean
    underline: boolean
    align: "left" | "center" | "right"
  }
  onStylesChange: (patch: Partial<StoryTextEditorProps["styles"]>) => void
  onConfirm: () => void
  onDelete?: () => void
}

export function StoryTextEditor({
  open,
  onOpenChange,
  value,
  onValueChange,
  styles,
  onStylesChange,
  onConfirm,
  onDelete,
}: StoryTextEditorProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl max-h-[80dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Texto do Story</DialogTitle>
          <DialogDescription>
            Digite, escolha fonte, cor, tamanho, alinhamento e fundo.
          </DialogDescription>
        </DialogHeader>

        <textarea
          className="min-h-20 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm"
          value={value}
          maxLength={120}
          placeholder="Seu texto"
          onChange={(e) => onValueChange(e.target.value)}
        />

        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Fonte
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STORY_TEXT_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  style={{ fontFamily: f.css }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-sm",
                    styles.fontFamily === f.css
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                  onClick={() => onStylesChange({ fontFamily: f.css })}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Cor
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STORY_TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Cor ${c}`}
                  className={cn(
                    "h-7 w-7 rounded-full border-2",
                    styles.color === c
                      ? "border-primary ring-2 ring-primary/40"
                      : "border-border",
                  )}
                  style={{ background: c }}
                  onClick={() => onStylesChange({ color: c })}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Tamanho
            </p>
            <input
              type="range"
              min={10}
              max={96}
              value={styles.fontPx}
              onChange={(e) =>
                onStylesChange({ fontPx: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Alinhamento
            </p>
            <div className="flex gap-1.5">
              {(["left", "center", "right"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  className={cn(
                    "rounded-lg border px-3 py-1 text-sm capitalize",
                    styles.align === a
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                  onClick={() => onStylesChange({ align: a })}
                >
                  {a === "left"
                    ? "Esquerda"
                    : a === "center"
                      ? "Centro"
                      : "Direita"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              Fundo
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STORY_TEXT_BGS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-sm",
                    styles.bgColor === b.css
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                  onClick={() => onStylesChange({ bgColor: b.css })}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2.5 py-1 text-sm font-bold",
                styles.bold
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
              onClick={() => onStylesChange({ bold: !styles.bold })}
            >
              N
            </button>
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2.5 py-1 text-sm italic",
                styles.italic
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
              onClick={() => onStylesChange({ italic: !styles.italic })}
            >
              I
            </button>
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2.5 py-1 text-sm underline",
                styles.underline
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
              onClick={() => onStylesChange({ underline: !styles.underline })}
            >
              S
            </button>
            <button
              type="button"
              className={cn(
                "rounded-lg border px-2.5 py-1 text-sm",
                styles.outlineColor
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-muted",
              )}
              onClick={() =>
                onStylesChange({
                  outlineColor: styles.outlineColor ? null : "rgba(0,0,0,0.55)",
                })
              }
            >
              Contorno
            </button>
          </div>
        </div>

        <div className="flex gap-2 justify-between">
          {onDelete ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={onDelete}
            >
              Excluir
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" onClick={onConfirm}>
            Aplicar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function StoryStickerPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (stickerId: string) => void
}) {
  // AMOSTRA Visual Library 3.0 — dialog temporário de comparação; remover
  // junto com Library3dCompareDialog.tsx após a aprovação.
  const [compareOpen, setCompareOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl max-h-[80dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Figurinhas esportivas GoPlay</DialogTitle>
          <DialogDescription>
            Toque para adicionar sobre o Story.
          </DialogDescription>
        </DialogHeader>
        <button
          type="button"
          className="mb-2 w-full rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary"
          onClick={() => setCompareOpen(true)}
        >
          ✦ Amostra Visual Library 3.0 — comparar antigo × novo
        </button>
        {STORY_STICKER_GROUPS.map((group) => (
          <div key={group.id} className="mb-4">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {group.label}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {STORY_STICKERS.filter((s) => s.group === group.id).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="flex flex-col items-center gap-1 rounded-xl border border-border p-2 hover:bg-muted active:scale-95 transition-transform"
                  onClick={() => {
                    onPick(s.id)
                    onOpenChange(false)
                  }}
                >
                  <s.Art size={40} className="drop-shadow" />
                  <span className="text-[10px] leading-tight text-muted-foreground text-center">
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <Library3dCompareDialog
          open={compareOpen}
          onOpenChange={setCompareOpen}
        />
      </DialogContent>
    </Dialog>
  )
}

export function StickerThumb({
  id,
  size,
}: {
  id: string
  size: number
}): React.ReactElement | null {
  const sticker = getStickerById(id)
  if (!sticker) return null
  const Art: StickerArt = sticker.Art
  return <Art size={size} className="drop-shadow" />
}
