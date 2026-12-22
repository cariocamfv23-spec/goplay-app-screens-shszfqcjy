import { useState, useRef } from "react"
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Share2,
  Download,
  Image as ImageIcon,
  Swords,
  Bike,
  Trophy,
  LayoutTemplate,
  Palette,
  Upload,
  Type,
  Check,
  RotateCcw,
  MonitorPlay,
  Trash2,
  Library,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { toast } from "sonner"
import { ShareDialog } from "@/components/ShareDialog"
import { cn } from "@/lib/utils"
import {
  FLYER_CANVAS_HEIGHT,
  FLYER_CANVAS_WIDTH,
  FLYER_TEMPLATES,
  FLYER_STOCK_LIBRARY,
  stockImageUrl,
  stockItemForSport,
  type FlyerData,
  type FlyerDesignData,
  type FlyerLayout,
  type FlyerTemplateId,
} from "@/lib/flyer-types"
import { exportFlyerPng, formatBytes } from "@/lib/flyer-export"
import type { FlyerArtSpec } from "@/lib/flyer-types"

type Step = "select" | "details" | "design" | "exporting" | "result"

const colorPresets = [
  "#ffffff", // White
  "#000000", // Black
  "#ef4444", // Red
  "#3b82f6", // Blue
  "#22c55e", // Green
  "#eab308", // Yellow
  "#a855f7", // Purple
  "#ec4899", // Pink
]

interface FlyerPreviewProps {
  templateId: FlyerTemplateId
  data: FlyerData
  design: FlyerDesignData
  interactive?: boolean
  className?: string
}

// Pré-visualização DOM. O arquivo exportado é desenhado por
// src/lib/flyer-render.ts (canvas), que reproduz este mesmo layout 3:4.
function FlyerPreview({
  templateId,
  data,
  design,
  interactive = false,
  className,
}: FlyerPreviewProps) {
  const bgImage =
    design.imageSource === "upload" && design.customImage
      ? design.customImage
      : design.imageSource === "stock" && design.stockImage
        ? design.stockImage
        : stockImageUrl(FLYER_STOCK_LIBRARY[FLYER_STOCK_LIBRARY.length - 1])

  const isClassic = design.layout === "classic"
  const isModern = design.layout === "modern"
  const isBold = design.layout === "bold"

  return (
    <div
      className={cn(
        "relative w-full aspect-[3/4] overflow-hidden shadow-2xl bg-black group transition-all duration-500",
        interactive ? "rounded-xl" : "rounded-none",
        className,
      )}
    >
      <div className="absolute inset-0 bg-black">
        <img
          src={bgImage}
          alt={
            design.imageSource === "upload"
              ? "Imagem enviada pela pessoa usuária"
              : "Ilustração de acervo Goplay"
          }
          width={FLYER_CANVAS_WIDTH}
          height={FLYER_CANVAS_HEIGHT}
          className={cn(
            "absolute inset-0 w-full h-full object-cover transition-transform duration-700",
            isBold ? "grayscale opacity-50 contrast-125" : "opacity-70",
          )}
        />
      </div>

      {isClassic && (
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
      )}

      {isModern && (
        <>
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
          <div
            className="absolute left-0 bottom-0 top-0 w-1/3 opacity-90 backdrop-blur-sm"
            style={{ backgroundColor: design.secondaryColor }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
        </>
      )}

      {isBold && (
        <div
          className="absolute inset-4 border-4 z-10"
          style={{ borderColor: design.primaryColor }}
        />
      )}

      <div
        className={cn(
          "absolute inset-0 p-6 flex flex-col text-white transition-all duration-500",
          isClassic ? "justify-between text-center" : "",
          isModern ? "justify-end text-left pl-8 pb-10" : "",
          isBold ? "justify-center items-center text-center" : "",
        )}
      >
        <div
          className={cn(
            "space-y-2",
            isClassic ? "mt-4" : "",
            isModern ? "absolute top-6 left-6" : "",
            isBold ? "absolute top-10" : "",
          )}
        >
          <Badge
            className="backdrop-blur-md border-0 uppercase tracking-widest text-[10px]"
            style={{
              backgroundColor: isModern ? "white" : "rgba(255,255,255,0.2)",
              color: isModern ? "black" : "white",
            }}
          >
            Goplay Apresenta
          </Badge>

          {!isModern && (
            <h2
              className="text-3xl font-black uppercase tracking-tighter leading-none drop-shadow-lg"
              style={{
                color: isBold ? design.secondaryColor : design.primaryColor,
              }}
            >
              {templateId === "event"
                ? data.title || "NOME DO EVENTO"
                : templateId === "fight"
                  ? "FIGHT NIGHT"
                  : "MATCH DAY"}
            </h2>
          )}
        </div>

        <div className="space-y-4 my-auto w-full">
          {templateId === "event" ? (
            <div className={cn("w-full", isModern ? "pl-2" : "px-4")}>
              {isModern && (
                <h2 className="text-4xl font-black uppercase tracking-tighter leading-none drop-shadow-lg mb-4 text-white">
                  {data.title || "NOME DO EVENTO"}
                </h2>
              )}
              <p
                className="text-2xl font-black uppercase opacity-90 leading-tight"
                style={{ color: design.secondaryColor }}
              >
                {data.category || "Categoria Livre"}
              </p>
            </div>
          ) : (
            <div
              className={cn(
                "flex gap-4 items-center",
                isModern ? "flex-col items-start" : "flex-col",
              )}
            >
              <div className="w-full">
                <h3
                  className={cn(
                    "font-bold uppercase truncate drop-shadow-md",
                    isBold ? "text-5xl" : "text-3xl",
                    isModern ? "text-4xl text-left" : "",
                  )}
                  style={{
                    color: isBold ? "white" : design.primaryColor,
                  }}
                >
                  {data.teamA || "TIME A"}
                </h3>
              </div>

              <div
                className={cn(
                  "flex items-center justify-center font-black italic",
                  isBold
                    ? "text-6xl text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-500"
                    : "h-10 w-10 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-sm",
                )}
                style={
                  isModern
                    ? {
                        color: design.secondaryColor,
                        background: "none",
                        padding: 0,
                        justifyContent: "flex-start",
                        border: "none",
                      }
                    : {}
                }
              >
                VS
              </div>

              <div className="w-full">
                <h3
                  className={cn(
                    "font-bold uppercase truncate drop-shadow-md",
                    isBold ? "text-5xl" : "text-3xl",
                    isModern ? "text-4xl text-left" : "",
                  )}
                  style={{
                    color: isBold ? "white" : design.primaryColor,
                  }}
                >
                  {data.teamB || "TIME B"}
                </h3>
              </div>
            </div>
          )}
        </div>

        <div
          className={cn(
            "space-y-3",
            isClassic ? "mb-4" : "",
            isModern ? "mb-0" : "",
            isBold ? "absolute bottom-10 w-full px-10" : "",
          )}
        >
          <div
            className={cn(
              "flex flex-col gap-2 text-sm font-medium backdrop-blur-md p-4 rounded-xl border border-white/10",
              isModern
                ? "bg-transparent border-none p-0 items-start"
                : "bg-black/40",
            )}
          >
            <div className="flex items-center gap-2">
              <Calendar
                className="h-4 w-4"
                style={{ color: design.secondaryColor }}
              />
              <span>{data.date || "Data do Evento"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock
                className="h-4 w-4"
                style={{ color: design.secondaryColor }}
              />
              <span>{data.time || "Horário"}</span>
            </div>
            <div className="flex items-center gap-2 text-left">
              <MapPin
                className="h-4 w-4 shrink-0"
                style={{ color: design.secondaryColor }}
              />
              <span className="truncate">{data.location || "Localização"}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-2 right-2 flex items-center gap-1 opacity-50">
        <span className="text-[8px] font-medium text-white">Goplay Design</span>
      </div>
    </div>
  )
}

export default function FlyerCreator() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<Step>("select")
  const [selectedTemplate, setSelectedTemplate] =
    useState<FlyerTemplateId>("matchup")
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
  })

  const [designData, setDesignData] = useState<FlyerDesignData>({
    layout: "classic",
    primaryColor: "#ffffff",
    secondaryColor: "#eab308",
    imageSource: "stock",
    customImage: null,
    stockImage: null,
    stockLabel: null,
  })

  const handleTemplateSelect = (id: string) => {
    setSelectedTemplate(id as FlyerTemplateId)
    const template = FLYER_TEMPLATES.find((t) => t.id === id)
    if (template) {
      setDesignData((prev) => ({
        ...prev,
        secondaryColor: template.defaultSecondary,
      }))
    }
    setStep("details")
  }

  const handleDetailsSubmit = () => {
    if (
      (selectedTemplate === "matchup" &&
        (!flyerData.teamA || !flyerData.teamB)) ||
      (selectedTemplate === "event" && !flyerData.title) ||
      !flyerData.date ||
      !flyerData.location
    ) {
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
    setDesignData((prev) => ({
      ...prev,
      imageSource: "stock",
      stockImage: stockImageUrl({ query, color }),
      stockLabel: label,
    }))
  }

  const buildSpec = (): FlyerArtSpec => ({
    templateId: selectedTemplate,
    layout: designData.layout,
    title: flyerData.title || "Nome do Evento",
    teamA: flyerData.teamA || "Time A",
    teamB: flyerData.teamB || "Time B",
    date: flyerData.date
      ? new Date(`${flyerData.date}T12:00:00`).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "",
    time: flyerData.time || "",
    location: flyerData.location || "",
    category: flyerData.category || "",
    primaryColor: designData.primaryColor,
    accentColor: designData.secondaryColor,
  })

  const backgroundSrc =
    designData.imageSource === "upload" && designData.customImage
      ? designData.customImage
      : designData.imageSource === "stock" && designData.stockImage
        ? designData.stockImage
        : stockImageUrl(FLYER_STOCK_LIBRARY[FLYER_STOCK_LIBRARY.length - 1])

  const handleDownload = async () => {
    if (exporting) return
    setExporting(true)
    setLastExport(null)
    try {
      const spec = buildSpec()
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
            if (step === "select") navigate(-1)
            else if (step === "exporting") return
            else if (step === "result") setStep("design")
            else if (step === "design") setStep("details")
            else setStep("select")
          }}
          className="rounded-full"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-bold">Criador de Flyers</h1>
      </div>

      <div className="p-4 max-w-4xl mx-auto w-full">
        {step === "select" && (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 max-w-md mx-auto">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold">Escolha um Modelo</h2>
              <p className="text-muted-foreground text-sm">
                Selecione o estilo ideal para promover o seu evento esportivo.
              </p>
            </div>

            <div className="grid gap-4">
              {FLYER_TEMPLATES.map((template) => {
                const Icon =
                  template.id === "matchup"
                    ? Trophy
                    : template.id === "event"
                      ? Bike
                      : Swords
                return (
                  <Card
                    key={template.id}
                    className="cursor-pointer hover:border-primary transition-all active:scale-[0.98] overflow-hidden group border-border/60"
                    onClick={() => handleTemplateSelect(template.id)}
                  >
                    <CardContent className="p-0 flex items-center gap-4 p-5">
                      <div className="h-12 w-12 rounded-full flex items-center justify-center shrink-0 shadow-md bg-primary">
                        <Icon className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                          {template.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {template.description}
                        </p>
                      </div>
                      <div className="text-muted-foreground group-hover:translate-x-1 transition-transform">
                        <ArrowLeft className="h-5 w-5 rotate-180" />
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

        {step === "details" && (
          <div className="space-y-6 animate-in slide-in-from-right-4 duration-500 max-w-md mx-auto">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Detalhes do Evento</h2>
              <p className="text-sm text-muted-foreground">
                Preencha as informações que aparecerão no flyer.
              </p>
            </div>

            <div className="space-y-4">
              {selectedTemplate === "event" && (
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
              )}

              {selectedTemplate !== "event" && (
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

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="flyer-date">Data</Label>
                  <Input
                    id="flyer-date"
                    type="date"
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
                    type="time"
                    value={flyerData.time}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, time: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="flyer-location">Local</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="flyer-location"
                    className="pl-9"
                    placeholder="Ex: Arena Central, Quadra 2"
                    value={flyerData.location}
                    onChange={(e) =>
                      setFlyerData({ ...flyerData, location: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <Button
              className="w-full h-12 text-lg font-bold shadow-lg mt-4 gap-2"
              onClick={handleDetailsSubmit}
            >
              Continuar
              <ArrowLeft className="h-5 w-5 rotate-180" />
            </Button>
          </div>
        )}

        {step === "design" && (
          <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-500">
            <div className="flex-1 order-1 md:order-2">
              <div className="sticky top-20 mx-auto max-w-sm">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-bold text-sm">Preview em Tempo Real</h3>
                  {designData.imageSource === "stock" && (
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <Library className="h-3 w-3" />
                      {designData.stockLabel || "Acervo Goplay"}
                    </Badge>
                  )}
                </div>
                <FlyerPreview
                  templateId={selectedTemplate}
                  data={flyerData}
                  design={designData}
                  interactive
                />
              </div>
            </div>

            <div className="w-full md:w-[400px] order-2 md:order-1 space-y-8 pb-10">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold">Personalizar</h2>
                <p className="text-sm text-muted-foreground">
                  Ajuste o visual do seu flyer.
                </p>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Layout</Label>
                <ToggleGroup
                  type="single"
                  value={designData.layout}
                  onValueChange={(val) =>
                    val &&
                    setDesignData({
                      ...designData,
                      layout: val as FlyerLayout,
                    })
                  }
                  className="justify-start gap-4"
                >
                  <ToggleGroupItem
                    value="classic"
                    className="h-20 w-24 flex flex-col gap-2 border-2 data-[state=on]:border-primary data-[state=on]:bg-primary/5"
                  >
                    <LayoutTemplate className="h-6 w-6" />
                    <span className="text-xs">Clássico</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="modern"
                    className="h-20 w-24 flex flex-col gap-2 border-2 data-[state=on]:border-primary data-[state=on]:bg-primary/5"
                  >
                    <MonitorPlay className="h-6 w-6" />
                    <span className="text-xs">Moderno</span>
                  </ToggleGroupItem>
                  <ToggleGroupItem
                    value="bold"
                    className="h-20 w-24 flex flex-col gap-2 border-2 data-[state=on]:border-primary data-[state=on]:bg-primary/5"
                  >
                    <Type className="h-6 w-6" />
                    <span className="text-xs">Bold</span>
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>

              <div className="space-y-4">
                <Label className="text-base">Cores do Tema</Label>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-normal text-muted-foreground">
                      Cor Primária (Textos)
                    </Label>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded-full border border-border"
                        style={{ backgroundColor: designData.primaryColor }}
                      ></div>
                      <span className="text-xs font-mono">
                        {designData.primaryColor}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`primary-${color}`}
                        type="button"
                        aria-label={`Escolher cor primária ${color}`}
                        className={cn(
                          "h-8 w-8 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                          designData.primaryColor === color
                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                            : "",
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setDesignData({ ...designData, primaryColor: color })
                        }
                      />
                    ))}
                    <div className="relative">
                      <input
                        type="color"
                        aria-label="Cor primária personalizada"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        value={designData.primaryColor}
                        onChange={(e) =>
                          setDesignData({
                            ...designData,
                            primaryColor: e.target.value,
                          })
                        }
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-full"
                        aria-label="Abrir seletor de cor primária"
                      >
                        <Palette className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-normal text-muted-foreground">
                      Cor Secundária (Detalhes)
                    </Label>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded-full border border-border"
                        style={{ backgroundColor: designData.secondaryColor }}
                      ></div>
                      <span className="text-xs font-mono">
                        {designData.secondaryColor}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {colorPresets.map((color) => (
                      <button
                        key={`secondary-${color}`}
                        type="button"
                        aria-label={`Escolher cor secundária ${color}`}
                        className={cn(
                          "h-8 w-8 rounded-full border border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                          designData.secondaryColor === color
                            ? "ring-2 ring-primary ring-offset-2 scale-110"
                            : "",
                        )}
                        style={{ backgroundColor: color }}
                        onClick={() =>
                          setDesignData({
                            ...designData,
                            secondaryColor: color,
                          })
                        }
                      />
                    ))}
                    <div className="relative">
                      <input
                        type="color"
                        aria-label="Cor secundária personalizada"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        value={designData.secondaryColor}
                        onChange={(e) =>
                          setDesignData({
                            ...designData,
                            secondaryColor: e.target.value,
                          })
                        }
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="rounded-full"
                        aria-label="Abrir seletor de cor secundária"
                      >
                        <Palette className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Imagem de Fundo</Label>
                <Tabs
                  value={designData.imageSource}
                  onValueChange={(val) =>
                    setDesignData({
                      ...designData,
                      imageSource: val as FlyerDesignData["imageSource"],
                    })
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
                      Upload Próprio
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="stock" className="mt-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Ilustrações do acervo Goplay, por modalidade. Escolha a
                      que combina com o seu evento.
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {FLYER_STOCK_LIBRARY.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() =>
                            handleStockPick(item.label, item.query, item.color)
                          }
                          className={cn(
                            "relative aspect-[3/4] rounded-lg overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                            designData.stockImage ===
                              stockImageUrl({
                                query: item.query,
                                color: item.color,
                              })
                              ? "border-primary"
                              : "border-transparent hover:border-muted-foreground/30",
                          )}
                          aria-label={item.label}
                        >
                          <img
                            src={stockImageUrl(
                              { query: item.query, color: item.color },
                              200,
                              267,
                            )}
                            alt={item.label}
                            width={200}
                            height={267}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                          {designData.stockImage ===
                            stockImageUrl({
                              query: item.query,
                              color: item.color,
                            }) && (
                            <div className="absolute inset-0 flex items-center justify-center bg-primary/30">
                              <Check className="h-5 w-5 text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                    {designData.imageSource === "stock" &&
                      designData.stockLabel && (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-[10px]"
                        >
                          <Library className="h-3 w-3" />
                          {designData.stockLabel} — ilustração de acervo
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
                                setDesignData({
                                  ...designData,
                                  customImage: null,
                                  imageSource: "stock",
                                })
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
                            if (e.key === "Enter" || e.key === " ")
                              fileInputRef.current?.click()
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
                            JPG ou PNG (Max 5MB)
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

        {step === "exporting" && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-8 animate-in zoom-in duration-500">
            <div className="relative">
              <div className="h-24 w-24 rounded-full border-4 border-muted flex items-center justify-center bg-secondary/30">
                <ImageIcon className="h-10 w-10 text-muted-foreground/20" />
              </div>
              <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin duration-1000" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold">Gerando seu PNG...</h3>
              <p className="text-muted-foreground max-w-[220px] mx-auto">
                Montando a arte em alta resolução (1080×1440).
              </p>
            </div>
          </div>
        )}

        {step === "result" && (
          <div className="space-y-6 animate-in slide-in-from-bottom-8 duration-500 pb-10 max-w-md mx-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Seu Flyer</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep("design")}
              >
                Editar Design
              </Button>
            </div>

            <div className="mx-auto w-full">
              <FlyerPreview
                templateId={selectedTemplate}
                data={flyerData}
                design={designData}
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
              gerado no seu aparelho a partir do que você vê no preview.
            </p>
          </div>
        )}
      </div>

      <ShareDialog open={showShare} onOpenChange={setShowShare} />
    </div>
  )
}
