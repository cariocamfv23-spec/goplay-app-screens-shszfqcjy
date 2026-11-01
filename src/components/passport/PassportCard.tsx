import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Logo } from "@/components/Logo"
import { Globe, ShieldCheck } from "lucide-react"
import { QrCodeSvg } from "@/components/passport/QrCodeSvg"

interface PassportCardProps {
  profile?: any
}

export function PassportCard({ profile }: PassportCardProps) {
  if (!profile) return null

  const displayName = profile?.full_name || profile?.name || "Atleta"
  const avatarUrl = profile?.avatar_url || profile?.avatar || ""
  const sport = profile?.sport || ""
  const position = profile?.position || ""
  const locationText =
    [profile?.city, profile?.state].filter(Boolean).join(", ") ||
    profile?.location ||
    ""
  const isClub = profile?.account_type === "club" || profile?.type === "club"
  const isCoach = profile?.account_type === "coach" || profile?.type === "coach"

  const rawId = profile?.id ? String(profile.id) : ""
  const identifierCode = rawId
    ? rawId.replace(/-/g, "").slice(0, 8).toUpperCase()
    : "ATLETA"

  // URL pública oficial e funcional do QR Code
  const qrTargetUrl =
    typeof window !== "undefined" && rawId
      ? `${window.location.origin}/passport/${rawId}`
      : `/passport/${rawId}`

  // Selos condicionados a validação real do perfil:
  // - Goplay Verificado: apenas se a conta foi confirmada / tem validação (ex: pro_info_enabled ou conta oficial confirmada)
  const isVerified = Boolean(profile?.pro_info_enabled || profile?.is_admin)

  return (
    <div className="w-full max-w-sm aspect-[1.58/1] relative perspective-1000 group cursor-pointer mx-auto">
      <div className="relative w-full h-full transition-transform duration-700 transform-style-3d hover:rotate-y-180">
        {/* Front Side */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-black rounded-2xl shadow-2xl p-6 text-white overflow-hidden border border-white/10 backface-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/world-map.png')] bg-cover" />

          <div className="relative z-10 h-full flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <Logo variant="full" className="text-white brightness-200" />
              <Globe className="h-8 w-8 text-white/50" />
            </div>

            <div className="flex gap-4 items-center">
              <Avatar className="h-20 w-20 border-2 border-white/30 rounded-lg">
                <AvatarImage src={avatarUrl} alt={displayName} />
                <AvatarFallback className="bg-primary/20 text-white font-bold text-lg">
                  {displayName[0]?.toUpperCase() || "A"}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                <div className="text-[10px] text-white/60 uppercase tracking-widest">
                  {sport ? `${sport} • ` : ""}
                  {position ||
                    (isClub ? "Clube" : isCoach ? "Treinador" : "Atleta")}
                </div>
                <h2 className="text-lg font-bold leading-tight line-clamp-1">
                  {displayName}
                </h2>
                {isVerified ? (
                  <div className="text-xs text-gold flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Goplay Verificado
                  </div>
                ) : (
                  <div className="text-[10px] text-white/50 flex items-center gap-1">
                    Passaporte Esportivo Goplay
                  </div>
                )}
                {locationText && (
                  <div className="text-[10px] text-white/70">
                    {locationText}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-white/50">ID Goplay</div>
                <div className="font-mono">GP-{identifierCode}</div>
              </div>
              <div className="text-right">
                <div className="text-white/50">Modalidade</div>
                <div className="text-emerald-400 font-semibold truncate">
                  {sport || (isClub ? "Clube" : "Atleta")}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Back Side (QR Code Funcional) */}
        <div className="absolute inset-0 bg-white rounded-2xl shadow-2xl p-4 flex flex-col items-center justify-center backface-hidden rotate-y-180 border border-border">
          <div className="p-2 bg-white rounded-xl shadow-inner border border-zinc-200">
            <QrCodeSvg value={qrTargetUrl} size={120} className="rounded-md" />
          </div>
          <p className="text-[11px] text-center text-muted-foreground mt-2 max-w-[240px] leading-tight">
            Escaneie para abrir o Passaporte oficial de {displayName}.
          </p>
          <div className="mt-2 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
            GP-{identifierCode}
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground mt-4 animate-pulse">
        Toque para virar e escanear o QR Code
      </p>
    </div>
  )
}
