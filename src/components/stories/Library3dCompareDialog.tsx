/**
 * GoPlay Sports Visual Library 3.0 — AMOSTRA
 * Dialog de comparação antigo (ring-sport-art 2.0) vs novo (3D volumétrico)
 * para as 3 modalidades de amostra: Futebol, Basquete e Tênis.
 *
 * TEMPORÁRIO: criado apenas para aprovação da direção artística pelo
 * usuário. Fácil de remover: basta apagar este arquivo e o botão que o
 * abre em StoryStickerPicker (StoryCreativeToolbar.tsx).
 */

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import {
  FutebolRingArt,
  BasqueteRingArt,
  TenisRingArt,
} from "@/components/profile/ring-sport-art"
import {
  FutebolArt3D,
  BasqueteArt3D,
  TenisArt3D,
} from "@/components/sportart3d"
import type { ArtComponent } from "@/components/profile/ring-sport-art"
import type { ArtComponent3D } from "@/components/sportart3d"

interface SampleDef {
  label: string
  Old: ArtComponent
  New: ArtComponent3D
}

const SAMPLES: SampleDef[] = [
  { label: "Futebol", Old: FutebolRingArt, New: FutebolArt3D },
  { label: "Basquete", Old: BasqueteRingArt, New: BasqueteArt3D },
  { label: "Tênis", Old: TenisRingArt, New: TenisArt3D },
]

export function Library3dCompareDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [size, setSize] = useState<number>(96)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Amostra Visual Library 3.0</DialogTitle>
          <DialogDescription>
            Compare lado a lado a arte atual (2.0, traço dourado) e a nova
            proposta 3D volumétrica (iluminação de estúdio violeta). As três
            modalidades são uma amostra — a troca das demais só acontece depois
            da sua aprovação.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Pré-visualizar em:</span>
          {[40, 64, 96, 128].map((s) => (
            <button
              key={s}
              type="button"
              className={
                size === s
                  ? "rounded-full border border-primary bg-primary/10 px-2 py-0.5 text-primary"
                  : "rounded-full border border-border px-2 py-0.5"
              }
              onClick={() => setSize(s)}
            >
              {s}px
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {/* Cabeçalho das colunas */}
          <div className="grid grid-cols-[1fr_1fr] gap-3 text-xs font-semibold text-muted-foreground">
            <span>Atual (2.0)</span>
            <span>Nova (3D)</span>
          </div>

          {SAMPLES.map(({ label, Old, New }) => (
            <div key={label} className="space-y-1.5">
              <p className="text-sm font-medium">{label}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-center rounded-xl border border-border bg-gradient-to-b from-violet-950/60 to-purple-900/20 p-4">
                  <Old size={size} className="drop-shadow" />
                </div>
                <div className="flex items-center justify-center rounded-xl border border-primary/40 bg-gradient-to-b from-violet-950/60 to-purple-900/20 p-4">
                  <New size={size} className="drop-shadow" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
