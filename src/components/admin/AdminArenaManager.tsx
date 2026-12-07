import { useState, useEffect, useRef, useCallback } from "react"
import {
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Star,
  Upload,
  Radio,
  Rss,
  Calendar,
  Eye,
  AlertCircle,
  Activity,
  Trophy,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { AdminArenaIngestionTab } from "./AdminArenaIngestionTab"
import { NewsArticleImage } from "@/components/arena/NewsArticleImage"
import { AdminArenaCompetitions } from "./AdminArenaCompetitions"
import { OrganizerAdminTab } from "./OrganizerAdminTab"
import { OpportunityAdminTab } from "./OpportunityAdminTab"
import MatchModerationAdminTab from "./MatchModerationAdminTab"
import { UsersRound, Target, Handshake } from "lucide-react"
import {
  arenaService,
  ARENA_CATEGORIES,
  ARENA_SPORTS,
  ARENA_STATUSES,
  ARENA_SOURCE_TYPES,
  type NewsArticle,
  type NewsSource,
  type NewsArticleInput,
  type NewsSourceInput,
  type NewsArticleStatus,
  type NewsSourceType,
  type NewsCategory,
  type NewsSport,
} from "@/services/arena"

export function AdminArenaManager() {
  const { toast } = useToast()
  const [activeTab, setActiveTab] =
    useState<"articles" | "sources" | "ingestion" | "competitions" | "organizers" | "opportunities" | "match">(
      "articles",
    )
  const [loading, setLoading] = useState(true)

  // Artigos
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [articleSearch, setArticleSearch] = useState("")
  const [articleFilterStatus, setArticleFilterStatus] = useState<string>("all")
  const [articleFilterCategory, setArticleFilterCategory] =
    useState<string>("all")

  // Modal Artigo
  const [articleModalOpen, setArticleModalOpen] = useState(false)
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null)
  const [articleForm, setArticleForm] = useState<NewsArticleInput>({
    title: "",
    summary: "",
    content: "",
    image_url: "",
    category: "Geral",
    sport: "Futebol",
    source_name: "",
    source_url: "",
    author: "Redação Arena Go",
    broadcaster: "",
    event_date: "",
    event_time: "",
    status: "draft",
    is_featured: false,
  })
  const [savingArticle, setSavingArticle] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Confirmação delete artigo
  const [deleteArticleId, setDeleteArticleId] = useState<string | null>(null)

  // Fontes
  const [sources, setSources] = useState<NewsSource[]>([])
  const [sourceModalOpen, setSourceModalOpen] = useState(false)
  const [editingSource, setEditingSource] = useState<NewsSource | null>(null)
  const [sourceForm, setSourceForm] = useState<NewsSourceInput>({
    name: "",
    source_type: "manual",
    feed_url: "",
    sport_categories: [],
    is_active: true,
    auto_publish: true,
  })
  const [savingSource, setSavingSource] = useState(false)
  const [deleteSourceId, setDeleteSourceId] = useState<string | null>(null)

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [artsRes, srcsRes] = await Promise.all([
      arenaService.adminListArticles(),
      arenaService.adminListSources(),
    ])
    if (artsRes.error) {
      toast({
        title: "Erro ao carregar notícias",
        description: artsRes.error,
        variant: "destructive",
      })
    } else {
      setArticles(artsRes.data)
    }

    if (srcsRes.error) {
      toast({
        title: "Erro ao carregar fontes",
        description: srcsRes.error,
        variant: "destructive",
      })
    } else {
      setSources(srcsRes.data)
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // --------------------------------------------------------------------------
  // Ações de Artigos
  // --------------------------------------------------------------------------
  const openNewArticleModal = () => {
    setEditingArticle(null)
    setArticleForm({
      title: "",
      summary: "",
      content: "",
      image_url: "",
      category: "Geral",
      sport: "Futebol",
      source_name: "",
      source_url: "",
      author: "Redação Arena Go",
      broadcaster: "",
      event_date: "",
      event_time: "",
      status: "draft",
      is_featured: false,
    })
    setArticleModalOpen(true)
  }

  const openEditArticleModal = (art: NewsArticle) => {
    setEditingArticle(art)
    setArticleForm({
      title: art.title,
      summary: art.summary,
      content: art.content || "",
      image_url: art.image_url || "",
      category: art.category as NewsCategory,
      sport: art.sport as NewsSport,
      source_name: art.source_name,
      source_url: art.source_url || "",
      author: art.author || "Redação Arena Go",
      broadcaster: art.broadcaster || "",
      event_date: art.event_date || "",
      event_time: art.event_time || "",
      status: art.status,
      is_featured: art.is_featured,
      published_at: art.published_at || undefined,
    })
    setArticleModalOpen(true)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    const { url, error } = await arenaService.adminUploadArticleImage(file)
    setUploadingImage(false)

    if (error || !url) {
      toast({
        title: "Erro no upload da imagem",
        description: error || "Falha ao enviar imagem",
        variant: "destructive",
      })
      return
    }

    setArticleForm((prev) => ({ ...prev, image_url: url }))
    toast({
      title: "Imagem enviada com sucesso",
      description: "URL da imagem atualizada no formulário.",
    })
  }

  const handleSaveArticle = async (asPublished?: boolean) => {
    if (!articleForm.title.trim()) {
      toast({
        title: "Título obrigatório",
        description: "Informe o título da matéria.",
        variant: "destructive",
      })
      return
    }
    if (!articleForm.summary.trim()) {
      toast({
        title: "Resumo obrigatório",
        description: "Informe um resumo/lead para a matéria.",
        variant: "destructive",
      })
      return
    }
    if (!articleForm.source_name.trim()) {
      toast({
        title: "Crédito da fonte obrigatório",
        description:
          "Direitos autorais: identifique a fonte da notícia (ex: 'Globo Esporte', 'ESPN', 'Redação Goplay').",
        variant: "destructive",
      })
      return
    }

    const payload: NewsArticleInput = {
      ...articleForm,
      status:
        asPublished !== undefined
          ? asPublished
            ? "published"
            : "draft"
          : articleForm.status,
    }

    setSavingArticle(true)
    if (editingArticle) {
      const { data, error } = await arenaService.adminUpdateArticle(
        editingArticle.id,
        payload,
      )
      setSavingArticle(false)
      if (error || !data) {
        toast({
          title: "Erro ao atualizar notícia",
          description: error || "Não foi possível salvar.",
          variant: "destructive",
        })
        return
      }
      toast({
        title: "Notícia atualizada",
        description: `Status: ${
          data.status === "published" ? "Publicada" : "Rascunho"
        }`,
      })
    } else {
      const { data, error } = await arenaService.adminCreateArticle(payload)
      setSavingArticle(false)
      if (error || !data) {
        toast({
          title: "Erro ao criar notícia",
          description: error || "Não foi possível cadastrar.",
          variant: "destructive",
        })
        return
      }
      toast({
        title: "Notícia cadastrada",
        description: `Status: ${
          data.status === "published" ? "Publicada" : "Rascunho"
        }`,
      })
    }

    setArticleModalOpen(false)
    loadAll()
  }

  const handleTogglePublish = async (art: NewsArticle) => {
    const nextStatus: NewsArticleStatus =
      art.status === "published" ? "draft" : "published"
    const { error } = await arenaService.adminSetArticleStatus(
      art.id,
      nextStatus,
    )
    if (error) {
      toast({
        title: "Erro ao alterar status",
        description: error,
        variant: "destructive",
      })
      return
    }
    toast({
      title:
        nextStatus === "published"
          ? "Notícia publicada!"
          : "Notícia despublicada (Rascunho)",
      description:
        nextStatus === "published"
          ? "Visível publicamente na Arena Go."
          : "Removida da visualização pública.",
    })
    loadAll()
  }

  const handleToggleFeatured = async (art: NewsArticle) => {
    const { error } = await arenaService.adminToggleFeatured(
      art.id,
      art.is_featured,
    )
    if (error) {
      toast({
        title: "Erro ao alterar destaque",
        description: error,
        variant: "destructive",
      })
      return
    }
    toast({
      title: !art.is_featured ? "Matéria destacada" : "Destaque removido",
    })
    loadAll()
  }

  const handleDeleteArticle = async () => {
    if (!deleteArticleId) return
    const { error } = await arenaService.adminDeleteArticle(deleteArticleId)
    if (error) {
      toast({
        title: "Erro ao excluir",
        description: error,
        variant: "destructive",
      })
    } else {
      toast({ title: "Notícia excluída com sucesso" })
    }
    setDeleteArticleId(null)
    loadAll()
  }

  // --------------------------------------------------------------------------
  // Ações de Fontes
  // --------------------------------------------------------------------------
  const openNewSourceModal = () => {
    setEditingSource(null)
    setSourceForm({
      name: "",
      source_type: "manual",
      feed_url: "",
      sport_categories: [],
      is_active: true,
    })
    setSourceModalOpen(true)
  }

  const openEditSourceModal = (src: NewsSource) => {
    setEditingSource(src)
    setSourceForm({
      name: src.name,
      source_type: src.source_type,
      feed_url: src.feed_url || "",
      sport_categories: src.sport_categories || [],
      is_active: src.is_active,
      auto_publish: src.auto_publish ?? true,
    })
    setSourceModalOpen(true)
  }

  const handleSaveSource = async () => {
    if (!sourceForm.name.trim()) {
      toast({
        title: "Nome da fonte obrigatório",
        variant: "destructive",
      })
      return
    }

    setSavingSource(true)
    if (editingSource) {
      const { data, error } = await arenaService.adminUpdateSource(
        editingSource.id,
        sourceForm,
      )
      setSavingSource(false)
      if (error || !data) {
        toast({
          title: "Erro ao atualizar fonte",
          description: error || "Falha ao salvar",
          variant: "destructive",
        })
        return
      }
      toast({ title: "Fonte atualizada com sucesso" })
    } else {
      const { data, error } = await arenaService.adminCreateSource(sourceForm)
      setSavingSource(false)
      if (error || !data) {
        toast({
          title: "Erro ao cadastrar fonte",
          description: error || "Falha ao salvar",
          variant: "destructive",
        })
        return
      }
      toast({ title: "Fonte cadastrada com sucesso" })
    }

    setSourceModalOpen(false)
    loadAll()
  }

  const handleToggleSourceActive = async (src: NewsSource) => {
    const { error } = await arenaService.adminToggleSourceActive(
      src.id,
      src.is_active,
    )
    if (error) {
      toast({
        title: "Erro ao alterar fonte",
        description: error,
        variant: "destructive",
      })
      return
    }
    toast({
      title: !src.is_active ? "Fonte ativada" : "Fonte desativada",
    })
    loadAll()
  }

  const handleToggleSourceAutoPublish = async (src: NewsSource) => {
    const { error } = await arenaService.adminToggleSourceAutoPublish(
      src.id,
      src.auto_publish,
    )
    if (error) {
      toast({
        title: "Erro ao alterar publicação automática",
        description: error,
        variant: "destructive",
      })
      return
    }
    toast({
      title: !src.auto_publish
        ? "Publicação automática ativada"
        : "Publicação automática desativada (ficam como rascunho)",
    })
    loadAll()
  }
  const handleDeleteSource = async () => {
    if (!deleteSourceId) return
    const { error } = await arenaService.adminDeleteSource(deleteSourceId)
    if (error) {
      toast({
        title: "Erro ao excluir fonte",
        description: error,
        variant: "destructive",
      })
    } else {
      toast({ title: "Fonte removida" })
    }
    setDeleteSourceId(null)
    loadAll()
  }

  // Filtragem local de artigos
  const filteredArticles = articles.filter((art) => {
    if (articleFilterStatus !== "all" && art.status !== articleFilterStatus)
      return false
    if (
      articleFilterCategory !== "all" &&
      art.category !== articleFilterCategory
    )
      return false
    if (articleSearch.trim()) {
      const q = articleSearch.toLowerCase()
      return (
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.source_name.toLowerCase().includes(q) ||
        art.sport.toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header com métricas e botão de criar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-background">
        <div>
          <div className="flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Painel Editorial Arena Go</h2>
            <Badge variant="outline" className="border-primary/40 text-primary">
              Portal Oficial
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Gestão editorial de notícias esportivas, direitos autorais,
            destaques e fontes agregadas.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={loadAll}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <Button
            size="sm"
            onClick={openNewArticleModal}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="w-4 h-4" />
            Nova Notícia
          </Button>
        </div>
      </div>

      {/* Tabs: Notícias / Fontes */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(
            v as "articles" | "sources" | "ingestion" | "competitions" | "organizers" | "opportunities" | "match",
          )
        }
      >
        <TabsList className="grid grid-cols-7 max-w-4xl">
          <TabsTrigger value="articles" className="gap-2">
            <Newspaper className="w-4 h-4" />
            Notícias ({articles.length})
          </TabsTrigger>
          <TabsTrigger value="sources" className="gap-2">
            <Rss className="w-4 h-4" />
            Fontes & RSS ({sources.length})
          </TabsTrigger>
          <TabsTrigger
            value="ingestion"
            className="gap-2 text-primary font-semibold"
          >
            <Activity className="w-4 h-4" />
            Ingestão Automática
          </TabsTrigger>
          <TabsTrigger value="competitions" className="gap-2">
            <Trophy className="w-4 h-4" />
            Competições
          </TabsTrigger>
          <TabsTrigger value="organizers" className="gap-2">
            <UsersRound className="w-4 h-4" />
            Organizadores
          </TabsTrigger>
          <TabsTrigger value="opportunities" className="gap-2">
            <Target className="w-4 h-4" />
            Oportunidades
          </TabsTrigger>
          <TabsTrigger value="match" className="gap-2">
            <Handshake className="w-4 h-4" />
            Match
          </TabsTrigger>
        </TabsList>

        {/* ================================================================== */}
        {/* ABA ARTIGOS */}
        {/* ================================================================== */}
        <TabsContent value="articles" className="space-y-4 mt-4">
          {/* Barra de Filtros */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por título, resumo, fonte..."
                value={articleSearch}
                onChange={(e) => setArticleSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={articleFilterStatus}
              onValueChange={setArticleFilterStatus}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="published">Publicados</SelectItem>
                <SelectItem value="draft">Rascunhos</SelectItem>
                <SelectItem value="archived">Arquivados</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={articleFilterCategory}
              onValueChange={setArticleFilterCategory}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filtrar por Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Categorias</SelectItem>
                {ARENA_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Lista de Artigos */}
          {loading ? (
            <div className="p-12 text-center text-muted-foreground flex items-center justify-center gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-primary" />
              Carregando catálogo editorial...
            </div>
          ) : filteredArticles.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-10 text-center space-y-3">
                <Newspaper className="w-12 h-12 mx-auto text-muted-foreground/40" />
                <h3 className="font-semibold text-lg">
                  Nenhuma notícia encontrada
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {articles.length === 0
                    ? "O portal ainda não possui matérias cadastradas. Clique em 'Nova Notícia' para começar."
                    : "Nenhuma matéria corresponde aos filtros aplicados."}
                </p>
                {articles.length === 0 && (
                  <Button onClick={openNewArticleModal} className="gap-2 mt-2">
                    <Plus className="w-4 h-4" />
                    Criar primeira notícia
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredArticles.map((art) => (
                <Card
                  key={art.id}
                  className={`border transition-all hover:border-primary/40 ${
                    art.status === "published"
                      ? "border-emerald-500/20 bg-emerald-500/5"
                      : "border-muted bg-card"
                  }`}
                >
                  <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <NewsArticleImage
                        imageUrl={art.image_url}
                        alt={art.title}
                        className="w-16 h-16 rounded-lg border shrink-0 bg-muted"
                        fallback={
                          <div className="w-16 h-16 rounded-lg border bg-muted/60 flex items-center justify-center shrink-0 text-muted-foreground">
                            <Newspaper className="w-6 h-6" />
                          </div>
                        }
                      />

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge
                            variant={
                              art.status === "published"
                                ? "default"
                                : "secondary"
                            }
                            className={
                              art.status === "published"
                                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                                : ""
                            }
                          >
                            {art.status === "published"
                              ? "Publicado"
                              : "Rascunho"}
                          </Badge>
                          <Badge variant="outline">{art.category}</Badge>
                          <Badge
                            variant="outline"
                            className="border-primary/30 text-primary"
                          >
                            {art.sport}
                          </Badge>
                          {art.is_featured && (
                            <Badge className="bg-amber-500/20 text-amber-500 border-amber-500/30 gap-1">
                              <Star className="w-3 h-3 fill-amber-500" />
                              Destaque
                            </Badge>
                          )}
                        </div>

                        <h4 className="font-semibold text-base line-clamp-1">
                          {art.title}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {art.summary}
                        </p>

                        <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 flex-wrap">
                          <span>
                            Fonte:{" "}
                            <strong className="text-foreground">
                              {art.source_name}
                            </strong>
                          </span>
                          {art.broadcaster && (
                            <span>
                              Transmissão: <strong>{art.broadcaster}</strong>
                            </span>
                          )}
                          {art.published_at && (
                            <span>
                              Publicado em:{" "}
                              {new Date(art.published_at).toLocaleDateString(
                                "pt-BR",
                                {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </span>
                          )}
                          {art.source_url && (
                            <a
                              href={art.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline inline-flex items-center gap-1"
                            >
                              Link original <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ações */}
                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      <Button
                        size="sm"
                        variant={art.is_featured ? "default" : "outline"}
                        onClick={() => handleToggleFeatured(art)}
                        className={`gap-1 ${
                          art.is_featured
                            ? "bg-amber-500 hover:bg-amber-600 text-white"
                            : ""
                        }`}
                        title="Alternar destaque"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            art.is_featured ? "fill-white" : ""
                          }`}
                        />
                        <span className="hidden sm:inline">
                          {art.is_featured ? "Destaque" : "Destacar"}
                        </span>
                      </Button>

                      <Button
                        size="sm"
                        variant={
                          art.status === "published" ? "outline" : "default"
                        }
                        onClick={() => handleTogglePublish(art)}
                        className={`gap-1 ${
                          art.status === "published"
                            ? "hover:bg-amber-500/10 hover:text-amber-500"
                            : "bg-emerald-600 hover:bg-emerald-700 text-white"
                        }`}
                      >
                        {art.status === "published" ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              Despublicar
                            </span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Publicar</span>
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditArticleModal(art)}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteArticleId(art.id)}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA FONTES & RSS */}
        {/* ================================================================== */}
        <TabsContent value="sources" className="space-y-4 mt-4">
          <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/30">
            <div>
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Rss className="w-4 h-4 text-primary" />
                Fontes Agregadas & Preparação RSS
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Fontes de credenciamento e feeds configurados para ingestão
                (status draft por padrão).
              </p>
            </div>
            <Button size="sm" onClick={openNewSourceModal} className="gap-2">
              <Plus className="w-4 h-4" />
              Adicionar Fonte
            </Button>
          </div>

          {sources.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center space-y-2">
                <Rss className="w-10 h-10 mx-auto text-muted-foreground/40" />
                <p className="text-sm font-medium">Nenhuma fonte cadastrada</p>
                <p className="text-xs text-muted-foreground">
                  Cadastre fontes para gerenciar parceiros editoriais ou feeds
                  RSS futuros.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sources.map((src) => (
                <Card key={src.id} className="border">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={src.is_active ? "default" : "secondary"}
                          className={src.is_active ? "bg-emerald-600" : ""}
                        >
                          {src.is_active ? "Ativa" : "Inativa"}
                        </Badge>
                        <Badge
                          variant={src.auto_publish ? "outline" : "secondary"}
                          className={`text-[10px] ${
                            src.auto_publish
                              ? "border-emerald-500/40 text-emerald-500"
                              : "text-amber-500"
                          }`}
                        >
                          {src.auto_publish
                            ? "Auto-Publica"
                            : "Rascunho p/ Revisão"}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleSourceAutoPublish(src)}
                          className="text-xs text-muted-foreground"
                          title="Alternar publicação direta ou rascunho"
                        >
                          {src.auto_publish
                            ? "Tornar Rascunho"
                            : "Auto-Publicar"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleSourceActive(src)}
                          className="text-xs"
                        >
                          {src.is_active ? "Desativar" : "Ativar"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditSourceModal(src)}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteSourceId(src.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    <h4 className="font-semibold text-base">{src.name}</h4>
                    {src.feed_url ? (
                      <p className="text-xs font-mono text-muted-foreground break-all">
                        {src.feed_url}
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Fonte manual / sem URL de feed
                      </p>
                    )}

                    {src.sport_categories &&
                      src.sport_categories.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pt-1">
                          {src.sport_categories.map((c) => (
                            <Badge
                              key={c}
                              variant="secondary"
                              className="text-[10px]"
                            >
                              {c}
                            </Badge>
                          ))}
                        </div>
                      )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA INGESTÃO AUTOMÁTICA */}
        {/* ================================================================== */}
        <TabsContent value="ingestion" className="mt-4">
          <AdminArenaIngestionTab onIngestionComplete={loadAll} />
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA COMPETIÇÕES AMADORAS */}
        {/* ================================================================== */}
        <TabsContent value="competitions" className="mt-4">
          <AdminArenaCompetitions />
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA ORGANIZADORES (Fase 1 — Arena Go 3.9) */}
        {/* ================================================================== */}
        <TabsContent value="organizers" className="mt-4">
          <OrganizerAdminTab />
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA OPORTUNIDADES (Fase C1 — Central de Oportunidades) */}
        {/* ================================================================== */}
        <TabsContent value="opportunities" className="mt-4">
          <OpportunityAdminTab />
        </TabsContent>

        {/* ================================================================== */}
        {/* ABA MATCH (Onda 1 — moderação do Goplay Match Esportivo)           */}
        {/* ================================================================== */}
        <TabsContent value="match" className="mt-4">
          <MatchModerationAdminTab />
        </TabsContent>
      </Tabs>

      {/* ================================================================== */}
      {/* MODAL: CRIAR / EDITAR NOTÍCIA */}
      {/* ================================================================== */}
      <Dialog open={articleModalOpen} onOpenChange={setArticleModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingArticle ? "Editar Notícia" : "Nova Notícia Editorial"}
            </DialogTitle>
            <DialogDescription>
              Campos marcados respeitam direitos autorais (título, resumo,
              crédito da fonte e link original).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Título */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Título da Matéria *
              </label>
              <Input
                placeholder="Ex: Definidos os confrontos das quartas da Copa Goplay"
                value={articleForm.title}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, title: e.target.value })
                }
              />
            </div>

            {/* Resumo */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Resumo / Lead curto * (direitos autorais: não copiar texto
                integral)
              </label>
              <Textarea
                placeholder="Síntese da notícia em 2 a 3 frases..."
                rows={3}
                value={articleForm.summary}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, summary: e.target.value })
                }
              />
            </div>

            {/* Categoria e Modalidade */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Categoria *
                </label>
                <Select
                  value={articleForm.category}
                  onValueChange={(val) =>
                    setArticleForm({
                      ...articleForm,
                      category: val as NewsCategory,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ARENA_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Modalidade Esportiva *
                </label>
                <Select
                  value={articleForm.sport}
                  onValueChange={(val) =>
                    setArticleForm({ ...articleForm, sport: val as NewsSport })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ARENA_SPORTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Crédito da Fonte e Link Original */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg border border-primary/20 bg-primary/5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  Crédito da Fonte * (obrigatório)
                </label>
                <Input
                  placeholder="Ex: Globo Esporte, ESPN, Redação Goplay"
                  value={articleForm.source_name}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      source_name: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1">
                  Link Original da Matéria
                </label>
                <Input
                  placeholder="https://globoesporte.globo.com/..."
                  value={articleForm.source_url || ""}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      source_url: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            {/* Emissora / Onde Assistir (opcional) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Emissora / Onde Assistir
                </label>
                <Input
                  placeholder="Ex: SporTV, CazéTV, Prime"
                  value={articleForm.broadcaster || ""}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      broadcaster: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Data do Evento (se aplicável)
                </label>
                <Input
                  type="date"
                  value={articleForm.event_date || ""}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      event_date: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Horário
                </label>
                <Input
                  placeholder="Ex: 21:30"
                  value={articleForm.event_time || ""}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      event_time: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            {/* Imagem (Upload e URL) */}
            <div className="space-y-2 p-3 rounded-lg border bg-muted/20">
              <label className="text-xs font-medium text-muted-foreground">
                Imagem da Matéria (créditos conscientemente inseridos pelo
                admin)
              </label>

              <div className="flex items-center gap-2">
                <Input
                  placeholder="https://... (ou envie uma imagem pelo botão ao lado)"
                  value={articleForm.image_url || ""}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      image_url: e.target.value,
                    })
                  }
                  className="flex-1"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-2 shrink-0"
                >
                  <Upload
                    className={`w-4 h-4 ${
                      uploadingImage ? "animate-spin" : ""
                    }`}
                  />
                  {uploadingImage ? "Enviando..." : "Upload"}
                </Button>
              </div>

              {articleForm.image_url && (
                <div className="relative mt-2 rounded-lg overflow-hidden border max-h-40 bg-muted">
                  <img
                    src={articleForm.image_url}
                    alt="Preview da matéria"
                    className="w-full h-40 object-cover"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setArticleForm({ ...articleForm, image_url: "" })
                    }
                    className="absolute top-2 right-2 h-7 px-2 text-xs"
                  >
                    Remover
                  </Button>
                </div>
              )}
            </div>

            {/* Conteúdo completo (opcional) */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Conteúdo Editorial Adicional (opcional, para visualização
                interna)
              </label>
              <Textarea
                placeholder="Análise própria da redação Goplay..."
                rows={4}
                value={articleForm.content || ""}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, content: e.target.value })
                }
              />
            </div>

            {/* Status e Destaque */}
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/40">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                <input
                  type="checkbox"
                  checked={articleForm.is_featured}
                  onChange={(e) =>
                    setArticleForm({
                      ...articleForm,
                      is_featured: e.target.checked,
                    })
                  }
                  className="rounded border-muted text-primary focus:ring-primary"
                />
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                Destacar no topo da Arena Go
              </label>

              <Badge variant="outline">
                Status Atual:{" "}
                <strong className="ml-1 uppercase text-xs">
                  {articleForm.status === "published"
                    ? "Publicado"
                    : "Rascunho"}
                </strong>
              </Badge>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setArticleModalOpen(false)}
              disabled={savingArticle}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleSaveArticle(false)}
              disabled={savingArticle}
            >
              Salvar como Rascunho
            </Button>
            <Button
              type="button"
              onClick={() => handleSaveArticle(true)}
              disabled={savingArticle}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {savingArticle ? "Salvando..." : "Publicar Agora"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================== */}
      {/* MODAL: CRIAR / EDITAR FONTE */}
      {/* ================================================================== */}
      <Dialog open={sourceModalOpen} onOpenChange={setSourceModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSource ? "Editar Fonte" : "Adicionar Fonte Editorial"}
            </DialogTitle>
            <DialogDescription>
              Configuração da fonte e preparação para ingestão futura.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Nome da Fonte *
              </label>
              <Input
                placeholder="Ex: ESPN Brasil, CazéTV, GE"
                value={sourceForm.name}
                onChange={(e) =>
                  setSourceForm({ ...sourceForm, name: e.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Tipo de Fonte
              </label>
              <Select
                value={sourceForm.source_type}
                onValueChange={(val) =>
                  setSourceForm({
                    ...sourceForm,
                    source_type: val as NewsSourceType,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ARENA_SOURCE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                URL do Feed RSS / API (opcional para fontes manuais)
              </label>
              <Input
                placeholder="https://.../feed.xml"
                value={sourceForm.feed_url || ""}
                onChange={(e) =>
                  setSourceForm({ ...sourceForm, feed_url: e.target.value })
                }
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="sourceActiveCheckbox"
                checked={sourceForm.is_active}
                onChange={(e) =>
                  setSourceForm({ ...sourceForm, is_active: e.target.checked })
                }
                className="rounded border-muted text-primary focus:ring-primary"
              />
              <label
                htmlFor="sourceActiveCheckbox"
                className="text-sm font-medium cursor-pointer"
              >
                Fonte ativa no catálogo
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSourceModalOpen(false)}
              disabled={savingSource}
            >
              Cancelar
            </Button>
            <Button onClick={handleSaveSource} disabled={savingSource}>
              {savingSource ? "Salvando..." : "Salvar Fonte"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão de artigo */}
      <Dialog
        open={Boolean(deleteArticleId)}
        onOpenChange={() => setDeleteArticleId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Notícia</DialogTitle>
            <DialogDescription>
              Esta ação removerá a notícia do banco de dados definitivamente.
              Tem certeza?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteArticleId(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteArticle}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão de fonte */}
      <Dialog
        open={Boolean(deleteSourceId)}
        onOpenChange={() => setDeleteSourceId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Fonte</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja remover esta fonte? As notícias existentes
              que usam esta fonte não serão excluídas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteSourceId(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteSource}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
