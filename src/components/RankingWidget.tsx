import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Trophy, Crown, ArrowRight, CheckCircle2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth"
import {
  rankingService,
  RealRankingAthlete,
  MIN_MATCHES_DEFAULT,
} from "@/services/ranking"
import { useRankingStore } from "@/stores/useRankingStore"

export function RankingWidget() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [topRankings, setTopRankings] = useState<RealRankingAthlete[]>([])
  const [userRank, setUserRank] = useState<RealRankingAthlete | null>(null)
  const [loading, setLoading] = useState(true)
  const updateLastWeeklyRank = useRankingStore((s) => s.updateLastWeeklyRank)

  useEffect(() => {
    let isCancelled = false

    rankingService
      .getRanking({
        sport: "Futebol",
        minMatches: MIN_MATCHES_DEFAULT,
        limit: 10,
      })
      .then((res) => {
        if (isCancelled) return
        const list = res.data
        const top3 = list.filter((r) => r.position <= 3)
        setTopRankings(top3)

        if (user?.id) {
          const found = list.find((r) => r.userId === user.id) || null
          setUserRank(found)
          if (found) {
            updateLastWeeklyRank(found.position)
          }
        }
        setLoading(false)
      })
      .catch(() => {
        if (!isCancelled) setLoading(false)
      })

    return () => {
      isCancelled = true
    }
  }, [user?.id, updateLastWeeklyRank])

  const isUserInTop = userRank && userRank.position <= 3

  return (
    <Card className="w-full bg-background/50 backdrop-blur-sm border-border/50 shadow-xl overflow-hidden relative group">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      <CardHeader className="pb-3 pt-5 px-5">
        <CardTitle className="text-base sm:text-lg flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => navigate("/ranking")}
          >
            <Trophy className="w-5 h-5 text-gold" />
            <span className="font-bold tracking-tight">Ranking Real</span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/ranking")}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 bg-secondary/50 px-2.5 py-1 rounded-full border border-border/30"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 bg-secondary/40 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : topRankings.length === 0 ? (
          <div className="py-8 px-4 text-center text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">
              Nenhum atleta elegível no Top 3
            </p>
            <p>
              Requer mínimo de {MIN_MATCHES_DEFAULT} partidas oficiais
              registradas.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {topRankings.map((rank) => (
              <RankingWidgetItem
                key={rank.userId}
                rank={rank}
                isMe={user?.id === rank.userId}
                onClick={() => navigate(`/profile/${rank.userId}`)}
              />
            ))}
          </div>
        )}

        {/* Posição pessoal se o atleta estiver classificado fora do Top 3 */}
        {userRank && !isUserInTop && (
          <div className="relative border-t border-primary/20 bg-primary/5">
            <RankingWidgetItem
              rank={userRank}
              isMe
              onClick={() => navigate(`/profile/${userRank.userId}`)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RankingWidgetItem({
  rank,
  isMe = false,
  onClick,
}: {
  rank: RealRankingAthlete
  isMe?: boolean
  onClick: () => void
}) {
  const isFirst = rank.position === 1

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-secondary/30 cursor-pointer",
        isMe && "bg-primary/5 hover:bg-primary/10",
      )}
    >
      <div className="flex-shrink-0 w-7 text-center font-bold text-xs text-muted-foreground">
        {isFirst ? (
          <Crown className="w-5 h-5 text-gold fill-gold mx-auto drop-shadow-sm" />
        ) : (
          <span
            className={cn(
              rank.position <= 3 && "text-foreground font-black text-sm",
            )}
          >
            #{rank.position}
          </span>
        )}
      </div>

      <div className="relative">
        <Avatar
          className={cn(
            "h-10 w-10 border-2",
            isFirst ? "border-gold" : "border-border/50",
            isMe && "border-primary",
          )}
        >
          <AvatarImage src={rank.avatarUrl || undefined} />
          <AvatarFallback className="text-xs font-bold">
            {rank.fullName ? rank.fullName.substring(0, 2).toUpperCase() : "GP"}
          </AvatarFallback>
        </Avatar>
        {isFirst && (
          <div className="absolute -bottom-1 -right-1 bg-gold text-[9px] font-bold px-1 rounded-full text-black shadow-sm">
            1º
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p
            className={cn(
              "font-bold text-xs truncate",
              isMe && "text-primary font-black",
            )}
          >
            {isMe ? `${rank.fullName} (Você)` : rank.fullName}
          </p>
        </div>
        <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1">
          <span>{rank.sport}</span>
          {rank.city && (
            <>
              <span>•</span>
              <span>{rank.city}</span>
            </>
          )}
        </p>
      </div>

      <div className="text-right flex flex-col items-end shrink-0">
        <span className="font-black text-sm tabular-nums text-foreground">
          {rank.totalPoints}
          <span className="text-[10px] font-normal text-muted-foreground ml-0.5">
            pts
          </span>
        </span>
        <span className="text-[9px] text-muted-foreground flex items-center gap-0.5">
          <CheckCircle2 className="w-2.5 h-2.5 text-amber-500" />
          <span>
            {rank.infoStatus === "confirmed" ? "Confirmado" : "Informado"}
          </span>
        </span>
      </div>
    </div>
  )
}
