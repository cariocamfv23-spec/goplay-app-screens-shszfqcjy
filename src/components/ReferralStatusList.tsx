import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { type ReferralRow } from "@/services/my-points"
import { UserCheck, Clock, Users, Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

interface ReferralStatusListProps {
  referrals: ReferralRow[]
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const getStatusConfig = (status: string) => {
  switch (status) {
    case "completed":
      return {
        label: "Cadastro Confirmado",
        icon: UserCheck,
        color:
          "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
      }
    case "pending":
      return {
        label: "Aguardando Confirmação",
        icon: Clock,
        color:
          "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
      }
    default:
      return {
        label: "Confirmado",
        icon: UserCheck,
        color:
          "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
      }
  }
}

export function ReferralStatusList({
  referrals,
  loading = false,
  error = null,
  onRetry,
}: ReferralStatusListProps) {
  if (loading) {
    return (
      <Card className="border-none shadow-lg bg-card overflow-hidden">
        <CardHeader className="pb-3 border-b border-border/50">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Minhas Indicações
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="border-none shadow-lg bg-card overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Minhas Indicações
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center space-y-3">
          <p className="text-sm text-red-500 font-semibold">
            Não foi possível carregar suas indicações.
          </p>
          {onRetry && (
            <Button
              size="sm"
              variant="outline"
              onClick={onRetry}
              className="text-xs font-bold"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  if (!referrals || referrals.length === 0) {
    return (
      <Card className="border-none shadow-lg bg-card overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Minhas Indicações
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 text-center text-muted-foreground">
          <p className="text-sm font-semibold text-foreground">
            Você ainda não tem indicações confirmadas.
          </p>
          <p className="text-xs mt-1">
            Compartilhe seu código com amigos. Quando eles se cadastrarem e
            confirmarem a conta, seus pontos aparecerão aqui!
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-none shadow-lg bg-card overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50">
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          Minhas Indicações
          <Badge variant="secondary" className="ml-auto font-bold">
            {referrals.length}{" "}
            {referrals.length === 1 ? "indicado" : "indicados"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border/50">
          {referrals.map((referral) => {
            const statusConfig = getStatusConfig(referral.status)
            const StatusIcon = statusConfig.icon
            const name = referral.referred_name || "Atleta GoPlay"
            const avatar = referral.referred_avatar || undefined
            const formattedDate = new Date(
              referral.registered_at || referral.created_at,
            ).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })

            return (
              <div
                key={referral.id}
                className="p-4 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Avatar className="h-10 w-10 border border-border">
                    <AvatarImage src={avatar} alt={name} />
                    <AvatarFallback>{name.charAt(0)}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-foreground truncate">
                        {name}
                      </p>
                      {referral.points_awarded > 0 && (
                        <Badge
                          variant="secondary"
                          className="h-5 px-1.5 text-[10px] gap-0.5 bg-green-500/10 text-green-600 hover:bg-green-500/20"
                        >
                          <Plus className="h-2.5 w-2.5" />
                          {referral.points_awarded} pts
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" />
                      {formattedDate}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border",
                        statusConfig.color,
                      )}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {statusConfig.label}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
