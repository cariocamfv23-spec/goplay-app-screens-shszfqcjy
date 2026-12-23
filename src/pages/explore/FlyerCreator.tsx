// FLYER CREATOR 2.0 — tela do Criador de Flyers.
//
// Fluxo "como se tivesse pedido a uma IA" — sem dizer que é IA:
//   1) DESCREVER: a pessoa escreve o que quer ("peneira sub-17 sábado às 14h,
//      vibe agressiva") e toca em Gerar arte. O motor de composição
//      (src/lib/flyer-generate.ts) monta família + estilo + paleta + tipografia
//      a partir da descrição.
//   2) AJUSTAR: estilos visuais, cores, imagem de fundo — tudo refletido no
//      preview CANVAS imediato, que é o MESMO desenho do arquivo exportado.
//   3) EXPORTAR: PNG 1080x1440, com confirmação só após o arquivo existir.
//
// A arte exportada NÃO contém nenhuma marca do Goplay: sem rodapé, sem marca
// d'água, sem selo de acervo. O rótulo "Acervo Goplay" existe só aqui na UI.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeft,
  Check,
  Download,
  Library,
  Palette,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  renderFlyerToCanvas,
  type FlyerRenderAssets,
} from "@/lib/flyer-render"
import { exportFlyerPng, formatBytes } from "@/lib/flyer-export"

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

/** Tipografia padrão quando o estilo escolhido não define uma.
 * Constante de módulo: referência estável entre renders (requisito do
 * exhaustive-deps — nunca recriar este objeto dentro do componente). */
const DEFAULT_TYPOGRAPHY: FlyerTypography = {
  titleFont: "sans",
  bodyFont: "sans",
  titleTracking: 0,
  titleItalic: false,
}

interface FlyerCanvasPreviewProps {
  spec: FlyerArtSpec | null
  bgSrc: string | null
  className?: string
  alt: string
}

/** Preview: o PRÓPRIO canvas do renderizador, em tamanho menor.
 * O export desenha a mesma arte com a mesma função — nunca divergem. */
function FlyerCanvasPreview({
  spec,
  bgSrc,
  className,
  alt,
}: FlyerCanvasPreviewProps) {
  const holderRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const assetsRef = useRef<FlyerRenderAssets>({ bg: null })

  useEffect(() => {
    let cancelled = false
    loadFlyerAssets(bgSrc).then((assets) => {
      if (cancelled) return
      assetsRef.current = assets
      redraw()
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bgSrc])

  const redraw = useCallback(() => {
    const holder = holderRef.current
    if (!holder) return
    if (!spec) {
      if (canvasRef.current) {
        canvasRef.current.remove()
        canvasRef.current = null
      }
      return
    }
    const canvas = renderFlyerToCanvas(spec, assetsRef.current)
    canvas.className = "w-full h-full block"
    canvas.setAttribute("role", "img")
    canvas.setAttribute("aria-label", alt)
    if (canvasRef.current) canvasRef.current.remove()
    canvasRef.current = canvas
    holder.appendChild(canvas)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, alt])

  useEffect(() => {
    redraw()
  }, [redraw])

  return (
    <div
      ref={holderRef}
      role="img"
      aria-label={alt}
      className={cn(
        "relative w-full aspect-[3/4] overflow-hidden rounded-xl shadow-2xl bg-black",
        className,
      )}
    />
  )
}

export default function FlyerCreator() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    imageSource: "stock",
    customImage: null,
    stockImage: null,
    stockLabel: null,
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
        imageSource: gen.stockImage ? "stock" : prev.imageSource,
        stockImage: gen.stockImage ?? prev.stockImage,
        stockLabel: gen.stockLabel ?? prev.stockLabel,
      }))
      setVariation(variationIndex)
      setStep("details")
    },
    [],
  )

  const handleGenerate = (nextVariation: number) => {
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
    setStep("design")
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
    setStep("design")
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Imagem acima de 5MB. Escolha um arquivo menor.")
      return
    }
    const reader = new FileReader()
    reader.onloadend = () => {
      setDesignData((prev) => ({
        ...prev,
        customImage: reader.result as string,
        imageSource: "upload",
      }))
    }
    reader.readAsDataURL(file)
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
    }
  }, [style, designData.textColorOverride, designData.accentColorOverride])

  const backgroundSrc =
    designData.imageSource === "upload" && designData.customImage
      ? designData.customImage
      : designData.imageSource === "stock" && designData.stockImage
        ? designData.stockImage
        : stockImageUrl(FLYER_STOCK_LIBRARY[FLYER_STOCK_LIBRARY.length - 1])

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
    }),
    [
      selectedTemplate,
      designData.styleId,
      style,
      flyerData,
      effectivePalette,
      effectiveTypography,
    ],
  )

  const handleDownload = async () => {
    if (exporting) return
    setExporting(true)
    setLastExport(null)
    try {
      const result = await exportFlyerPng(spec, backgroundSrc)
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
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border/40 p-4 flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            if (step === "describe") navigate(-1)
            else if (step === "details") setStep("describe")
            else if (step === "design") setStep("details")
            else setStep("design")
          }}
          className="rounded-full"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-bold">Criar Flyer</h1>
        {step === "design" && (
          <Badge variant="outline" className="ml-auto gap-1 text-[10px]">
            <Sparkles className="h-3 w-3" />
            Gerado por descrição
          </Badge>
        )}
      </div>

      <div className="p-4 max-w-4xl mx-auto w-full">
        {/* ETAPA 1 — DESCREVER */}
        {step === "describe" && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 max-w-md mx-auto">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold">Descreva o que você quer</h2>
              <p className="text-muted-foreground text-sm">
                Conte o evento, times, data, hora, local e o clima da arte. O
                Goplay compõe o resto.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="flyer-description">Sua descrição</Label>
              <Textarea
                id="flyer-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Peneira de futebol sub-17 no sábado às 14h no campo do clube, vibe agressiva"
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Ideias para começar
              </Label>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setDescription(prompt)}
                    className="text-xs rounded-full border border-border/60 px-3 py-1.5 text-muted-foreground hover:border-primary hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <Button
              className="w-full h-14 text-lg font-bold shadow-lg gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700"
              onClick={() => handleGenerate(0)}
            >
              <Wand2 className="h-5 w-5" />
              Gerar arte
            </Button>

            <div className="relative py-2 text-center">
              <span className="relative z-10 bg-background px-3 text-xs text-muted-foreground">
                ou
              </span>
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border/40" />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-muted-foreground text-center">
                Prefere montar do zero? Escolha um modelo:
              </p>
              <div className="grid gap-3">
                {FLYER_TEMPLATES.map((template) => (
                  <Card
                    key={template.id}
                    className="cursor-pointer hover:border-primary transition-all active:scale-[0.98] overflow-hidden group border-border/60"
                    onClick={() => handleTemplateSelect(template.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        handleTemplateSelect(template.id)
                      }
                    }}
                  >
                    <CardContent className="p-0 flex items-center gap-4 p-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm group-hover:text-primary transition-colors">
                          {template.name}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {template.description}
                        </p>
                      </div>
                      <ArrowLeft className="h-4 w-4 rotate-180 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ETAPA 2 — DETALHES (revisar o que a descrição preencheu) */}
        {step === "details" && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500 max-w-md mx-auto">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">
                {generation
                  ? "Confirme o que a descrição trouxe"
                  : "Detalhes do Evento"}
              </h2>
              <p className="text-sm text-muted-foreground">
                Tudo aqui aparece na arte. Ajuste o que quiser antes de gerar o
                visual.
              </p>
            </div>

            {generation && generation.notes.length > 0 && (
              <div className="flex flex-wrap gap-2">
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

            <div className="space-y-4">
              {selectedTemplate === "event" ? (
                <div className="space-y-2">
                  <Label htmlFor="flyer-title">Nome do Evento</Label>
                  <Input
                    id="flyer-title"
                    placeholder="Ex: Maratona de Verão, Peneira Sub-15"
                    value={flyerData.title}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, title: e.target.value })
                    }
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="flyer-team-a">
                      {selectedTemplate === "fight"
                        ? "Lutador A"
                        : "Time da Casa"}
                    </Label>
                    <Input
                      id="flyer-team-a"
                      placeholder="Nome"
                      value={flyerData.teamA}
                      onChange={(e) =>
                        setFlyerData({ ...flyerData, teamA: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="flyer-team-b">
                      {selectedTemplate === "fight" ? "Lutador B" : "Visitante"}
                    </Label>
                    <Input
                      id="flyer-team-b"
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
                <div className="space-y-2">
                  <Label htmlFor="flyer-category">Categoria</Label>
                  <Input
                    id="flyer-category"
                    placeholder="Ex: Ciclismo 50km"
                    value={flyerData.category}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, category: e.target.value })
                    }
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="flyer-kicker">Chamada de topo</Label>
                <Input
                  id="flyer-kicker"
                  placeholder="Ex: MATCH DAY, PENEIRA"
                  value={flyerData.kicker}
                  onChange={(e) =>
                    setFlyerData({ ...flyerData, kicker: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="flyer-date">Data</Label>
                  <Input
                    id="flyer-date"
                    placeholder="Ex: sábado, 14/06"
                    value={flyerData.date}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, date: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="flyer-time">Horário</Label>
                  <Input
                    id="flyer-time"
                    placeholder="Ex: 14h"
                    value={flyerData.time}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="flyer-location">Local</Label>
                <Input
                  id="flyer-location"
                  placeholder="Ex: Arena Central, Quadra 2"
                  value={flyerData.location}
                  onChange={(e) =>
                    setFlyerData({ ...flyerData, location: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex gap-3">
              {generation && (
                <Button
                  variant="outline"
                  className="flex-1 h-12 gap-2"
                  onClick={handleVariar}
                >
                  <RotateCcw className="h-4 w-4" />
                  Variar arte
                </Button>
              )}
              <Button
                className="flex-1 h-12 text-base font-bold shadow-lg gap-2"
                onClick={handleDetailsSubmit}
              >
                Continuar
                <ArrowLeft className="h-5 w-5 rotate-180" />
              </Button>
            </div>
          </div>
        )}

        {/* ETAPA 3 — DESIGN */}
        {step === "design" && (
          <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-500">
            <div className="flex-1 order-1 md:order-2">
              <div className="sticky top-20 mx-auto max-w-sm space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">Preview em tempo real</h3>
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
                  alt="Pré-visualização do flyer"
                />
                <p className="text-[10px] text-muted-foreground text-center">
                  O PNG exportado é exatamente esta arte, em 1080×1440.
                </p>
              </div>
            </div>

            <div className="w-full md:w-[400px] order-2 md:order-1 space-y-8 pb-10">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base">Estilo visual</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={handleVariar}
                    disabled={description.trim().length < 4}
                  >
                    <Sparkles className="h-4 w-4" />
                    Variar
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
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
                        "rounded-lg border-2 p-3 text-left transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                        designData.styleId === s.id
                          ? "border-primary bg-primary/5"
                          : "border-border/50 hover:border-muted-foreground/40",
                      )}
                    >
                      <div className="flex gap-1 mb-2">
                        {[
                          s.palette.bg,
                          s.palette.accent,
                          s.palette.accentSoft,
                        ].map((c) => (
                          <span
                            key={c}
                            className="h-4 w-4 rounded-full border border-border/40"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold block truncate">
                        {s.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {s.layout}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-base">Cores do tema</Label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-normal text-muted-foreground">
                      Cor dos textos
                    </Label>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded-full border border-border"
                        style={{ backgroundColor: effectivePalette.text }}
                      />
                      <span className="text-xs font-mono">
                        {effectivePalette.text}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`text-${color}`}
                        type="button"
                        aria-label={`Escolher cor dos textos ${color}`}
                        className={cn(
                          "h-8 w-8 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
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
                        className="rounded-full"
                        aria-label="Abrir seletor de cor dos textos"
                      >
                        <Palette className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-normal text-muted-foreground">
                      Cor de destaque
                    </Label>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded-full border border-border"
                        style={{ backgroundColor: effectivePalette.accent }}
                      />
                      <span className="text-xs font-mono">
                        {effectivePalette.accent}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`accent-${color}`}
                        type="button"
                        aria-label={`Escolher cor de destaque ${color}`}
                        className={cn(
                          "h-8 w-8 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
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
                        className="rounded-full"
                        aria-label="Abrir seletor de cor de destaque"
                      >
                        <Palette className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Imagem de fundo</Label>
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
                  <TabsList className="w-full grid grid-cols-2">
                    <TabsTrigger value="stock" className="gap-2">
                      <Library className="h-4 w-4" />
                      Acervo
                    </TabsTrigger>
                    <TabsTrigger value="upload" className="gap-2">
                      <Upload className="h-4 w-4" />
                      Upload próprio
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="stock" className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Ilustrações do acervo, por modalidade. O rótulo de origem
                      fica só aqui na interface — nunca sai na arte exportada.
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {FLYER_STOCK_LIBRARY.map((item) => {
                        const url = stockImageUrl(item, 200, 267)
                        const fullUrl = stockImageUrl(item)
                        const selected = designData.stockImage === fullUrl
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() =>
                              setDesignData((prev) => ({
                                ...prev,
                                imageSource: "stock",
                                stockImage: fullUrl,
                                stockLabel: item.label,
                              }))
                            }
                            className={cn(
                              "relative aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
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
                                <Check className="h-5 w-5 text-white" />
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

                  <TabsContent value="upload" className="mt-4 space-y-4">
                    <div className="grid gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleImageUpload}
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
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <RotateCcw className="h-4 w-4 mr-2" /> Trocar
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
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
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              fileInputRef.current?.click()
                            }
                          }}
                          className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-secondary/50 transition-colors"
                        >
                          <div className="bg-secondary p-3 rounded-full mb-3">
                            <Upload className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <p className="text-sm font-medium">
                            Clique para selecionar
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            JPG ou PNG (máx. 5MB)
                          </p>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>

              <Button
                className="w-full h-12 text-lg font-bold shadow-lg mt-8 gap-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-700"
                onClick={() => setStep("result")}
              >
                <Check className="h-5 w-5" />
                Finalizar Flyer
              </Button>
            </div>
          </div>
        )}

        {/* ETAPA 4 — RESULTADO */}
        {step === "result" && (
          <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-500 pb-10 max-w-md mx-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Seu Flyer</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep("design")}
              >
                Editar design
              </Button>
            </div>

            <div className="mx-auto w-full">
              <FlyerCanvasPreview
                spec={spec}
                bgSrc={backgroundSrc}
                alt="Flyer finalizado"
              />
            </div>

            {lastExport && (
              <p className="text-xs text-muted-foreground text-center">
                Último download: {lastExport.fileName} ({lastExport.size}
                {lastExport.viaShare ? ", compartilhado pelo sistema" : ""})
              </p>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                disabled={exporting}
                className="h-14 rounded-xl gap-2 border-primary/20 hover:bg-primary/5 hover:text-primary"
                onClick={handleDownload}
              >
                <Download className="h-5 w-5" />
                {exporting ? "Gerando..." : "Baixar PNG"}
              </Button>
              <Button
                className="h-14 rounded-xl gap-2 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                onClick={() => setShowShare(true)}
              >
                <Share2 className="h-5 w-5" />
                Compartilhar
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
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
