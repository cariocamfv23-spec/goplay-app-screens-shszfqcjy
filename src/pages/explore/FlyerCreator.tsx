// FLYER CREATOR 2.0 — tela do Criador de Flyers.
//
// Fluxo "como se tivesse pedido a uma IA" — sem dizer que é IA:
//   1) DESCREVER: a pessoa escreve o que quer ("peneira sub-17 sábado às 14h,
//      vibe agressiva") e toca em Gerar arte. O motor de composição
//      (src/lib/flyer-generate.ts) monta família + estilo + paleta + tipografia
//      a partir da descrição.
//   2) AJUSTAR: estilos visuais, cores, imagem de fundo, ESCUDO DO TIME — tudo
//      refletido no preview CANVAS imediato, que é o MESMO desenho do arquivo
//      exportado. O preview é um canvas PERSISTENTE: enquanto a pessoa alterna
//      cores e paletas, a arte anterior permanece visível e é redesenhada em
//      cima — nunca fica em branco nem some da tela.
//   3) EXPORTAR: PNG 1080x1440, com confirmação só após o arquivo existir.
//
// A arte exportada NÃO contém nenhuma marca do Goplay: sem rodapé, sem marca
// d'água, sem selo de acervo. O rótulo "Acervo Goplay" existe só aqui na UI.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  Check,
  Download,
  Image as ImageIcon,
  Info,
  Library,
  Loader2,
  Palette,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { toast } from "sonner"
import { ShareDialog } from "@/components/ShareDialog"
import { cn } from "@/lib/utils"
import {
  FLYER_CANVAS_HEIGHT,
  FLYER_CANVAS_WIDTH,
  FLYER_STOCK_LIBRARY,
  FLYER_TEMPLATES,
  stockImageUrl,
  type FlyerArtSpec,
  type FlyerBadgeSpec,
  type FlyerData,
  type FlyerDesignData,
  type FlyerTemplateId,
  type FlyerTypography,
} from "@/lib/flyer-types"
import { FLYER_STYLES, styleById } from "@/lib/flyer-styles"
import {
  generateFromDescription,
  type FlyerGeneration,
} from "@/lib/flyer-generate"
import {
  loadFlyerAssets,
  renderFlyerToCanvasInto,
  type FlyerRenderAssets,
} from "@/lib/flyer-render"
import { exportFlyerPng, formatBytes } from "@/lib/flyer-export"
import { FlyerChatPanel } from "@/components/flyer/FlyerChatPanel"
import { useFlyerChat } from "@/hooks/use-flyer-chat"
import { FLYER_AI_GATEWAY_ENABLED } from "@/lib/flyer-ai-gateway-client"

type Step = "describe" | "details" | "design" | "result"

const colorPresets = [
  "#ffffff",
  "#000000",
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#eab308",
  "#a855f7",
  "#ec4899",
]

const EXAMPLE_PROMPTS = [
  "Peneira sub-17 sábado às 14h, vibe agressiva",
  "Final do campeonato, Noir & Gold, clima premium",
  "Duelo noturno de boxe, energia neon",
  "Corrida de rua no domingo de manhã, visual limpo",
]

// --- anexos da primeira tela (redesign conversacional) ----------------------
// Constantes de módulo: referências estáveis entre renders.
const MAX_ATTACHMENTS = 6
const FLYER_MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

type FlyerAttachmentRole = "badge" | "background" | "reference"

/** Um anexo da primeira tela — interface nomeada (convenção formatter:
 * bloco inline de props/tipo seria re-achatado pelo formatter). */
interface FlyerAttachment {
  id: string
  name: string
  size: number
  dataUrl: string
  role: FlyerAttachmentRole
}

/** Leitura local de imagem (data URL, sem rede, sem backend). */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result)
      else reject(new Error("read-failed"))
    }
    reader.onerror = () => reject(new Error("read-failed"))
    reader.readAsDataURL(file)
  })
}

/** Tipografia padrão quando o estilo escolhido não define uma.
 * Constante de módulo: referência estável entre renders (requisito do
 * exhaustive-deps — nunca recriar este objeto dentro do componente). */
const DEFAULT_TYPOGRAPHY: FlyerTypography = {
  titleFont: "sans",
  bodyFont: "sans",
  titleTracking: 0,
  titleItalic: false,
}

const NO_ASSETS: FlyerRenderAssets = { bg: null, badge: null }

interface FlyerCanvasPreviewProps {
  spec: FlyerArtSpec | null
  bgSrc: string | null
  badgeSrc: string | null
  className?: string
  alt: string
}

/** Preview: canvas PERSISTENTE — o MESMO desenho do export, em escala.
 *
 * Por que não some mais (bug "o fly vai sumindo"): a versão commitada em
 * 0.0.1585 chamava renderFlyerToCanvasInto(), função que nunca chegou a ser
 * escrita no flyer-render.ts — o redraw lançava ReferenceError dentro do
 * requestAnimationFrame e o canvas ficava vazio (fundo preto do holder),
 * sumindo a cada troca de cor/paleta. Correção na CAUSA: a função agora
 * EXISTE no renderizador (mesma rotina exata do export) e o MESMO canvas
 * permanece montado — cada atualização é desenhada POR CIMA dele, então a
 * arte nunca desaparece enquanto as cores mudam: o frame anterior segue
 * visível até o novo estar pronto. */
function FlyerCanvasPreview({
  spec,
  bgSrc,
  badgeSrc,
  className,
  alt,
}: FlyerCanvasPreviewProps) {
  const holderRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const assetsRef = useRef<FlyerRenderAssets>(NO_ASSETS)
  const rafRef = useRef<number | null>(null)
  const pendingRef = useRef(false)

  const ensureCanvas = useCallback(() => {
    const holder = holderRef.current
    if (!holder) return null
    if (!canvasRef.current || !canvasRef.current.isConnected) {
      if (!canvasRef.current) {
        const canvas = document.createElement("canvas")
        canvas.className = "w-full h-full block"
        canvas.setAttribute("role", "img")
        canvas.setAttribute("aria-label", alt)
        holder.appendChild(canvas)
        canvasRef.current = canvas
      }
    }
    return canvasRef.current
  }, [alt])

  const redraw = useCallback(() => {
    const canvas = ensureCanvas()
    if (!canvas || !spec) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    // MESMO canvas, MESMO desenho do export — redesenhado por cima, nunca
    // remontado: por isso a arte não pisca nem some ao trocar cor/paleta.
    if (canvas.width !== FLYER_CANVAS_WIDTH) canvas.width = FLYER_CANVAS_WIDTH
    if (canvas.height !== FLYER_CANVAS_HEIGHT)
      canvas.height = FLYER_CANVAS_HEIGHT
    renderFlyerToCanvasInto(
      ctx,
      FLYER_CANVAS_WIDTH,
      FLYER_CANVAS_HEIGHT,
      spec,
      assetsRef.current,
    )
    canvas.setAttribute("aria-label", alt)
  }, [spec, alt, ensureCanvas])

  const scheduleRedraw = useCallback(() => {
    if (rafRef.current !== null) {
      pendingRef.current = true
      return
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      redraw()
      if (pendingRef.current) {
        pendingRef.current = false
        scheduleRedraw()
      }
    })
  }, [redraw])

  useEffect(() => {
    scheduleRedraw()
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [scheduleRedraw])

  useEffect(() => {
    let cancelled = false
    loadFlyerAssets(bgSrc, badgeSrc).then((assets) => {
      if (cancelled) return
      assetsRef.current = assets
      redraw()
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bgSrc, badgeSrc])

  return (
    <div
      ref={holderRef}
      role="img"
      aria-label={alt}
      className={cn(
        "relative w-full aspect-[3/4] overflow-hidden rounded-xl shadow-lg bg-black",
        className,
      )}
    />
  )
}

export default function FlyerCreator() {
  const navigate = useNavigate()
  const bgFileInputRef = useRef<HTMLInputElement>(null)
  const badgeFileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>("describe")
  const [description, setDescription] = useState("")
  const [generation, setGeneration] = useState<FlyerGeneration | null>(null)
  const [variation, setVariation] = useState(0)
  const [selectedTemplate, setSelectedTemplate] =
    useState<FlyerTemplateId>("event")
  const [showShare, setShowShare] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [lastExport, setLastExport] = useState<{
    fileName: string
    size: string
    viaShare: boolean
  } | null>(null)

  const [flyerData, setFlyerData] = useState<FlyerData>({
    title: "",
    teamA: "",
    teamB: "",
    date: "",
    time: "",
    location: "",
    category: "",
    kicker: "",
  })

  const [designData, setDesignData] = useState<FlyerDesignData>({
    styleId: "spotlight-bolt",
    textColorOverride: null,
    accentColorOverride: null,
    accentSoftColorOverride: null,
    bgColorOverride: null,
    imageSource: "stock",
    customImage: null,
    stockImage: null,
    stockLabel: null,
    badgeImage: null,
  })
  const [badgeAsBackground, setBadgeAsBackground] = useState(false)

  // --- chat conversacional (Etapa A do Flyer AI) -----------------------------
  // Assistente de criação por regras PT-BR (determinístico, sem IA generativa):
  // cada comando muta flyerData/designData e cria uma versão recuperável.
  const [chatInput, setChatInput] = useState("")
  const flyerChat = useFlyerChat({
    flyerData,
    designData,
    badgeAsBackground,
    setFlyerData,
    setDesignData,
    setBadgeAsBackground,
  })

  // --- geração por descrição -------------------------------------------------
  const applyGeneration = useCallback(
    (gen: FlyerGeneration, variationIndex: number) => {
      setGeneration(gen)
      setSelectedTemplate(gen.templateId)
      setFlyerData(gen.data)
      setDesignData((prev) => ({
        ...prev,
        styleId: gen.styleId,
        textColorOverride: null,
        accentColorOverride: null,
        // Anexo próprio de fundo NUNCA é descartado pela geração: se a pessoa
        // enviou uma imagem de fundo, ela permanece na arte.
        imageSource:
          prev.imageSource === "upload" && prev.customImage
            ? "upload"
            : gen.stockImage
              ? "stock"
              : prev.imageSource,
        stockImage: gen.stockImage ?? prev.stockImage,
        stockLabel: gen.stockLabel ?? prev.stockLabel,
      }))
      setVariation(variationIndex)
    },
    [],
  )

  const handleGenerate = (
    nextVariation: number,
    nextStep: Step = "details",
  ) => {
    const text = description.trim()
    if (text.length < 4) {
      toast.error(
        "Descreva o que você quer — ex.: peneira sub-17 sábado às 14h",
      )
      return
    }
    const avoid = nextVariation > 0 ? designData.styleId : null
    const gen = generateFromDescription(text, {
      variation: nextVariation,
      avoidStyleId: avoid,
    })
    applyGeneration(gen, nextVariation)
    setStep(nextStep)
  }

  const handleVariar = () => {
    const text = description.trim()
    if (text.length < 4) return
    const next = variation + 1
    const gen = generateFromDescription(text, {
      variation: next,
      avoidStyleId: designData.styleId,
    })
    applyGeneration(gen, next)
    setStep("details")
  }

  const handleTemplateSelect = (id: string) => {
    const template = FLYER_TEMPLATES.find((t) => t.id === id)
    setSelectedTemplate(id as FlyerTemplateId)
    setFlyerData((prev) => ({
      ...prev,
      kicker: template?.defaultKicker ?? prev.kicker,
    }))
    setStep("details")
  }

  const handleDetailsSubmit = () => {
    const needsTeams = selectedTemplate !== "event"
    const missingCore =
      (needsTeams && (!flyerData.teamA || !flyerData.teamB)) ||
      (!needsTeams && !flyerData.title)
    if (missingCore || (!flyerData.date && !flyerData.time)) {
      toast.error("Preencha as informações principais")
      return
    }
    setStep("design")
  }

  /** Leitura local de imagem (data URL, sem rede, sem backend). */
  const readImageFile = (file: File, apply: (dataUrl: string) => void) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem (PNG ou JPG).")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem acima de 5MB. Escolha um arquivo menor.")
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === "string") apply(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    readImageFile(file, (dataUrl) =>
      setDesignData((prev) => ({
        ...prev,
        customImage: dataUrl,
        imageSource: "upload",
      })),
    )
    e.target.value = ""
  }

  const handleBadgeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    readImageFile(file, (dataUrl) =>
      setDesignData((prev) => ({
        ...prev,
        badgeImage: dataUrl,
      })),
    )
    e.target.value = ""
  }

  const removeBadge = () => {
    setDesignData((prev) => ({ ...prev, badgeImage: null }))
    setBadgeAsBackground(false)
  }

  // --- anexos da primeira tela (redesign conversacional) ---------------------
  // Os anexos vivem no estado da TELA (não do chat): assim sobrevivem a
  // comandos conversacionais e a variações. "Escudo" e "Fundo" reaproveitam
  // os canais existentes (designData.badgeImage / designData.customImage) —
  // a imagem enviada é usada COMO FOI ENVIADA (camada própria, nunca
  // redesenhada nem recriada). "Referência" fica só na tela.
  const attachmentInputRef = useRef<HTMLInputElement>(null)
  const [attachments, setAttachments] = useState<FlyerAttachment[]>([])
  const [creating, setCreating] = useState(false)

  const handleAttachments = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ""
    if (files.length === 0) return
    const errors: string[] = []
    const valid: File[] = []
    for (const file of files) {
      if (attachments.length + valid.length >= MAX_ATTACHMENTS) {
        errors.push(`Limite de ${MAX_ATTACHMENTS} imagens por flyer`)
        break
      }
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
        errors.push(
          `${file.name}: formato não suportado — use PNG, JPG ou WebP`,
        )
        continue
      }
      if (file.size > FLYER_MAX_ATTACHMENT_BYTES) {
        errors.push(`${file.name}: maior que 5MB — escolha um arquivo menor`)
        continue
      }
      valid.push(file)
    }
    if (valid.length > 0) {
      try {
        const loaded = await Promise.all(
          valid.map(async (file) => ({
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            size: file.size,
            dataUrl: await readAsDataUrl(file),
            role: "reference" as FlyerAttachmentRole,
          })),
        )
        setAttachments((prev) => [...prev, ...loaded])
      } catch {
        errors.unshift("Não foi possível ler uma das imagens — tente novamente")
      }
    }
    if (errors.length > 0) {
      toast.error(errors[0], {
        description:
          errors.length > 1 ? errors.slice(1).join(" · ") : undefined,
      })
    }
  }

  const removeAttachment = (id: string) => {
    const target = attachments.find((a) => a.id === id)
    if (!target) return
    if (target.role === "badge") {
      setDesignData((prev) => ({ ...prev, badgeImage: null }))
      setBadgeAsBackground(false)
    } else if (target.role === "background") {
      setDesignData((prev) => ({
        ...prev,
        customImage: null,
        imageSource: "stock",
      }))
    }
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  /** Define o papel do anexo. Escudo e fundo são únicos: dar o papel a um
   * anexo libera o anterior que ocupava o mesmo lugar na arte. */
  const setAttachmentRole = (id: string, role: FlyerAttachmentRole) => {
    const target = attachments.find((a) => a.id === id)
    if (!target || target.role === role) return
    if (role === "badge") {
      setDesignData((prev) => ({ ...prev, badgeImage: target.dataUrl }))
    } else if (role === "background") {
      setDesignData((prev) => ({
        ...prev,
        customImage: target.dataUrl,
        imageSource: "upload",
      }))
    } else if (target.role === "badge") {
      setDesignData((prev) => ({ ...prev, badgeImage: null }))
      setBadgeAsBackground(false)
    } else if (target.role === "background") {
      setDesignData((prev) => ({
        ...prev,
        customImage: null,
        imageSource: "stock",
      }))
    }
    setAttachments((prev) =>
      prev.map((a) => {
        if (a.id === id) return { ...a, role }
        if (role !== "reference" && a.role === role) {
          return { ...a, role: "reference" as FlyerAttachmentRole }
        }
        return a
      }),
    )
  }

  /** Botão único "✦ Criar meu flyer": valida a descrição, dá feedback visual
   * de processamento e usa o motor de composição EXISTENTE (honesto — nunca
   * mostra sucesso fictício nem imagem simulada como geração de IA). */
  const handleCreateFlyer = () => {
    const text = description.trim()
    if (text.length < 4) {
      toast.error(
        "Descreva sua ideia para começar — ex.: final do campeonato sábado às 16h",
      )
      return
    }
    setCreating(true)
    // Pequeno atraso só para o feedback de processamento ficar visível; a
    // composição é local e determinística (flyer-generate.ts).
    window.setTimeout(() => {
      try {
        // Redesign conversacional: a criação vai DIRETO para a arte em
        // destaque + conversa (sem etapa de detalhes no caminho principal).
        handleGenerate(0, "result")
      } finally {
        setCreating(false)
      }
    }, 450)
  }

  const handleStockPick = (label: string, query: string, color: string) => {
    const item = FLYER_STOCK_LIBRARY.find(
      (i) => i.label === label && i.query === query && i.color === color,
    )
    if (!item) return
    setDesignData((prev) => ({
      ...prev,
      imageSource: "stock",
      stockImage: stockImageUrl(item),
      stockLabel: item.label,
    }))
  }

  const style = styleById(designData.styleId)
  const effectiveTypography = style?.typography ?? DEFAULT_TYPOGRAPHY
  const effectivePalette = useMemo(() => {
    const base = style?.palette ?? {
      bg: "#0b0b10",
      text: "#ffffff",
      accent: "#eab308",
      accentSoft: "#f97316",
    }
    return {
      ...base,
      text: designData.textColorOverride ?? base.text,
      accent: designData.accentColorOverride ?? base.accent,
      accentSoft:
        designData.accentSoftColorOverride ?? base.accentSoft ?? base.accent,
      bg: designData.bgColorOverride ?? base.bg,
    }
  }, [
    style,
    designData.textColorOverride,
    designData.accentColorOverride,
    designData.accentSoftColorOverride,
    designData.bgColorOverride,
  ])

  const backgroundSrc =
    designData.imageSource === "upload" && designData.customImage
      ? designData.customImage
      : designData.imageSource === "stock" && designData.stockImage
        ? designData.stockImage
        : stockImageUrl(FLYER_STOCK_LIBRARY[FLYER_STOCK_LIBRARY.length - 1])

  const badgeSpec: FlyerBadgeSpec | null = useMemo(() => {
    if (!designData.badgeImage) return null
    return {
      src: designData.badgeImage,
      badgeAsBackground,
    }
  }, [designData.badgeImage, badgeAsBackground])

  const spec: FlyerArtSpec = useMemo(
    () => ({
      templateId: selectedTemplate,
      styleId: designData.styleId,
      layout: style?.layout ?? "cover-center",
      kicker: flyerData.kicker,
      title: flyerData.title || "Nome do Evento",
      teamA: flyerData.teamA || "Time A",
      teamB: flyerData.teamB || "Time B",
      date: flyerData.date,
      time: flyerData.time,
      location: flyerData.location,
      category: flyerData.category,
      palette: effectivePalette,
      typography: effectiveTypography,
      treatments: style?.treatments ?? [],
      badge: badgeSpec,
      titleScale: flyerChat.overlay.titleScale,
      badgeScale: flyerChat.overlay.badgeScale,
      emphasizedInfo: flyerChat.overlay.emphasizedInfo,
    }),
    [
      selectedTemplate,
      designData.styleId,
      style,
      flyerData,
      effectivePalette,
      effectiveTypography,
      badgeSpec,
      flyerChat.overlay,
    ],
  )

  const specRef = useRef<FlyerArtSpec>(spec)
  specRef.current = spec

  const handleChatSend = useCallback(() => {
    const text = chatInput.trim()
    if (text.length === 0) return
    flyerChat.send(text, specRef.current)
    setChatInput("")
  }, [chatInput, flyerChat])

  // ETAPA C: o aviso de "recurso desativado" (comando /fundo) é exibido pelo
  // PRÓPRIO painel via estado local — o hook do chat é protegido e não expõe
  // injeção de mensagens; a tela não passa callback (sem chamada flyerChat.*).
  const chatPanel = (altLabel: string) => (
    <FlyerChatPanel
      messages={flyerChat.messages}
      versions={flyerChat.versions}
      activeIndex={flyerChat.activeIndex}
      value={chatInput}
      onChange={setChatInput}
      onSend={handleChatSend}
      onUndo={flyerChat.undo}
      onRedo={flyerChat.redo}
      onRestore={flyerChat.restoreVersion}
      disabled={exporting}
      ariaLabel={altLabel}
    />
  )

  const handleDownload = async () => {
    if (exporting) return
    setExporting(true)
    setLastExport(null)
    try {
      const result = await exportFlyerPng(
        spec,
        backgroundSrc,
        undefined,
        designData.badgeImage,
      )
      setLastExport({
        fileName: result.fileName,
        size: formatBytes(result.blob.size),
        viaShare: result.viaShare,
      })
      toast.success("PNG gerado e salvo com sucesso", {
        description: `${result.fileName} · ${result.width}×${result.height}px · ${formatBytes(result.blob.size)}`,
      })
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("Compartilhamento cancelado — o arquivo não foi salvo.")
      } else {
        console.error("Falha na exportação do flyer", err)
        toast.error("Não foi possível gerar o arquivo PNG", {
          description:
            err instanceof Error
              ? err.message
              : "Erro inesperado na exportação.",
        })
      }
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background pb-safe animate-fade-in">
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border/40 px-3 py-2.5 flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            if (step === "describe") navigate(-1)
            else if (step === "details") setStep("describe")
            else if (step === "design") setStep("details")
            else setStep("design")
          }}
          className="h-8 w-8 rounded-full"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-base font-bold">Criar Flyer</h1>
        {step === "design" && (
          <Badge variant="outline" className="ml-auto gap-1 text-[10px]">
            <Sparkles className="h-3 w-3" />
            Gerado por descrição
          </Badge>
        )}
      </div>

      <div className="px-3 py-3 max-w-3xl mx-auto w-full">
        {/* ETAPA 1 — DESCREVER (redesign conversacional premium, mobile-first) */}
        {step === "describe" && (
          <div className="space-y-5 animate-in slide-in-from-bottom-4 duration-500 max-w-md mx-auto">
            <div className="space-y-1.5 pt-2">
              <h2 className="bg-gradient-to-r from-primary via-purple-500 to-amber-500 bg-clip-text text-2xl font-bold tracking-tight text-transparent motion-reduce:bg-none motion-reduce:text-primary">
                Vamos criar seu flyer?
              </h2>
              <p className="text-sm leading-snug text-muted-foreground">
                Descreva sua ideia, envie suas imagens e deixe a IA criar.
              </p>
            </div>

            {!FLYER_AI_GATEWAY_ENABLED && (
              <div
                role="note"
                className="flex gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2.5"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden
                />
                <p className="text-[11px] leading-snug text-muted-foreground">
                  A geração de arte por IA ainda não está ativa neste app. Por
                  enquanto, sua descrição é composta pelo motor de design do
                  Goplay — a arte é real e o PNG é exportável.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="flyer-description" className="text-sm">
                Sua ideia
              </Label>
              <Textarea
                id="flyer-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Crie um flyer para a final do campeonato, com estádio à noite, iluminação cinematográfica, escudos dos dois times e visual profissional..."
                rows={5}
                className="min-h-[120px] resize-none rounded-xl text-sm"
              />
            </div>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              ref={attachmentInputRef}
              className="hidden"
              onChange={handleAttachments}
              aria-hidden="true"
              tabIndex={-1}
            />
            <button
              type="button"
              onClick={() => attachmentInputRef.current?.click()}
              className="flex w-full items-center gap-2.5 rounded-xl border border-dashed border-muted-foreground/30 px-3 py-3 text-left transition-colors hover:bg-secondary/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="shrink-0 rounded-full bg-secondary p-2">
                <ImageIcon
                  className="h-4 w-4 text-muted-foreground"
                  aria-hidden
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">
                  Adicionar imagens
                </span>
                <span className="block text-[10px] leading-snug text-muted-foreground">
                  Escudos, fotos de atletas/técnicos, logos de patrocinadores,
                  fundos e referências — PNG, JPG ou WebP (máx. 5MB cada)
                </span>
              </span>
            </button>

            {attachments.length > 0 && (
              <ul className="space-y-2" aria-label="Imagens anexadas">
                {attachments.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-card p-2"
                  >
                    <img
                      src={a.dataUrl}
                      alt={`Anexo ${a.name}`}
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 rounded-lg bg-secondary/60 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{a.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatBytes(a.size)}
                      </p>
                      <div
                        role="group"
                        aria-label={`Uso da imagem ${a.name}`}
                        className="mt-1 flex flex-wrap gap-1"
                      >
                        {([
                          ["badge", "Escudo"],
                          ["background", "Fundo"],
                          ["reference", "Referência"],
                        ] as Array<[FlyerAttachmentRole, string]>).map(
                          ([role, label]) => (
                            <button
                              key={role}
                              type="button"
                              aria-pressed={a.role === role}
                              onClick={() => setAttachmentRole(a.id, role)}
                              className={cn(
                                "rounded-full border px-2 py-0.5 text-[10px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
                                a.role === role
                                  ? "border-primary bg-primary/10 font-semibold text-primary"
                                  : "border-border text-muted-foreground hover:bg-muted",
                              )}
                            >
                              {label}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-destructive hover:text-destructive"
                      aria-label={`Remover anexo ${a.name}`}
                      onClick={() => removeAttachment(a.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <Button
              className="h-12 w-full gap-2 bg-gradient-to-r from-primary to-purple-600 text-base font-bold shadow-md shadow-primary/20 hover:from-primary/90 hover:to-purple-700 motion-reduce:transition-none"
              onClick={handleCreateFlyer}
              disabled={creating}
            >
              {creating ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden
                  />
                  Criando seu flyer...
                </>
              ) : (
                <>
                  <span aria-hidden>✦</span>
                  Criar meu flyer
                </>
              )}
            </Button>

            {attachments.length >= MAX_ATTACHMENTS && (
              <p className="text-center text-[10px] text-muted-foreground">
                Limite de {MAX_ATTACHMENTS} imagens atingido — remova uma para
                anexar outra.
              </p>
            )}

            {/* ÁREA SECUNDÁRIA: modelos e ideias ficam fora do caminho
                principal — nenhum template foi removido. */}
            <Accordion
              type="single"
              collapsible
              className="rounded-xl border border-border/60 bg-card/50 px-3"
            >
              <AccordionItem value="modelos" className="border-0">
                <AccordionTrigger className="py-3 text-xs font-semibold hover:no-underline">
                  Modelos e opções avançadas
                </AccordionTrigger>
                <AccordionContent className="space-y-3 pb-3">
                  <p className="text-[11px] text-muted-foreground">
                    Prefere montar do zero? Escolha um modelo:
                  </p>
                  <div className="grid gap-2">
                    {FLYER_TEMPLATES.map((template) => (
                      <Card
                        key={template.id}
                        className="cursor-pointer overflow-hidden border-border/60 transition-all hover:border-primary active:scale-[0.98] group"
                        onClick={() => handleTemplateSelect(template.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            handleTemplateSelect(template.id)
                          }
                        }}
                      >
                        <CardContent className="flex items-center gap-3 p-0 px-3 py-2.5">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-xs font-bold transition-colors group-hover:text-primary">
                              {template.name}
                            </h3>
                            <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                              {template.description}
                            </p>
                          </div>
                          <ArrowLeft className="h-3.5 w-3.5 shrink-0 rotate-180 text-muted-foreground transition-transform group-hover:translate-x-1" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <div className="space-y-1.5 border-t border-border/40 pt-2.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Ideias para começar
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {EXAMPLE_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => setDescription(prompt)}
                          className="rounded-full border border-border/60 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        )}

        {/* ETAPA 2 — DETALHES (revisar o que a descrição preencheu) */}
        {step === "details" && (
          <div className="space-y-4 animate-in slide-in-from-right-4 duration-500 max-w-md mx-auto">
            <div className="space-y-0.5">
              <h2 className="text-lg font-bold">
                {generation
                  ? "Confirme o que a descrição trouxe"
                  : "Detalhes do Evento"}
              </h2>
              <p className="text-xs text-muted-foreground leading-snug">
                Tudo aqui aparece na arte. Ajuste o que quiser antes de gerar o
                visual.
              </p>
            </div>

            {generation && generation.notes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {generation.notes.map((note) => (
                  <Badge
                    key={note}
                    variant="secondary"
                    className="text-[10px] gap-1"
                  >
                    <Check className="h-3 w-3" />
                    {note}
                  </Badge>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {selectedTemplate === "event" ? (
                <div className="space-y-1">
                  <Label htmlFor="flyer-title" className="text-xs">
                    Nome do Evento
                  </Label>
                  <Input
                    id="flyer-title"
                    className="h-10 text-sm"
                    placeholder="Ex: Maratona de Verão, Peneira Sub-15"
                    value={flyerData.title}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, title: e.target.value })
                    }
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="flyer-team-a" className="text-xs">
                      {selectedTemplate === "fight"
                        ? "Lutador A"
                        : "Time da Casa"}
                    </Label>
                    <Input
                      id="flyer-team-a"
                      className="h-10 text-sm"
                      placeholder="Nome"
                      value={flyerData.teamA}
                      onChange={(e) =>
                        setFlyerData({ ...flyerData, teamA: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="flyer-team-b" className="text-xs">
                      {selectedTemplate === "fight" ? "Lutador B" : "Visitante"}
                    </Label>
                    <Input
                      id="flyer-team-b"
                      className="h-10 text-sm"
                      placeholder="Nome"
                      value={flyerData.teamB}
                      onChange={(e) =>
                        setFlyerData({ ...flyerData, teamB: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}

              {selectedTemplate === "event" && (
                <div className="space-y-1">
                  <Label htmlFor="flyer-category" className="text-xs">
                    Categoria
                  </Label>
                  <Input
                    id="flyer-category"
                    className="h-10 text-sm"
                    placeholder="Ex: Ciclismo 50km"
                    value={flyerData.category}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, category: e.target.value })
                    }
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="flyer-kicker" className="text-xs">
                  Chamada de topo
                </Label>
                <Input
                  id="flyer-kicker"
                  className="h-10 text-sm"
                  placeholder="Ex: MATCH DAY, PENEIRA"
                  value={flyerData.kicker}
                  onChange={(e) =>
                    setFlyerData({ ...flyerData, kicker: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="flyer-date" className="text-xs">
                    Data
                  </Label>
                  <Input
                    id="flyer-date"
                    className="h-10 text-sm"
                    placeholder="Ex: sábado, 14/06"
                    value={flyerData.date}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="flyer-time" className="text-xs">
                    Horário
                  </Label>
                  <Input
                    id="flyer-time"
                    className="h-10 text-sm"
                    placeholder="Ex: 14h"
                    value={flyerData.time}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="flyer-location" className="text-xs">
                  Local
                </Label>
                <Input
                  id="flyer-location"
                  className="h-10 text-sm"
                  placeholder="Ex: Arena Central, Quadra 2"
                  value={flyerData.location}
                  onChange={(e) =>
                    setFlyerData({ ...flyerData, location: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex gap-2">
              {generation && (
                <Button
                  variant="outline"
                  className="flex-1 h-10 gap-2 text-sm"
                  onClick={handleVariar}
                >
                  <RotateCcw className="h-4 w-4" />
                  Variar arte
                </Button>
              )}
              <Button
                className="flex-1 h-10 text-sm font-bold shadow-md gap-2"
                onClick={handleDetailsSubmit}
              >
                Continuar
                <ArrowLeft className="h-4 w-4 rotate-180" />
              </Button>
            </div>
          </div>
        )}

        {/* ETAPA 3 — DESIGN */}
        {step === "design" && (
          <div className="flex flex-col md:flex-row gap-3 md:gap-6 animate-in fade-in duration-500">
            {/* Preview: coluna PRÓPRIA e fixa — nunca é escondida, empurrada
                ou recolhida pelos controles. No mobile ele fica no topo, mais
                compacto (largura limitada), e a pessoa escolhe cores com a
                arte sempre visível na tela. No desktop fica sticky. */}
            <div className="flex-1 order-1 md:order-2">
              <div className="md:sticky md:top-16 mx-auto w-full max-w-[240px] sm:max-w-[280px] md:max-w-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs">Preview em tempo real</h3>
                  {designData.imageSource === "stock" &&
                    designData.stockLabel && (
                      <Badge variant="outline" className="text-[10px] gap-1">
                        <Library className="h-3 w-3" />
                        {designData.stockLabel}
                      </Badge>
                    )}
                </div>
                <FlyerCanvasPreview
                  spec={spec}
                  bgSrc={backgroundSrc}
                  badgeSrc={designData.badgeImage}
                  alt="Pré-visualização do flyer"
                />
                <p className="text-[10px] text-muted-foreground text-center">
                  O PNG exportado é exatamente esta arte, em 1080×1440.
                </p>
              </div>
            </div>

            <div className="w-full md:w-[380px] order-2 md:order-1 space-y-4 pb-8">
              {chatPanel("Chat de ajustes da arte — design")}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Estilo visual</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={handleVariar}
                    disabled={description.trim().length < 4}
                  >
                    <Sparkles className="h-3 w-3" />
                    Variar
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                  {FLYER_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Escolher estilo ${s.name}`}
                      aria-pressed={designData.styleId === s.id}
                      onClick={() =>
                        setDesignData((prev) => ({ ...prev, styleId: s.id }))
                      }
                      className={cn(
                        "rounded-lg border-2 px-2 py-1.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                        designData.styleId === s.id
                          ? "border-primary bg-primary/5"
                          : "border-border/50 hover:border-muted-foreground/40",
                      )}
                    >
                      <div className="flex gap-1 mb-1">
                        {[
                          s.palette.bg,
                          s.palette.accent,
                          s.palette.accentSoft,
                        ].map((c) => (
                          <span
                            key={c}
                            className="h-3 w-3 rounded-full border border-border/40"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-bold block truncate">
                        {s.name}
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        {s.layout}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <Label className="text-sm">Cores do tema</Label>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-normal text-muted-foreground">
                      Cor dos textos
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="h-4 w-4 rounded-full border border-border"
                        style={{ backgroundColor: effectivePalette.text }}
                      />
                      <span className="text-[10px] font-mono">
                        {effectivePalette.text}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`text-${color}`}
                        type="button"
                        aria-label={`Escolher cor dos textos ${color}`}
                        className={cn(
                          "h-7 w-7 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                          effectivePalette.text === color
                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                            : "",
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setDesignData((prev) => ({
                            ...prev,
                            textColorOverride: color,
                          }))
                        }
                      />
                    ))}
                    <div className="relative">
                      <input
                        type="color"
                        aria-label="Cor dos textos personalizada"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        value={effectivePalette.text}
                        onChange={(e) =>
                          setDesignData((prev) => ({
                            ...prev,
                            textColorOverride: e.target.value,
                          }))
                        }
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7 rounded-full"
                        aria-label="Abrir seletor de cor dos textos"
                      >
                        <Palette className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-[11px] font-normal text-muted-foreground">
                      Cor de destaque
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="h-4 w-4 rounded-full border border-border"
                        style={{ backgroundColor: effectivePalette.accent }}
                      />
                      <span className="text-[10px] font-mono">
                        {effectivePalette.accent}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`accent-${color}`}
                        type="button"
                        aria-label={`Escolher cor de destaque ${color}`}
                        className={cn(
                          "h-7 w-7 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                          effectivePalette.accent === color
                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                            : "",
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setDesignData((prev) => ({
                            ...prev,
                            accentColorOverride: color,
                          }))
                        }
                      />
                    ))}
                    <div className="relative">
                      <input
                        type="color"
                        aria-label="Cor de destaque personalizada"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        value={effectivePalette.accent}
                        onChange={(e) =>
                          setDesignData((prev) => ({
                            ...prev,
                            accentColorOverride: e.target.value,
                          }))
                        }
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7 rounded-full"
                        aria-label="Abrir seletor de cor de destaque"
                      >
                        <Palette className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Escudo dos times</Label>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  ref={badgeFileInputRef}
                  className="hidden"
                  onChange={handleBadgeUpload}
                />
                {designData.badgeImage ? (
                  <div className="flex items-center gap-2 rounded-lg border border-border/60 p-2">
                    <img
                      src={designData.badgeImage}
                      alt="Escudo enviado pela pessoa usuária"
                      width={40}
                      height={40}
                      className="h-10 w-10 rounded-md object-contain bg-secondary/60 shrink-0"
                    />
                    <p className="text-[11px] text-muted-foreground flex-1 min-w-0 leading-snug">
                      Escudo aplicado na arte, no canto superior direito.
                    </p>
                    <div className="flex flex-col gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[10px] gap-1"
                        onClick={() => badgeFileInputRef.current?.click()}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Trocar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[10px] gap-1 text-destructive hover:text-destructive"
                        onClick={removeBadge}
                      >
                        <Trash2 className="h-3 w-3" />
                        Remover
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => badgeFileInputRef.current?.click()}
                    className="w-full flex items-center gap-2.5 rounded-lg border border-dashed border-muted-foreground/30 px-3 py-2.5 text-left hover:bg-secondary/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    <span className="bg-secondary rounded-full p-1.5 shrink-0">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-medium">
                        Anexar escudo do time
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        PNG ou JPG, fundo transparente fica melhor (máx. 5MB)
                      </span>
                    </span>
                  </button>
                )}
                {designData.badgeImage && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/40 px-2.5 py-1.5">
                    <Label
                      htmlFor="flyer-badge-as-bg"
                      className="text-[11px] font-normal text-muted-foreground"
                    >
                      Usar também como fundo da arte
                    </Label>
                    <Switch
                      id="flyer-badge-as-bg"
                      checked={badgeAsBackground}
                      onCheckedChange={setBadgeAsBackground}
                      aria-label="Usar o escudo também como fundo da arte"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Imagem de fundo</Label>
                <Tabs
                  value={designData.imageSource}
                  onValueChange={(val) =>
                    setDesignData((prev) => ({
                      ...prev,
                      imageSource: val as FlyerDesignData["imageSource"],
                    }))
                  }
                  className="w-full"
                >
                  <TabsList className="w-full grid grid-cols-2 h-8">
                    <TabsTrigger value="stock" className="gap-1.5 text-xs">
                      <Library className="h-3.5 w-3.5" />
                      Acervo
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="gap-1.5 text-xs">
                      <Upload className="h-3.5 w-3.5" />
                      Upload próprio
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="stock" className="mt-2.5 space-y-2">
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      Ilustrações do acervo, por modalidade. O rótulo de origem
                      fica só aqui na interface — nunca sai na arte exportada.
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {FLYER_STOCK_LIBRARY.map((item) => {
                        const url = stockImageUrl(item, 200, 267)
                        const fullUrl = stockImageUrl(item)
                        const selected = designData.stockImage === fullUrl
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() =>
                              handleStockPick(
                                item.label,
                                item.query,
                                item.color,
                              )
                            }
                            className={cn(
                              "relative aspect-[3/4] rounded-md overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                              selected
                                ? "border-primary"
                                : "border-transparent hover:border-muted-foreground/30",
                            )}
                            aria-label={item.label}
                          >
                            <img
                              src={url}
                              alt={item.label}
                              width={200}
                              height={267}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                            {selected && (
                              <div className="absolute inset-0 flex items-center justify-center bg-primary/30">
                                <Check className="h-4 w-4 text-white" />
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                    {designData.imageSource === "stock" &&
                      designData.stockLabel && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-[10px]"
                        >
                          <Library className="h-3 w-3" />
                          {designData.stockLabel} — origem só nesta tela
                        </Badge>
                      )}
                  </TabsContent>

                  <TabsContent value="upload" className="mt-2.5 space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      ref={bgFileInputRef}
                      className="hidden"
                      onChange={handleBgUpload}
                    />
                    {designData.customImage ? (
                      <div className="relative rounded-lg overflow-hidden border aspect-video group">
                        <img
                          src={designData.customImage}
                          alt="Imagem enviada pela pessoa usuária"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => bgFileInputRef.current?.click()}
                          >
                            <RotateCcw className="h-4 w-4 mr-2" /> Trocar
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            aria-label="Remover imagem enviada"
                            onClick={() =>
                              setDesignData((prev) => ({
                                ...prev,
                                customImage: null,
                                imageSource: "stock",
                              }))
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => bgFileInputRef.current?.click()}
                        className="w-full flex items-center gap-2.5 rounded-lg border border-dashed border-muted-foreground/30 px-3 py-2.5 text-left hover:bg-secondary/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      >
                        <span className="bg-secondary rounded-full p-1.5 shrink-0">
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-medium">
                            Enviar imagem de fundo
                          </span>
                          <span className="block text-[10px] text-muted-foreground">
                            JPG ou PNG (máx. 5MB)
                          </span>
                        </span>
                      </button>
                    )}
                  </TabsContent>
                </Tabs>
              </div>

              <Button
                className="w-full h-11 text-base font-bold shadow-md mt-2 gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700"
                onClick={() => setStep("result")}
              >
                <Check className="h-4 w-4" />
                Finalizar Flyer
              </Button>
            </div>
          </div>
        )}

        {/* ETAPA 4 — RESULTADO (redesign conversacional: arte em destaque
            PRIMEIRO, depois a conversa de ajustes e as ações) */}
        {step === "result" && (
          <div className="space-y-4 animate-in slide-in-from-bottom-8 duration-500 pb-8 max-w-md mx-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Seu Flyer</h2>
              <Badge variant="outline" className="gap-1 text-[10px]">
                <Sparkles className="h-3 w-3" />
                Gerado por descrição
              </Badge>
            </div>

            {/* ARTE EM DESTAQUE — primeiro elemento da tela pós-criação. */}
            <div className="mx-auto w-full max-w-[320px] scroll-mt-16">
              <FlyerCanvasPreview
                spec={spec}
                bgSrc={backgroundSrc}
                badgeSrc={designData.badgeImage}
                alt="Flyer finalizado"
              />
            </div>

            {/* Conversa para alterações — "aumente o nome dos times",
                "deixe o fundo mais escuro", "destaque a data e o horário". */}
            {chatPanel("Chat de ajustes da arte — resultado")}

            {lastExport && (
              <p className="text-xs text-muted-foreground text-center">
                Último download: {lastExport.fileName} ({lastExport.size}
                {lastExport.viaShare ? ", compartilhado pelo sistema" : ""})
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                disabled={exporting}
                className="h-11 rounded-xl gap-2 border-primary/20 hover:bg-primary/5 hover:text-primary"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" />
                {exporting ? "Gerando..." : "Baixar PNG"}
              </Button>
              <Button
                className="h-11 rounded-xl gap-2 bg-primary hover:bg-primary/90 shadow-md shadow-primary/20"
                onClick={() => setShowShare(true)}
              >
                <Share2 className="h-4 w-4" />
                Compartilhar
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-10 rounded-xl gap-2 text-xs"
                onClick={() => setStep("design")}
              >
                <Palette className="h-3.5 w-3.5" />
                Editar design
              </Button>
              <Button
                variant="outline"
                className="h-10 rounded-xl gap-2 text-xs"
                onClick={handleVariar}
                disabled={description.trim().length < 4}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Nova versão
              </Button>
            </div>

            <p className="text-[11px] text-muted-foreground text-center leading-snug">
              Arquivo PNG de {FLYER_CANVAS_WIDTH}×{FLYER_CANVAS_HEIGHT}px,
              gerado no seu aparelho a partir do que você vê no preview. A arte
              é sua — sem nenhuma marca adicionada.
            </p>
          </div>
        )}
      </div>

      <ShareDialog open={showShare} onOpenChange={setShowShare} />
    </div>
  )
}
