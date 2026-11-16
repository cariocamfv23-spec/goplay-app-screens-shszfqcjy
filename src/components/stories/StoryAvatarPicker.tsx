/**
 * GoPlay Motion Avatar — Etapa 1 (PoC)
 * Seletor do Motion Avatar no editor de Stories: dialog discreto exibindo os
 * personagens registrados com PRÉVIA ANIMADA (o mesmo StoryAvatarSprite do
 * viewer, em tamanho de prévia). Entra na fila da toolbar junto de
 * Texto/Figurinhas/Emoji, sem reorganizar recursos.
 */

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MOTION_AVATARS } from "./motion-avatars"
import { StoryAvatarSprite } from "./StoryAvatarSprite"

interface StoryAvatarPickerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (
    avatarId: string,
    animationId: string,
    assetSrc: string,
    fps: number,
  ) => void
}

export function StoryAvatarPicker({
  open,
  onOpenChange,
  onPick,
}: StoryAvatarPickerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80dvh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Motion Avatar</DialogTitle>
          <DialogDescription>
            Escolha um personagem esportivo animado para o seu Story.
          </DialogDescription>
        </DialogHeader>

        {MOTION_AVATARS.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Nenhum Motion Avatar disponível
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              O catálogo está aguardando o sprite sheet oficial do futebolista
              (PNG/WebP com transparência real, 12–16 frames em grade regular).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {MOTION_AVATARS.map((a) => (
              <button
                key={a.id}
                type="button"
                className="flex flex-col items-center gap-2 rounded-xl border border-border p-3 transition-transform hover:bg-muted active:scale-95"
                onClick={() => {
                  onPick(a.id, "run-with-ball", a.src, a.fps)
                  onOpenChange(false)
                }}
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-muted/40">
                  <StoryAvatarSprite
                    src={a.src}
                    cols={a.cols}
                    rows={a.rows}
                    frameCount={a.frameCount}
                    fps={a.fps}
                    cellAspect={a.cellAspect}
                    widthPx={88}
                  />
                </div>
                <span className="text-center text-[11px] font-medium leading-tight text-foreground">
                  {a.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
