import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface MoveFeedSkeletonProps {
  className?: string
}

/**
 * MoveFeedSkeleton
 * Card esquelético discreto no padrão visual GoPlay (fundo zinc-950, cantos arredondados,
 * shimmer suave nas cores da marca - Roxo Serenity e Dourado Soft).
 * Reproduz com fidelidade a silhueta do feed vertical do MOVE:
 * - Avatar do autor + ações laterais (reação, comentários, IA, share, disco giratório) à direita
 * - Nome do autor, legenda e badge de trilha sonora no canto inferior esquerdo
 * - Barra de progresso na base
 */
export function MoveFeedSkeleton({ className }: MoveFeedSkeletonProps) {
  return (
    <div
      className={cn(
        "h-full w-full bg-zinc-950 relative overflow-hidden flex flex-col justify-between p-4 select-none pointer-events-none",
        className,
      )}
      aria-label="Carregando vídeo do MOVE"
      aria-busy="true"
    >
      {/* Shimmer de fundo sutil com gradiente Roxo Serenity / Dourado Soft */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-950/20 via-zinc-950 to-amber-950/15 animate-pulse" />

      {/* Brilho radial central decorativo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-purple-600/5 blur-3xl pointer-events-none" />

      {/* Espaçador superior para manter distância do cabeçalho e abas flutuantes */}
      <div className="pt-24 sm:pt-28" />

      {/* Coluna de ações lateral à direita (silhueta idêntica ao VideoCard) */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5 z-10 pb-4">
        {/* Avatar redondo do autor com anel sutil */}
        <div className="relative">
          <Skeleton className="h-12 w-12 rounded-full bg-zinc-800/80 border border-purple-500/20" />
          <Skeleton className="h-4 w-4 rounded-full bg-amber-400/40 absolute -bottom-1 left-1/2 -translate-x-1/2" />
        </div>

        {/* Botão de reação */}
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="h-11 w-11 rounded-full bg-zinc-800/70 border border-white/5" />
          <Skeleton className="h-2.5 w-6 rounded-full bg-zinc-800/60" />
        </div>

        {/* Botão de comentários */}
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="h-11 w-11 rounded-full bg-zinc-800/70 border border-white/5" />
          <Skeleton className="h-2.5 w-5 rounded-full bg-zinc-800/60" />
        </div>

        {/* Botão de análise IA */}
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="h-11 w-11 rounded-full bg-purple-900/40 border border-purple-500/30" />
          <Skeleton className="h-2.5 w-4 rounded-full bg-purple-400/40" />
        </div>

        {/* Botão de compartilhamento */}
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="h-11 w-11 rounded-full bg-zinc-800/70 border border-white/5" />
          <Skeleton className="h-2.5 w-4 rounded-full bg-zinc-800/60" />
        </div>
      </div>

      {/* Disco giratório na ponta inferior direita */}
      <div className="absolute bottom-6 right-4 z-10">
        <Skeleton className="w-10 h-10 rounded-full bg-zinc-900 border-2 border-zinc-800" />
      </div>

      {/* Informações inferiores à esquerda: autor, título e trilha */}
      <div className="absolute bottom-0 left-0 right-20 p-4 pb-6 z-10 flex flex-col gap-2.5">
        {/* Nome do autor */}
        <Skeleton className="h-4 w-32 rounded bg-zinc-800/90" />

        {/* Linha 1 de descrição/título */}
        <Skeleton className="h-3.5 w-4/5 max-w-xs rounded bg-zinc-800/80" />

        {/* Linha 2 curta */}
        <Skeleton className="h-3 w-1/2 max-w-[200px] rounded bg-zinc-800/60" />

        {/* Cápsula de áudio/música */}
        <div className="flex items-center gap-2 pt-1">
          <Skeleton className="h-7 w-44 rounded-full bg-zinc-800/70 border border-white/5" />
          <Skeleton className="h-7 w-7 rounded-full bg-zinc-800/70" />
        </div>
      </div>

      {/* Linha de progresso esquelética na base com acento de marca */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-900 z-10">
        <div className="h-full w-1/3 bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500/80 animate-pulse" />
      </div>
    </div>
  )
}
