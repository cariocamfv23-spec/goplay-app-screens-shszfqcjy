import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  RefreshCcw,
  Wallet,
  Sparkles,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  ArrowUpRight,
  ArrowDownLeft,
  Gift,
  ShoppingCart,
  Undo2,
  Plus,
  Receipt,
  Loader2,
  Info,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorState } from "@/components/ErrorState"
import { useBRL } from "@/hooks/use-store"
import { useWallet } from "@/hooks/use-goplay-card-wallet"
import { formatBRL, type WalletTransaction } from "@/services/store"

const TX_TYPE_ICONS: Record<string, typeof Wallet> = {
  credito_admin: Gift,
  compra_produto: ShoppingCart,
  estorno_admin: Undo2,
  ajuste_admin: Plus,
}

const TX_TYPE_LABELS: Record<string, string> = {
  credito_admin: "Crédito administrativo",
  compra_produto: "Compra na Loja",
  estorno_admin: "Estorno",
  ajuste_admin: "Ajuste administrativo",
}

const TX_KIND_LABELS: Record<string, string> = {
  entrada: "Entrada",
  saida: "Saída",
  estorno: "Estorno",
}

export default function GoplayCardWallet() {
  const navigate = useNavigate()
  const { wallet, transactions, loading, error, reload } = useWallet()
  const brl = useBRL()

  const summary = useMemo(() => {
    const entries = transactions.filter((t) => t.kind === "entrada").length
    const outs = transactions.filter((t) => t.kind === "saida").length
    const reversals = transactions.filter((t) => t.kind === "estorno").length
    return { entries, outs, reversals, total: transactions.length }
  }, [transactions])

  if (loading) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="container max-w-3xl mx-auto py-4 px-4 space-y-4">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 -ml-2 text-muted-foreground"
          onClick={() => navigate("/store")}
        >
          <ArrowLeft className="h-4 w-4" /> Loja
        </Button>
        <ErrorState
          title="Não foi possível carregar o Cartão Goplay"
          message={error}
          onRetry={reload}
          showHomeButton={false}
        />
      </div>
    )
  }

  return (
    <div className="container max-w-3xl mx-auto py-4 px-4 pb-16 space-y-5">
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 -ml-2 text-muted-foreground"
        onClick={() => navigate("/store")}
      >
        <ArrowLeft className="h-4 w-4" /> Loja
      </Button>

      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" /> Cartão Goplay
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Carteira digital interna do Goplay
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={reload} className="gap-1.5">
          <RefreshCcw className="h-3.5 w-3.5" /> Atualizar
        </Button>
      </div>

      {/* Aviso de escopo */}
      <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-700 dark:text-blue-300">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>
          Este é um saldo interno da plataforma Goplay, válido exclusivamente
          para compras na Loja. Não é um cartão bancário e não pode ser usado
          fora do Goplay.
        </span>
      </div>

      {/* Saldo */}
      <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary via-primary to-gold/70 text-primary-foreground">
        <div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-6 h-24 w-24 rounded-full bg-gold/20 blur-2xl" />
        <CardContent className="relative p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs opacity-90">
              <Wallet className="h-4 w-4" /> Saldo total disponível
            </div>
            <Badge className="bg-white/15 text-white border-white/20 text-[9px]">
              Interno
            </Badge>
          </div>
          <p className="text-4xl font-extrabold tracking-tight">
            {brl(wallet.totalBalanceCents)}
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[10px] opacity-90 mb-1">
                <Gift className="h-3 w-3" /> Créditos promocionais
              </div>
              <p className="text-lg font-bold">
                {brl(wallet.promoBalanceCents)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[10px] opacity-90 mb-1">
                <Sparkles className="h-3 w-3" /> Créditos adquiridos
              </div>
              <p className="text-lg font-bold">
                {brl(wallet.purchasedBalanceCents)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resumo do extrato */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Entradas</p>
              <p className="text-sm font-bold">{summary.entries}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-destructive" />
            <div>
              <p className="text-[10px] text-muted-foreground">Saídas</p>
              <p className="text-sm font-bold">{summary.outs}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-3 flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-amber-500" />
            <div>
              <p className="text-[10px] text-muted-foreground">Estornos</p>
              <p className="text-sm font-bold">{summary.reversals}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Extrato */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" /> Extrato de
            movimentações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Wallet className="h-10 w-10 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-medium">Nenhuma movimentação ainda</p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Quando você receber créditos ou fizer compras na Loja, tudo
                aparecerá aqui com o detalhamento completo.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => {
                const Icon = TX_TYPE_ICONS[tx.type] || Wallet
                const isEntry = tx.kind === "entrada" || tx.kind === "estorno"
                const colorClass =
                  tx.kind === "saida"
                    ? "text-destructive"
                    : isEntry
                      ? "text-emerald-600"
                      : "text-muted-foreground"
                return (
                  <div
                    key={tx.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 border border-border/30"
                  >
                    <div
                      className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${
                        tx.kind === "saida"
                          ? "bg-destructive/10"
                          : "bg-emerald-500/10"
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${colorClass}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold truncate">
                          {TX_TYPE_LABELS[tx.type] || tx.type}
                        </p>
                        <Badge
                          variant="outline"
                          className="text-[8px] px-1.5 py-0 h-3.5 font-medium shrink-0"
                        >
                          {TX_KIND_LABELS[tx.kind] || tx.kind}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {new Date(tx.created_at).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {tx.description ? ` • ${tx.description}` : ""}
                      </p>
                      {tx.order_number && (
                        <p className="text-[10px] font-mono text-muted-foreground">
                          Pedido {tx.order_number}
                        </p>
                      )}
                    </div>
                    <p className={`text-sm font-bold shrink-0 ${colorClass}`}>
                      {tx.kind === "saida" ? "−" : "+"}
                      {brl(tx.amount_cents)}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Nota: compra de créditos não habilitada */}
      <div className="flex items-start gap-2 p-3 rounded-xl bg-secondary/40 border border-border/40 text-[11px] text-muted-foreground">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>
          A compra de créditos ainda não está habilitada. Créditos são
          concedidos exclusivamente pela equipe Goplay.
        </span>
      </div>
    </div>
  )
}
