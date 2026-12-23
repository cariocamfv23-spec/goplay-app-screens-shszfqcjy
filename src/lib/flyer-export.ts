// FASE FLYER CREATOR 1.0 — exportação real de PNG, 100% no cliente.
//
// Garantias desta rodada:
//  - o arquivo só é oferecido para download DEPOIS de existir (toBlob resolvido
//    com PNG de >= 1KB e dimensões cheias 1080x1440);
//  - nenhuma mensagem de sucesso é exibida antes do arquivo existir;
//  - falha de rede/CORS/decodificação vira erro honesto para a usuária.
// Download no desktop usa <a download>; no celular tenta
// navigator.share com File (Web Share API nível 2, comum em Android/iOS
// modernos) e, sem suporte, cai para o <a download> mesmo.

import {
  FLYER_CANVAS_HEIGHT,
  FLYER_CANVAS_WIDTH,
  type FlyerArtSpec,
} from "./flyer-types"
import {
  flyerFileName,
  loadFlyerAssets,
  renderFlyerCanvas,
} from "./flyer-render"

export interface FlyerExportProgress {
  phase: "loading" | "rendering" | "saving"
}

export interface FlyerExportResult {
  blob: Blob
  fileName: string
  width: number
  height: number
  viaShare: boolean
}

export function hasWebShareFileSupport(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    typeof navigator.share === "function"
  )
}

function canSharePng(blob: Blob, fileName: string): boolean {
  try {
    const file = new File([blob], fileName, { type: "image/png" })
    return navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}

function triggerAnchorDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement("a")
    a.href = url
    a.download = fileName
    a.rel = "noopener"
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    // dá um tempo para o navegador iniciar o download antes de revogar
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }
}

export async function exportFlyerPng(
  spec: FlyerArtSpec,
  bgSrc: string | null,
  onProgress?: (p: FlyerExportProgress) => void,
  badgeSrc?: string | null,
): Promise<FlyerExportResult> {
  onProgress?.({ phase: "loading" })
  // O uso do escudo como fundo é lido da spec (spec.badge.badgeAsBackground)
  // DENTRO do renderizador — preview e export compartilham a MESMA decisão.
  const assets = await loadFlyerAssets(bgSrc, badgeSrc ?? null)

  onProgress?.({ phase: "rendering" })
  const rendered = await renderFlyerCanvas(spec, assets)

  if (
    rendered.width !== FLYER_CANVAS_WIDTH ||
    rendered.height !== FLYER_CANVAS_HEIGHT
  ) {
    throw new Error(
      `Dimensão inesperada no arquivo gerado (${rendered.width}x${rendered.height})`,
    )
  }

  const fileName = flyerFileName(spec)
  onProgress?.({ phase: "saving" })

  let viaShare = false
  if (hasWebShareFileSupport() && canSharePng(rendered.blob, fileName)) {
    try {
      const file = new File([rendered.blob], fileName, { type: "image/png" })
      await navigator.share({ files: [file], title: fileName })
      viaShare = true
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // usuária cancelou a folha de compartilhamento: não é erro do arquivo
        throw new DOMException("Compartilhamento cancelado", "AbortError")
      }
      viaShare = false // cai para o download clássico
    }
  }
  if (!viaShare) {
    triggerAnchorDownload(rendered.blob, fileName)
  }

  return {
    blob: rendered.blob,
    fileName,
    width: rendered.width,
    height: rendered.height,
    viaShare,
  }
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
