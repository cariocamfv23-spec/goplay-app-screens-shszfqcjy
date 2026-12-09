// C4 — Botão coração de favorito: toggle otimista via RPC
// opportunity_favorite_toggle com rollback em erro. Usado nos cards da
// listagem e no detalhe. Acessível (aria-label dinâmico, foco visível).
import { useState } from "react"
import { Heart, Loader2 } from "lucide-react"
import { opportunitiesIntelligenceService } from "@/services/opportunities-intelligence"

interface FavoriteHeartButtonProps {
  opportunityId: string
  initialFavorited?: boolean
  onToggle?: (favorited: boolean) => void
}

export default function FavoriteHeartButton(props: FavoriteHeartButtonProps) {
  const { opportunityId, initialFavorited = false, onToggle } = props
  const [favorited, setFavorited] = useState(initialFavorited)
  const [pending, setPending] = useState(false)

  const handleToggle = async () => {
    if (pending) return
    const previous = favorited
    // Estado otimista
    setFavorited(!previous)
    setPending(true)
    const result =
      await opportunitiesIntelligenceService.toggleFavorite(opportunityId)
    setPending(false)
    if (result.error) {
      // Rollback em erro
      setFavorited(previous)
      return
    }
    setFavorited(result.favorited)
    if (onToggle) onToggle(result.favorited)
  }

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={pending}
      aria-pressed={favorited}
      aria-label={
        favorited
          ? "Remover dos favoritos"
          : "Salvar oportunidade nos favoritos"
      }
      className={
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 " +
        (favorited
          ? "border-rose-400/50 bg-rose-500/15 text-rose-300"
          : "border-amber-300/30 bg-white/5 text-amber-200 hover:bg-amber-300/10")
      }
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Heart
          className={"h-4 w-4 " + (favorited ? "fill-current" : "")}
          aria-hidden
        />
      )}
    </button>
  )
}
