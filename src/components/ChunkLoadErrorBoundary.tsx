import React, { Component, ReactNode, ErrorInfo } from "react"
import { RefreshCw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ChunkLoadErrorBoundaryProps {
  children: ReactNode
}

interface ChunkLoadErrorBoundaryState {
  hasError: boolean
  isChunkError: boolean
  errorMessage: string
}

const RELOAD_STORAGE_KEY = "goplay_chunk_reload_attempted"

export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error)

  const lowerMsg = message.toLowerCase()

  return (
    lowerMsg.includes("loading chunk") ||
    lowerMsg.includes("chunkloaderror") ||
    lowerMsg.includes("dynamically imported module") ||
    lowerMsg.includes("failed to fetch dynamically imported module") ||
    lowerMsg.includes("error loading dynamically imported module") ||
    lowerMsg.includes("importing a module script failed") ||
    lowerMsg.includes("unable to preload css") ||
    lowerMsg.includes("failed to resolve module specifier") ||
    lowerMsg.includes("load failed") ||
    lowerMsg.includes("failed to load module script")
  )
}

export class ChunkLoadErrorBoundary extends Component<ChunkLoadErrorBoundaryProps, ChunkLoadErrorBoundaryState> {
  constructor(props: ChunkLoadErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      isChunkError: false,
      errorMessage: "",
    }
  }

  static getDerivedStateFromError(error: Error): ChunkLoadErrorBoundaryState {
    const isChunk = isChunkLoadError(error)
    return {
      hasError: true,
      isChunkError: isChunk,
      errorMessage: error?.message || "Erro desconhecido",
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const isChunk = isChunkLoadError(error)

    if (isChunk) {
      console.warn(
        "[ChunkLoadErrorBoundary] Detectada falha de chunk/versão nova:",
        error.message,
      )
      try {
        const hasAttempted = sessionStorage.getItem(RELOAD_STORAGE_KEY)
        if (!hasAttempted) {
          sessionStorage.setItem(RELOAD_STORAGE_KEY, "true")
          // Recarregar automaticamente UMA vez para buscar os novos chunks
          window.location.reload()
        }
      } catch (err) {
        console.warn(
          "Não foi possível acessar sessionStorage para auto-reload:",
          err,
        )
      }
    } else {
      // Erro comum de renderização de componentes
      console.error(
        "[ChunkLoadErrorBoundary] Erro de renderização não relacionado a chunk:",
        error,
        errorInfo,
      )
    }
  }

  handleManualReload = (): void => {
    try {
      sessionStorage.removeItem(RELOAD_STORAGE_KEY)
    } catch {
      // Ignora falha de acesso a storage
    }
    // Reload limpo forçando revalidação do navegador
    window.location.reload()
  }

  handleResetState = (): void => {
    this.setState({
      hasError: false,
      isChunkError: false,
      errorMessage: "",
    })
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // Erro de carregamento de chunk (deploy recente / hash modificado)
      if (this.state.isChunkError) {
        return (
          <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center animate-fade-in relative overflow-hidden">
            <div className="absolute top-0 left-0 w-72 h-72 bg-primary/10 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-72 h-72 bg-[hsl(var(--gold)/0.1)] rounded-full blur-[100px] translate-x-1/2 translate-y-1/2 pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center max-w-sm w-full gap-5">
              <div className="w-16 h-16 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-lg animate-pulse">
                <Sparkles className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  Atualizando o GoPlay…
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Uma nova versão do aplicativo está disponível. Toque em
                  recarregar para continuar navegando sem interrupções.
                </p>
              </div>

              <Button
                onClick={this.handleManualReload}
                size="lg"
                className="w-full gap-2 font-semibold shadow-md mt-2"
              >
                <RefreshCw className="h-4 w-4 animate-spin [animation-duration:3s]" />
                Recarregar
              </Button>
            </div>
          </div>
        )
      }

      // Outro tipo de erro de renderização:
      // Botão "Recarregar" faz reload simples direto SEM travar sessionStorage,
      // e oferece também botão secundário para tentar recuperar o estado da rota sem perder a sessão.
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6 text-center animate-fade-in">
          <div className="max-w-sm w-full space-y-4">
            <h2 className="text-xl font-bold text-foreground">
              Ocorreu um problema
            </h2>
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar esta tela. Tente recarregar a página.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={this.handleManualReload}
                variant="outline"
                className="w-full gap-2 font-medium"
              >
                <RefreshCw className="h-4 w-4" />
                Recarregar
              </Button>
              <Button
                onClick={this.handleResetState}
                variant="ghost"
                size="sm"
                className="w-full text-xs text-muted-foreground hover:text-foreground"
              >
                Tentar novamente nesta tela
              </Button>
              {process.env.NODE_ENV !== "production" &&
                this.state.errorMessage && (
                  <p className="text-[10px] text-destructive/80 font-mono mt-2 break-all max-h-24 overflow-y-auto">
                    {this.state.errorMessage}
                  </p>
                )}
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
