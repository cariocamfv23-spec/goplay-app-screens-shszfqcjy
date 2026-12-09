// GOPLAY FOOD SPORT — F3: seção admin de moderação editorial.
// Acrescenta a área FOOD SPORT ao painel administrativo EXISTENTE,
// sem substituir nem alterar as funções da Arena Go (que tem suas próprias
// abas de ingestão e moderação). Usa os RPCs food_editorial_admin_list e
// food_editorial_review, seguindo o padrão OpportunityAdminTab.
// Convenções: interfaces nomeadas multilinha — formatter-proof (0.0.1349).

import { useCallback, useEffect, useState } from "react"
import {
  Newspaper,
  ExternalLink,
  Check,
  X,
  Archive,
  Loader2,
  RefreshCw,
  ArchiveRestore,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  FOOD_EDITORIAL_CATEGORIES,
  FOOD_EDITORIAL_STATUSES,
} from "@/services/food-editorial"

interface FoodAdminItem {
  id: string
  title: string
  summary: string | null
  source_name: string | null
  source_url: string | null
  author: string | null
  published_at: string | null
  food_categories: string[] | null
  food_editorial_type: string | null
  food_relevance: string | null
  food_sports: string[] | null
  status: string | null
  created_at: string | null
}

interface RawAdminRow {
  id?: unknown
  title?: unknown
  summary?: unknown
  source_name?: unknown
  source_url?: unknown
  author?: unknown
  published_at?: unknown
  food_categories?: unknown
  food_editorial_type?: unknown
  food_relevance?: unknown
  food_sports?: unknown
  status?: unknown
  created_at?: unknown
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.length > 0 ? v : fallback
}

function strArr(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === "string")
}

function fmtDate(v: unknown): string {
  const s = str(v)
  if (s === "") return "—"
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return "—"
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d)
}

interface AdminListResponse {
  items: FoodAdminItem[]
  has_more: boolean
}

async function loadAdminPage(status: string): Promise<AdminListResponse> {
  const { supabase } = await import("@/lib/supabase/client")
  const { data, error } = await supabase.rpc("food_editorial_admin_list", {
    p_status: status === "Todos" ? null : status,
    p_offset: 0,
    p_limit: 50,
  })
  if (error) throw new Error(error.message)
  const payload = (data ?? {}) as Partial<AdminListResponse>
  const rows = Array.isArray(payload.items)
    ? payload.items as RawAdminRow[]
    : []
  return {
    items: rows.map((r) => ({
      id: str(r.id),
      title: str(r.title, "Sem título"),
      summary: typeof r.summary === "string" ? r.summary : null,
      source_name: typeof r.source_name === "string" ? r.source_name : null,
      source_url: typeof r.source_url === "string" ? r.source_url : null,
      author: typeof r.author === "string" ? r.author : null,
      published_at: typeof r.published_at === "string" ? r.published_at : null,
      food_categories: strArr(r.food_categories),
      food_editorial_type:
        typeof r.food_editorial_type === "string"
          ? r.food_editorial_type
          : null,
      food_relevance:
        typeof r.food_relevance === "string" ? r.food_relevance : null,
      food_sports: strArr(r.food_sports),
      status: typeof r.status === "string" ? r.status : null,
      created_at: typeof r.created_at === "string" ? r.created_at : null,
    })),
    has_more: payload.has_more === true,
  }
}

export function FoodEditorialAdminSection() {
  const { toast } = useToast()
  const [items, setItems] = useState<FoodAdminItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState("Todos")
  const [search, setSearch] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState("")
  const [editSummary, setEditSummary] = useState("")
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const page = await loadAdminPage(statusFilter)
      setItems(page.items)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Falha ao carregar a moderação."
      setError(message)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  const visiveis = items.filter((item) => {
    if (search.trim() === "") return true
    const needle = search.trim().toLowerCase()
    return (
      item.title.toLowerCase().includes(needle) ||
      (item.source_name ?? "").toLowerCase().includes(needle) ||
      (item.author ?? "").toLowerCase().includes(needle)
    )
  })

  const review = useCallback(
    async (
      item: FoodAdminItem,
      decision: "aprovar_publicar" | "rejeitar" | "arquivar" | "editar",
      nextTitle?: string,
      nextSummary?: string,
    ) => {
      setBusyId(item.id)
      try {
        const { supabase } = await import("@/lib/supabase/client")
        const { error: rpcError } = await supabase.rpc(
          "food_editorial_review",
          {
            p_article_id: item.id,
            p_decision: decision,
            p_title: nextTitle ?? null,
            p_summary: nextSummary ?? null,
          },
        )
        if (rpcError) throw new Error(rpcError.message)
        toast({
          title: "Editorial FOOD SPORT",
          description:
            decision === "aprovar_publicar"
              ? "Conteúdo aprovado e publicado."
              : decision === "rejeitar"
                ? "Conteúdo rejeitado."
                : decision === "arquivar"
                  ? "Conteúdo arquivado."
                  : "Título e resumo editoriais atualizados.",
        })
        setExpandedId(null)
        await load()
      } catch (err) {
        toast({
          title: "Erro na moderação",
          description:
            err instanceof Error
              ? err.message
              : "Não foi possível registrar a revisão.",
          variant: "destructive",
        })
      } finally {
        setBusyId(null)
      }
    },
    [load, toast],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger
            className="h-9 text-xs rounded-full bg-secondary/40 border-border/40 w-[170px]"
            aria-label="Filtrar por estado editorial"
          >
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Todos" className="text-xs">
              Todos os estados
            </SelectItem>
            {FOOD_EDITORIAL_STATUSES.map((s) => (
              <SelectItem key={s} value={s} className="text-xs">
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, fonte ou autor..."
          className="h-9 text-xs rounded-full bg-secondary/40 border-border/40 max-w-xs"
          type="search"
          aria-label="Buscar conteúdos editoriais"
        />
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`}
          />
          Atualizar
        </Button>
      </div>

      {loading && (
        <div className="text-center py-8 text-muted-foreground text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Carregando conteúdos FOOD SPORT...
        </div>
      )}

      {!loading && error && (
        <Card className="border-destructive/30">
          <CardContent className="p-6 text-center space-y-2">
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => void load()}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && !error && visiveis.length === 0 && (
        <div className="text-center py-10 text-muted-foreground text-sm flex flex-col items-center border rounded-2xl border-dashed">
          <Newspaper className="w-10 h-10 opacity-20 mb-2" />
          <p>Nenhum conteúdo FOOD SPORT neste estado.</p>
        </div>
      )}

      {!loading && !error && visiveis.length > 0 && (
        <div className="space-y-3">
          {visiveis.map((item) => (
            <Card key={item.id} className="rounded-2xl">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-orange-500/10 text-orange-600 border-orange-500/30"
                  >
                    {item.status ?? "Recebido"}
                  </Badge>
                  {item.food_relevance === "mencionado" && (
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-secondary/40 text-muted-foreground"
                    >
                      menção superficial
                    </Badge>
                  )}
                  {item.food_editorial_type && (
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-secondary/40"
                    >
                      {item.food_editorial_type}
                    </Badge>
                  )}
                  {item.food_categories.map((c) => (
                    <Badge
                      key={c}
                      variant="outline"
                      className="text-[10px] bg-orange-500/5 text-orange-700/80 border-orange-500/20"
                    >
                      {c}
                    </Badge>
                  ))}
                </div>
                <CardTitle className="text-sm font-bold leading-snug pt-1">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {item.summary && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.summary}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span>Fonte: {item.source_name ?? "—"}</span>
                  <span>Autor: {item.author ?? "—"}</span>
                  <span>Data original: {fmtDate(item.published_at)}</span>
                  <span>Ingestão: {fmtDate(item.created_at)}</span>
                  {(item.food_sports ?? []).length > 0 && (
                    <span>Modalidades: {item.food_sports.join(", ")}</span>
                  )}
                </div>
                {item.source_url && (
                  <a
                    href={item.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-orange-600 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Consultar fonte original
                  </a>
                )}

                {expandedId === item.id ? (
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`food-title-${item.id}`}
                        className="text-[11px]"
                      >
                        Título editorial (não distorcer a fonte)
                      </Label>
                      <Input
                        id={`food-title-${item.id}`}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="h-8 text-xs"
                        autoComplete="off"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor={`food-summary-${item.id}`}
                        className="text-[11px]"
                      >
                        Resumo editorial (não distorcer a fonte)
                      </Label>
                      <Textarea
                        id={`food-summary-${item.id}`}
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        rows={3}
                        className="text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="rounded-full bg-green-600 hover:bg-green-700 text-white"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void review(
                            item,
                            "aprovar_publicar",
                            editTitle,
                            editSummary,
                          )
                        }
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Aprovar e publicar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void review(item, "editar", editTitle, editSummary)
                        }
                      >
                        Salvar edição
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full text-red-600 border-red-500/30 hover:bg-red-500/10"
                        disabled={busyId === item.id}
                        onClick={() => void review(item, "rejeitar")}
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Rejeitar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-full"
                        disabled={busyId === item.id}
                        onClick={() => void review(item, "arquivar")}
                      >
                        <Archive className="w-3.5 h-3.5 mr-1" />
                        Arquivar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full"
                        onClick={() => setExpandedId(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-full text-xs"
                      onClick={() => {
                        setExpandedId(item.id)
                        setEditTitle(item.title)
                        setEditSummary(item.summary ?? "")
                      }}
                    >
                      Revisar / Editar
                    </Button>
                    {item.status !== "Arquivado" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-xs"
                        disabled={busyId === item.id}
                        onClick={() => void review(item, "arquivar")}
                      >
                        <Archive className="w-3.5 h-3.5 mr-1" />
                        Arquivar
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-xs"
                        disabled={busyId === item.id}
                        onClick={() => void review(item, "aprovar_publicar")}
                      >
                        <ArchiveRestore className="w-3.5 h-3.5 mr-1" />
                        Publicar
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
