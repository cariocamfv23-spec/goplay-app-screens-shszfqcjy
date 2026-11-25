/**
 * GoPlay Motion Avatar — Etapa 2A
 * Seletor do Motion Avatar com área "PERSONALIZAR UNIFORME": três controles
 * independentes (camisa, meiões, calção), paleta + hex custom, combinações
 * Roxo Serenity / Dourado Soft e restaurar original. A prévia animada usa o
 * StoryAvatarUniformSprite (recolor por máscara em render time, com cache) e
 * atualiza IMEDIATAMENTE a cada troca de cor.
 *
 * CORRELAÇÃO INEQUÍVACA controle→campo (correção 0.0.1345): cada controle lê
 * `uniform[piece]` e escreve EXCLUSIVAMENTE no seu próprio campo via
 * setPiece(piece, cor) — a sincronização shorts↔socks do modo "partial"
 * (0.0.1343/1344) foi ELIMINADA: em "partial"/"whole" a personalização é
 * BLOQUEADA com aviso, pois as máscaras não separam as peças com segurança.
 * `piece` é a ÚNICA chave de leitura e de escrita de cada controle.
 */

import { useEffect, useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  MOTION_AVATARS_WITH_LOTE2,
  motionAvatarNeedsDespill,
} from "./motion-avatars"
import {
  StoryAvatarUniformSprite,
  type UniformColors,
} from "./StoryAvatarUniformSprite"
import { StoryAvatarSpriteDespill } from "./StoryAvatarSpriteDespill"
import {
  getUniformCalibration,
  type CalibrationEvidence,
} from "./uniform-calibrate"

export interface UniformPreset {
  label: string
  uniform: UniformColors
}

export const UNIFORM_PRESETS: UniformPreset[] = [
  {
    label: "Roxo Serenity",
    uniform: { shirt: "#7c3aed", shorts: "#4c1d95", socks: "#7c3aed" },
  },
  {
    label: "Dourado Soft",
    uniform: { shirt: "#fbbf24", shorts: "#b45309", socks: "#fbbf24" },
  },
]

/** Paleta de cores do uniforme (hex). */
export const UNIFORM_PALETTE: string[] = [
  "#ffffff",
  "#0f172a",
  "#7c3aed",
  "#4c1d95",
  "#fbbf24",
  "#b45309",
  "#dc2626",
  "#16a34a",
  "#2563eb",
  "#0ea5e9",
  "#f97316",
  "#ec4899",
]

export const ORIGINAL_UNIFORM: UniformColors = {
  shirt: "original",
  shorts: "original",
  socks: "original",
}

type PieceKey = keyof UniformColors

const PIECE_LABELS: Record<PieceKey, string> = {
  shirt: "Cor da camisa",
  shorts: "Cor do calção",
  socks: "Cor dos meiões",
}

/**
 * Ordem dos controles no menu: camisa, MEIÕES (controle do meio), calção.
 * Bug 0.0.1343: a ordem vinha de Object.keys (camisa, calção, meiões) e o
 * usuário lia o controle do meio como sendo o dos meiões — cada controle
 * SEMPRE escreveu no seu próprio campo; só a posição na lista estava trocada.
 */
const PIECE_ORDER: PieceKey[] = ["shirt", "socks", "shorts"]

interface StoryAvatarPickerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (
    avatarId: string,
    animationId: string,
    assetSrc: string,
    fps: number,
    uniform?: UniformColors,
  ) => void
}

export function StoryAvatarPicker({
  open,
  onOpenChange,
  onPick,
}: StoryAvatarPickerProps) {
  const [uniform, setUniform] = useState<UniformColors>(ORIGINAL_UNIFORM)
  const [cal, setCal] = useState<CalibrationEvidence | null>(null)
  const [calFailed, setCalFailed] = useState(false)
  const [hexDraft, setHexDraft] = useState<Record<PieceKey, string>>({
    shirt: "",
    shorts: "",
    socks: "",
  })

  // Calibração do asset real (memoizada no módulo): define o modo das máscaras.
  useEffect(() => {
    if (!open || cal || calFailed) return
    let cancelled = false
    getUniformCalibration()
      .then((c) => {
        if (!cancelled) setCal(c)
      })
      .catch(() => {
        if (!cancelled) setCalFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [open, cal, calFailed])

  const mode: "separated" | "partial" | "whole" = calFailed
    ? "whole"
    : (cal?.mode ?? "separated")
  // Somente "separated" personaliza: fora dele as máscaras não separam as
  // peças com segurança (regra do projeto: nunca recolorir aproximado).
  const personalizationLocked = mode !== "separated"
  // Cada controle escreve EXCLUSIVAMENTE no seu próprio campo — sem
  // sincronização entre peças em nenhum modo.
  const setPiece = (piece: PieceKey, color: string) => {
    setUniform((prev) => ({ ...prev, [piece]: color }))
    setHexDraft((prev) => ({ ...prev, [piece]: "" }))
  }

  // Seleção explícita (Lote 1): o botão "Inserir no Story" insere EXATAMENTE
  // o avatar selecionado (não mais MOTION_AVATARS[0]) e a prévia animada roda
  // APENAS no card selecionado — os demais exibem o frame 0 estático.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = useMemo(
    () => MOTION_AVATARS_WITH_LOTE2.find((a) => a.id === selectedId) ?? null,
    [selectedId],
  )
  const previewUniform = useMemo(() => uniform, [uniform])

  const isValidHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v)

  const applyHex = (piece: PieceKey) => {
    const v = hexDraft[piece]?.trim()
    if (!v) return
    const normalized = v.startsWith("#") ? v : `#${v}`
    if (!isValidHex(normalized)) return
    setPiece(piece, normalized.toLowerCase())
  }

  const isOriginal =
    uniform.shirt === "original" &&
    uniform.shorts === "original" &&
    uniform.socks === "original"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86dvh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Motion Avatar</DialogTitle>
          <DialogDescription>
            Escolha um personagem esportivo animado e personalize o uniforme.
          </DialogDescription>
        </DialogHeader>

        {MOTION_AVATARS_WITH_LOTE2.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Nenhum Motion Avatar disponível
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              O catálogo está aguardando os sprite sheets oficiais (PNG/WebP com
              transparência real, 12–16 frames em grade regular).
            </p>
          </div>
        ) : (
          <>
            {/* ---------- Prévia animada (APENAS do selecionado) ---------- */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-muted/40">
                {selected &&
                  (motionAvatarNeedsDespill(selected.id) ? (
                    <StoryAvatarSpriteDespill
                      src={selected.src}
                      cols={selected.cols}
                      rows={selected.rows}
                      frameCount={selected.frameCount}
                      fps={selected.fps}
                      cellAspect={selected.cellAspect}
                      widthPx={128}
                      despill
                    />
                  ) : (
                    <StoryAvatarUniformSprite
                      src={selected.src}
                      cols={selected.cols}
                      rows={selected.rows}
                      frameCount={selected.frameCount}
                      fps={selected.fps}
                      cellAspect={selected.cellAspect}
                      widthPx={128}
                      uniform={
                        selected.id === "futebolista"
                          ? previewUniform
                          : undefined
                      }
                    />
                  ))}
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                {selected
                  ? `Prévia ao vivo — ${selected.label}`
                  : "Toque em um personagem para ver a prévia"}
              </span>
            </div>

            {/* ---------- Personagens ---------- */}
            <div className="grid grid-cols-3 gap-3">
              {MOTION_AVATARS_WITH_LOTE2.map((a) => {
                const isSelected = a.id === selectedId
                const needsDespill = motionAvatarNeedsDespill(a.id)
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border p-3 transition-transform hover:bg-muted active:scale-95",
                      isSelected
                        ? "border-primary ring-2 ring-primary/40"
                        : "border-border",
                    )}
                    onClick={() => setSelectedId(a.id)}
                  >
                    <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-muted/40">
                      {needsDespill ? (
                        <StoryAvatarSpriteDespill
                          src={a.src}
                          cols={a.cols}
                          rows={a.rows}
                          frameCount={a.frameCount}
                          fps={a.fps}
                          cellAspect={a.cellAspect}
                          widthPx={88}
                          staticFrame={!isSelected}
                          despill={isSelected}
                        />
                      ) : (
                        <StoryAvatarUniformSprite
                          src={a.src}
                          cols={a.cols}
                          rows={a.rows}
                          frameCount={a.frameCount}
                          fps={a.fps}
                          cellAspect={a.cellAspect}
                          widthPx={88}
                          // Correção 0.0.1371: anima APENAS o card selecionado;
                          // os demais ficam no frame 0 estático (menos rAF/GPU
                          // no Samsung A54 com 7 personagens).
                          staticFrame={!isSelected}
                          uniform={
                            a.id === "futebolista" ? previewUniform : undefined
                          }
                        />
                      )}
                    </div>
                    <span className="text-center text-[11px] font-medium leading-tight text-foreground">
                      {a.label}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* ---------- PERSONALIZAR UNIFORME ---------- */}
            <div className="rounded-xl border border-border p-4">
              <h4 className="mb-3 text-sm font-semibold tracking-wide text-foreground">
                PERSONALIZAR UNIFORME
              </h4>
              {personalizationLocked ? (
                <p className="text-xs text-muted-foreground">
                  Personalização indisponível para este personagem: as peças do
                  uniforme não puderam ser separadas com segurança nesta
                  calibração — a máscara correta é pré-requisito (regra do
                  projeto: nunca recolorir aproximado).
                </p>
              ) : (
                <>
                  <div className="space-y-4">
                    {PIECE_ORDER.map((piece, idx) => (
                      <UniformPieceControl
                        key={piece}
                        piece={piece}
                        label={`${idx + 1}. ${PIECE_LABELS[piece]}`}
                        value={uniform[piece]}
                        hexDraft={hexDraft[piece] ?? ""}
                        onHexDraftChange={(v) =>
                          setHexDraft((prev) => ({ ...prev, [piece]: v }))
                        }
                        onPickColor={(c) => setPiece(piece, c)}
                        onApplyHex={() => applyHex(piece)}
                      />
                    ))}
                  </div>

                  {/* Combinações iniciais */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {UNIFORM_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        onClick={() => setUniform(p.uniform)}
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={cn(
                        "rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted",
                        isOriginal
                          ? "border-primary text-primary"
                          : "text-muted-foreground",
                      )}
                      onClick={() => setUniform(ORIGINAL_UNIFORM)}
                    >
                      Restaurar original
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* ---------- Inserir ---------- */}
            <Button
              type="button"
              className="w-full rounded-xl"
              disabled={!selected}
              onClick={() => {
                // Correções 0.0.1371: insere EXATAMENTE o avatar SELECIONADO
                // (não mais MOTION_AVATARS[0]) e usa a animationId DELE —
                // nunca mais o "run-with-ball" fixo.
                if (!selected) return
                onPick(
                  selected.id,
                  selected.animationId,
                  selected.src,
                  selected.fps,
                  selected.id === "futebolista" && !isOriginal
                    ? uniform
                    : undefined,
                )
                onOpenChange(false)
              }}
            >
              Inserir no Story
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/* Controle de uma peça (paleta + hex)                                 */
/* ------------------------------------------------------------------ */

interface UniformPieceControlProps {
  piece: PieceKey
  label: string
  value: string
  hexDraft: string
  onHexDraftChange: (v: string) => void
  onPickColor: (color: string) => void
  onApplyHex: () => void
}

function UniformPieceControl({
  label,
  value,
  hexDraft,
  onHexDraftChange,
  onPickColor,
  onApplyHex,
}: UniformPieceControlProps) {
  const isOriginal = value === "original"
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <span
          className="h-4 w-4 rounded-full border border-border"
          style={{
            background: isOriginal ? "transparent" : value,
            backgroundImage: isOriginal
              ? "linear-gradient(135deg, transparent 44%, #dc2626 44%, #dc2626 56%, transparent 56%)"
              : undefined,
          }}
        />
        <span className="text-xs font-medium text-foreground">{label}</span>
        {isOriginal && (
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            original
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {UNIFORM_PALETTE.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${c}`}
            className={cn(
              "h-6 w-6 rounded-full border transition-transform",
              value === c
                ? "border-primary ring-2 ring-primary/40"
                : "border-border",
              !isOriginal && "hover:scale-110",
            )}
            style={{ background: c }}
            onClick={() => onPickColor(c)}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-1.5">
        <Input
          value={hexDraft}
          onChange={(e) => onHexDraftChange(e.target.value)}
          placeholder="#rrggbb"
          className="h-8 flex-1 rounded-lg text-xs"
          inputMode="text"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-lg px-3 text-xs"
          onClick={onApplyHex}
        >
          Aplicar
        </Button>
      </div>
    </div>
  )
}
