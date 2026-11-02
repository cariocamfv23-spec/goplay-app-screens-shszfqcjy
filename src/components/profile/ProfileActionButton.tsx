import React, { forwardRef, useState } from "react"
import { cn } from "@/lib/utils"
import {
  MessageCircle,
  UserPlus,
  UserCheck,
  BarChart2,
  Trophy,
  Loader2,
  Sparkles,
  IdCard,
  TrendingUp,
  Lock,
  History,
  Bot,
  ChevronRight,
  Gift,
  ShoppingBag,
  Package,
  FileText,
  type LucideIcon,
} from "lucide-react"

export type ProfileActionButtonVariant = "primary" | "gold" | "follow" | "following" | "stat" | "ranking" | "secondary" | "ghost" // Roxo Serenity vibrante com aura dourada (ex: Mensagem) // Dourado Soft luxuoso com brilho cósmico (ex: Ação especial / Seguir quando destaque) // Estado dinâmico de seguir: não-seguindo (gradiente primário) // Estado ativo seguindo: contorno elegante serenity/gold, distinto // Estatística: pílula arredondada com glow sutil e ícone serenity // Ranking: pílula arredondada com glow sutil e ícone dourado // Ação secundária nobre // Ação sutil arredondada

export interface ProfileActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ProfileActionButtonVariant
  size?: "sm" | "md" | "lg" | "icon"
  icon?: LucideIcon | React.ReactNode
  iconRight?: LucideIcon | React.ReactNode
  loading?: boolean
  glow?: boolean
  sparkle?: boolean
  subtitle?: string
}

/**
 * Botão de Ação dos Perfis do Universo GoPlay:
 * - Formas orgânicas e ultra-arredondadas (rounded-full / rounded-2xl).
 * - Identidade oficial: Roxo Serenity (#7c3aed / #8b5cf6 / #c084fc) + Dourado Soft (#fbbf24 / #f59e0b).
 * - Profundidade com luz zenital e especular (reflexo de vidro / luz estelar).
 * - Micro-interações vivas com feedback ao toque (press scale, halo cósmico).
 * - Acessibilidade: contraste garantido, foco visível, tamanho de toque mobile ideal.
 */
export const ProfileActionButton =
  forwardRef<HTMLButtonElement, ProfileActionButtonProps>(
    (
      {
        className,
        variant = "primary",
        size = "md",
        icon,
        iconRight,
        loading = false,
        glow = false,
        sparkle = false,
        subtitle,
        children,
        disabled,
        ...props
      },
      ref,
    ) => {
      const [isPressed, setIsPressed] = useState(false)

      // Tamanhos base com padding ergonômico para mobile/desktop
      const sizeClasses = {
        sm: "h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-full",
        md: "h-11 px-5 text-sm font-bold gap-2 rounded-full",
        lg: "h-13 px-6 text-base font-extrabold gap-2.5 rounded-full",
        icon: "h-11 w-11 p-0 rounded-full justify-center",
      }[size]

      // Estilos por variante inspirados no Universo GoPlay
      const variantClasses = {
        // 1. Mensagem / Primário: Roxo Serenity nobre com gradiente luminoso, borda translúcida e aura cósmica
        primary: cn(
          "relative text-white",
          "bg-gradient-to-r from-purple-700 via-primary to-purple-600",
          "hover:from-purple-600 hover:via-purple-500 hover:to-indigo-600",
          "border border-purple-400/40 hover:border-gold/60",
          "shadow-[0_4px_18px_rgba(124,58,237,0.32)] hover:shadow-[0_6px_24px_rgba(124,58,237,0.48)]",
          "active:shadow-[0_2px_10px_rgba(124,58,237,0.3)]",
        ),

        // 2. Dourado Soft: Dourado quente GoPlay com texto escuro contrastante e glow âmbar
        gold: cn(
          "relative text-amber-950 font-black",
          "bg-gradient-to-r from-amber-300 via-gold to-yellow-500",
          "hover:from-yellow-200 hover:via-amber-300 hover:to-amber-400",
          "border border-amber-200/60 hover:border-white/80",
          "shadow-[0_4px_18px_rgba(245,158,11,0.35)] hover:shadow-[0_6px_24px_rgba(245,158,11,0.55)]",
        ),

        // 3. Seguir (estado inicial não-seguindo): Chamativo, acolhedor, com gradiente Roxo Serenity + toque de Dourado
        follow: cn(
          "relative text-white",
          "bg-gradient-to-r from-purple-800 via-primary to-purple-700",
          "hover:from-purple-700 hover:to-primary",
          "border border-purple-400/40 hover:border-gold/50",
          "shadow-[0_4px_16px_rgba(124,58,237,0.3)] hover:shadow-[0_6px_22px_rgba(124,58,237,0.45)]",
        ),

        // 4. Seguindo (estado ativo): Visivelmente distinto — fundo suave com borda refinada Serenity/Gold,
        //    indicando conexão estabelecida sem competir com a ação primária "Mensagem"
        following: cn(
          "relative text-primary dark:text-purple-300",
          "bg-gradient-to-r from-purple-950/40 via-secondary/80 to-purple-900/30",
          "hover:from-destructive/10 hover:to-destructive/20 hover:text-destructive hover:border-destructive/40",
          "border border-purple-500/40 hover:border-destructive/40",
          "shadow-[0_2px_10px_rgba(124,58,237,0.12)] hover:shadow-[0_4px_16px_rgba(239,68,68,0.2)]",
        ),

        // 5. Estatística: Cartão pílula com alma analítica Serenity
        stat: cn(
          "relative text-foreground",
          "bg-gradient-to-br from-purple-950/30 via-secondary/70 to-secondary/40",
          "hover:from-purple-900/40 hover:via-secondary hover:to-purple-950/40",
          "border border-purple-500/20 hover:border-purple-400/50",
          "shadow-sm hover:shadow-md hover:shadow-purple-950/30",
        ),

        // 6. Ranking: Cartão pílula com alma competitiva Dourada
        ranking: cn(
          "relative text-foreground",
          "bg-gradient-to-br from-amber-950/25 via-secondary/70 to-secondary/40",
          "hover:from-amber-900/35 hover:via-secondary hover:to-amber-950/35",
          "border border-amber-500/25 hover:border-gold/60",
          "shadow-sm hover:shadow-md hover:shadow-amber-950/30",
        ),

        // 7. Secundário
        secondary: cn(
          "relative text-foreground",
          "bg-secondary/70 hover:bg-secondary",
          "border border-border/60 hover:border-primary/40",
          "shadow-xs hover:shadow-sm",
        ),

        // 8. Fantasma
        ghost: cn(
          "relative text-muted-foreground hover:text-foreground",
          "hover:bg-purple-500/10 border border-transparent hover:border-purple-500/20",
        ),
      }[variant]

      const renderIcon = (iconContent: LucideIcon | React.ReactNode) => {
        if (!iconContent) return null
        if (React.isValidElement(iconContent)) {
          return iconContent
        }
        const LucideComp = iconContent as LucideIcon
        return (
          <LucideComp className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110" />
        )
      }

      return (
        <button
          ref={ref}
          type="button"
          disabled={disabled || loading}
          onMouseDown={() => setIsPressed(true)}
          onMouseUp={() => setIsPressed(false)}
          onTouchStart={() => setIsPressed(true)}
          onTouchEnd={() => setIsPressed(false)}
          className={cn(
            "group relative inline-flex items-center justify-center select-none outline-none",
            "transition-all duration-300 ease-out cursor-pointer",
            "focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:opacity-60 disabled:cursor-not-allowed disabled:pointer-events-none",
            sizeClasses,
            variantClasses,
            isPressed && "scale-[0.96]",
            className,
          )}
          {...props}
        >
          {/* Halo de luz cósmica / Glow (para variantes com brilho ativado) */}
          {(glow || variant === "primary" || variant === "gold") && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 rounded-full blur-md opacity-40 pointer-events-none transition-opacity duration-300",
                "group-hover:opacity-80",
                variant === "gold"
                  ? "bg-gradient-to-r from-amber-400 via-gold to-yellow-500"
                  : "bg-gradient-to-r from-purple-600 via-primary to-gold/40",
                isPressed && "opacity-100 scale-105",
              )}
            />
          )}

          {/* Reflexo Especular Superior (Luz Zenital GoPlay que confere relevo 3D orgânico) */}
          <span
            aria-hidden="true"
            className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none opacity-50 group-hover:opacity-90 transition-opacity"
          />

          {/* Mini estrela cintilante decorativa (opcional, alma do Universo Goplay) */}
          {sparkle && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-2.5 w-2.5 pointer-events-none"
            >
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gradient-to-tr from-gold to-amber-400 border border-background shadow-xs" />
            </span>
          )}

          {/* Conteúdo do botão */}
          <span className="relative z-10 flex items-center justify-center gap-2">
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              renderIcon(icon)
            )}

            {children && (
              <span className="truncate flex flex-col items-start leading-tight">
                <span>{children}</span>
                {subtitle && (
                  <span className="text-[10px] font-normal opacity-80 leading-none mt-0.5">
                    {subtitle}
                  </span>
                )}
              </span>
            )}

            {!loading && renderIcon(iconRight)}
          </span>
        </button>
      )
    },
  )

ProfileActionButton.displayName = "ProfileActionButton"

/**
 * Botão específico de MENSAGEM para perfis:
 * Sempre renomeado de "Iniciar Conversa" para "Mensagem".
 * Visual chamativo, vivo e sentimental: Roxo Serenity com glow sutil e ícone iluminado.
 */
export interface ProfileMessageButtonProps
  extends Omit<ProfileActionButtonProps, "variant" | "icon"> {
  label?: string
}

export function ProfileMessageButton({
  label = "Mensagem",
  className,
  size = "sm",
  ...props
}: ProfileMessageButtonProps) {
  return (
    <ProfileActionButton
      variant="primary"
      size={size}
      icon={
        <MessageCircle className="w-4 h-4 text-amber-200 fill-amber-200/20" />
      }
      className={cn(
        "font-bold tracking-tight shadow-md hover:scale-[1.02] active:scale-95",
        className,
      )}
      glow
      {...props}
    >
      {label}
    </ProfileActionButton>
  )
}

/**
 * Botão específico de SEGUIR / SEGUINDO para perfis:
 * Alterna visual claramente distinto entre estado não-seguindo e seguindo.
 */
export interface ProfileFollowButtonProps
  extends Omit<ProfileActionButtonProps, "variant" | "icon"> {
  isFollowing: boolean
  followLabel?: string
  followingLabel?: string
  loading?: boolean
}

export function ProfileFollowButton({
  isFollowing,
  followLabel = "Seguir",
  followingLabel = "Seguindo",
  loading = false,
  className,
  size = "sm",
  ...props
}: ProfileFollowButtonProps) {
  return (
    <ProfileActionButton
      variant={isFollowing ? "following" : "follow"}
      size={size}
      loading={loading}
      icon={
        isFollowing ? (
          <UserCheck className="w-4 h-4 text-primary dark:text-purple-300" />
        ) : (
          <UserPlus className="w-4 h-4 text-amber-200" />
        )
      }
      className={cn(
        "font-bold tracking-tight transition-all duration-300 hover:scale-[1.02] active:scale-95",
        className,
      )}
      sparkle={!isFollowing}
      {...props}
    >
      {isFollowing ? followingLabel : followLabel}
    </ProfileActionButton>
  )
}

/**
 * Botões de Acesso Rápido de ESTATÍSTICAS e RANKING:
 * Pílulas vivas, orgânicas, com gradiente suave Roxo Serenity e Dourado Soft.
 */
export function ProfileStatButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-purple-950/30 via-secondary/70 to-secondary/40",
        "hover:from-purple-900/40 hover:via-secondary hover:to-purple-950/50",
        "border border-purple-500/25 hover:border-purple-400/60",
        "shadow-sm hover:shadow-md hover:shadow-purple-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-primary/60",
        className,
      )}
    >
      {/* Halo de luz no hover */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600/10 to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity blur-sm pointer-events-none"
      />

      {/* Ícone com cápsula orgânica Roxo Serenity */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/60 via-primary/30 to-purple-800/40 border border-purple-400/30 text-purple-300 shadow-sm group-hover:scale-110 transition-transform shrink-0">
        <BarChart2 className="w-5 h-5 text-primary dark:text-purple-300" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-primary transition-colors line-clamp-2">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-purple-400/40 group-hover:text-purple-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}

export function ProfileRankingButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-amber-950/25 via-secondary/70 to-secondary/40",
        "hover:from-amber-900/35 hover:via-secondary hover:to-amber-950/45",
        "border border-amber-500/25 hover:border-gold/60",
        "shadow-sm hover:shadow-md hover:shadow-amber-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-gold/60",
        className,
      )}
    >
      {/* Halo dourado no hover */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-amber-500/10 to-gold/10 opacity-0 group-hover:opacity-100 transition-opacity blur-sm pointer-events-none"
      />

      {/* Luz Zenital especular */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-gold/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Ícone com cápsula orgânica Dourado Soft */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-950/60 via-amber-800/40 to-yellow-900/30 border border-gold/40 text-gold shadow-sm group-hover:scale-110 transition-transform shrink-0">
        <Trophy className="w-5 h-5 text-gold fill-gold/20" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-gold transition-colors line-clamp-2">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}

/**
 * 1. Botão INDICAR AMIGOS (Universo GoPlay / Loja & Benefícios):
 * Destaque premium hero da seção — Roxo Serenity vibrante mesclado com Dourado Soft,
 * halo cósmico suave, luz zenital especular superior, badge "+260 pts" em pílula
 * dourada reluzente e micro-interação ao toque (scale-down active:scale-[0.97]).
 */
export function ProfileReferralBannerButton({
  title,
  subtitle,
  badgeText = "+260 pts",
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  badgeText?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-between p-4 sm:p-4.5 rounded-2xl w-full text-left select-none outline-none",
        "bg-gradient-to-r from-purple-900/90 via-primary/80 to-purple-800/90 text-white",
        "hover:from-purple-800 hover:via-purple-600 hover:to-indigo-700",
        "border border-purple-400/50 hover:border-gold/70",
        "shadow-[0_4px_22px_rgba(124,58,237,0.35)] hover:shadow-[0_8px_30px_rgba(124,58,237,0.55)]",
        "transition-all duration-300 ease-out hover:scale-[1.015] active:scale-[0.97]",
        "focus-visible:ring-2 focus-visible:ring-gold/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {/* Halo de luz cósmica Serenity + Dourado */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600/30 via-primary/25 to-gold/25 opacity-40 group-hover:opacity-85 transition-opacity blur-md pointer-events-none"
      />

      {/* Luz Zenital Especular Superior (relevo 3D orgânico oficial GoPlay) */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-4 h-1 rounded-full bg-gradient-to-r from-transparent via-white/60 to-transparent pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity"
      />

      {/* Lado esquerdo: Ícone de presente em cápsula cósmica + título */}
      <div className="relative z-10 flex items-center gap-3.5 min-w-0">
        <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-950/90 via-purple-800/60 to-amber-900/40 border border-gold/50 shadow-md group-hover:scale-110 group-hover:border-gold transition-all shrink-0">
          <Gift className="w-5 h-5 text-gold group-hover:rotate-6 transition-transform" />
          <span className="absolute -top-1 -right-1 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-gold shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
          </span>
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className="font-black text-sm sm:text-base text-white tracking-tight group-hover:text-amber-100 transition-colors truncate">
            {title}
          </span>
          {subtitle && (
            <span className="text-[11px] text-purple-200/80 font-medium truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      {/* Lado direito: Selo de pontos reluzente em cápsula dourada */}
      <div className="relative z-10 flex items-center gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black tracking-wide uppercase bg-gradient-to-r from-amber-300 via-gold to-yellow-500 text-amber-950 border border-amber-200/80 shadow-[0_2px_10px_rgba(245,158,11,0.45)] group-hover:scale-105 transition-transform">
          <Sparkles className="w-3 h-3 text-amber-950 animate-pulse shrink-0" />
          <span>{badgeText}</span>
        </span>
        <ChevronRight className="w-5 h-5 text-white/70 group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
      </div>
    </button>
  )
}

/**
 * 2 & 3. Cartões Lado a Lado: LOJA GOPLAY e MEUS PEDIDOS (Universo GoPlay):
 * Formato orgânico rounded-2xl, vidro/gradiente translúcido Serenity,
 * cápsula 3D para os ícones originais (sacola / pacote), luz zenital e respiração ao toque.
 */
export function ProfileStoreCardButton({
  title,
  subtitle,
  icon: IconComponent = ShoppingBag,
  iconVariant = "purple",
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  icon?: LucideIcon
  iconVariant?: "purple" | "gold"
  onClick?: () => void
  className?: string
}) {
  const isGoldVariant = iconVariant === "gold"

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[64px] h-full",
        "bg-gradient-to-br from-purple-950/30 via-secondary/70 to-secondary/40",
        "hover:from-purple-900/40 hover:via-secondary hover:to-purple-950/50",
        "border border-purple-500/25 hover:border-gold/60",
        "shadow-xs hover:shadow-md hover:shadow-purple-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.97]",
        "focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {/* Halo de luz cósmica no hover */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none",
          isGoldVariant
            ? "bg-gradient-to-r from-amber-500/15 via-gold/15 to-primary/15"
            : "bg-gradient-to-r from-purple-600/15 via-primary/15 to-gold/15",
        )}
      />

      {/* Luz Zenital especular superior (relevo 3D orgânico) */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Cápsula do Ícone com Serenity / Dourado Soft */}
      <div
        className={cn(
          "relative flex items-center justify-center w-10 h-10 rounded-xl shadow-xs group-hover:scale-110 transition-transform shrink-0",
          isGoldVariant
            ? "bg-gradient-to-tr from-amber-950/60 via-amber-900/40 to-yellow-900/30 border border-gold/40 text-gold"
            : "bg-gradient-to-tr from-purple-900/60 via-primary/30 to-purple-800/40 border border-purple-400/40 text-primary dark:text-purple-300 group-hover:border-gold/60",
        )}
      >
        <IconComponent
          className={cn(
            "w-5 h-5 transition-colors",
            isGoldVariant
              ? "text-gold group-hover:text-amber-300"
              : "text-primary dark:text-purple-300 group-hover:text-gold",
          )}
        />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span
          className={cn(
            "font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug transition-colors line-clamp-2 w-full",
            isGoldVariant
              ? "group-hover:text-gold"
              : "group-hover:text-primary dark:group-hover:text-purple-300",
          )}
        >
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words w-full">
            {subtitle}
          </span>
        )}
      </div>

      <ChevronRight className="hidden sm:block w-4 h-4 text-muted-foreground/60 group-hover:text-gold group-hover:translate-x-0.5 transition-all shrink-0" />
    </button>
  )
}

/**
 * 4. Linha EXTRATO FINANCEIRO (Universo GoPlay / Loja & Benefícios):
 * Acabamento premium moderno em formato pílula ultra-arredondada (rounded-2xl),
 * área de toque generosa (≥44px), vidro translúcido Serenity, ícone de documento estilizado
 * com cápsula brilhante, chevron elegante e respiração ao toque.
 */
export function ProfileFinancialStatementRow({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-between p-3.5 px-4 rounded-2xl w-full text-left select-none outline-none min-h-[48px]",
        "bg-gradient-to-r from-purple-950/25 via-secondary/70 to-secondary/40",
        "hover:from-purple-900/35 hover:via-secondary hover:to-purple-950/40",
        "border border-purple-500/20 hover:border-gold/50",
        "shadow-xs hover:shadow-md hover:shadow-purple-950/20",
        "transition-all duration-300 ease-out hover:scale-[1.01] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {/* Halo de luz cósmica sutil */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/10 via-primary/10 to-gold/10 opacity-0 group-hover:opacity-100 transition-opacity blur-sm pointer-events-none"
      />

      {/* Luz Zenital */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-4 h-0.5 rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none opacity-40 group-hover:opacity-85 transition-opacity"
      />

      <div className="relative z-10 flex items-center gap-3.5 min-w-0">
        <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-purple-900/30 border border-purple-400/30 text-purple-300 group-hover:scale-105 group-hover:border-gold/50 transition-all shrink-0">
          <FileText className="w-4 h-4 text-purple-300 group-hover:text-gold transition-colors" />
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className="font-bold text-sm text-foreground tracking-tight group-hover:text-primary dark:group-hover:text-purple-300 transition-colors truncate">
            {title}
          </span>
          {subtitle && (
            <span className="text-[11px] text-muted-foreground truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-1 shrink-0 text-muted-foreground group-hover:text-gold transition-colors">
        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </button>
  )
}

/**
 * Botão PASSAPORTE ESPORTIVO (Universo GoPlay):
 * Curvas orgânicas, gradiente cósmico Serenity com toques de azul celestial e borda/halo ouro-violeta.
 */
export function ProfilePassportButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-purple-950/40 via-blue-950/20 to-secondary/60",
        "hover:from-purple-900/50 hover:via-blue-900/30 hover:to-secondary/80",
        "border border-purple-500/30 hover:border-gold/60",
        "shadow-sm hover:shadow-lg hover:shadow-purple-950/40",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-primary/60",
        className,
      )}
    >
      {/* Halo de luz cósmica */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600/15 via-blue-500/15 to-gold/15 opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none"
      />

      {/* Reflexo Especular Superior (Luz Zenital GoPlay) */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Cápsula do Ícone com Serenity + Acento Dourado */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/70 via-primary/40 to-blue-900/40 border border-purple-400/40 text-purple-200 shadow-sm group-hover:scale-110 group-hover:border-gold/60 transition-all shrink-0">
        <IdCard className="w-5 h-5 text-purple-300 group-hover:text-gold transition-colors" />
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-gold shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1.5 w-full">
          <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-primary dark:group-hover:text-purple-300 transition-colors line-clamp-2">
            {title}
          </span>
        </div>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}

/**
 * Botão MODO EVOLUÇÃO (Universo GoPlay):
 * Curvas orgânicas, energia de ascensão com Roxo Serenity + gradiente esmeralda cósmico e halo luminoso.
 */
export function ProfileEvolutionButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-emerald-950/25 via-secondary/70 to-purple-950/30",
        "hover:from-emerald-900/35 hover:via-secondary hover:to-purple-900/40",
        "border border-emerald-500/25 hover:border-gold/60",
        "shadow-sm hover:shadow-lg hover:shadow-emerald-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-emerald-500/60",
        className,
      )}
    >
      {/* Halo energético */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-gold/10 to-primary/15 opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none"
      />

      {/* Luz Zenital */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Ícone com cápsula orgânica */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-950/60 via-emerald-800/40 to-purple-950/40 border border-emerald-500/30 text-emerald-400 shadow-sm group-hover:scale-110 group-hover:border-gold/60 transition-all shrink-0">
        <TrendingUp className="w-5 h-5 text-emerald-400 group-hover:text-gold transition-colors" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-emerald-400 dark:group-hover:text-emerald-300 transition-colors line-clamp-2">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}

/**
 * Botão GOPLAY TIME CAPSULE (Universo GoPlay):
 * Cápsula majestosa em largura cheia, Roxo Serenity vibrante + aura Dourado Soft, badge brilhante e reflexo de vidro.
 */
export function ProfileTimeCapsuleButton({
  title,
  badgeText = "NOVO",
  onClick,
  className,
}: {
  title: string
  badgeText?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-between p-4 rounded-2xl w-full text-left select-none outline-none",
        "bg-gradient-to-r from-purple-950/60 via-purple-900/40 to-amber-950/30",
        "hover:from-purple-900/70 hover:via-primary/30 hover:to-amber-900/40",
        "border border-purple-400/40 hover:border-gold/70",
        "shadow-[0_4px_20px_rgba(124,58,237,0.2)] hover:shadow-[0_8px_28px_rgba(245,158,11,0.25)]",
        "transition-all duration-300 ease-out hover:scale-[1.015] active:scale-[0.985]",
        "focus-visible:ring-2 focus-visible:ring-gold/60",
        className,
      )}
    >
      {/* Halo dourado e roxo */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600/20 via-primary/20 to-gold/20 opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none"
      />

      {/* Luz Zenital GoPlay */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-4 h-1 rounded-full bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity"
      />

      <div className="relative z-10 flex items-center gap-3.5 min-w-0">
        <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-900/80 via-primary/40 to-amber-900/40 border border-gold/50 shadow-md group-hover:scale-110 transition-transform shrink-0">
          <Lock className="w-5 h-5 text-gold fill-gold/20" />
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className="font-extrabold text-base text-foreground tracking-tight group-hover:text-gold transition-colors truncate">
            {title}
          </span>
          <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
            <Sparkles className="w-3 h-3 text-gold/70" /> Cápsula de memórias
            preservadas
          </span>
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2 shrink-0">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-gradient-to-r from-amber-400/20 via-gold/30 to-yellow-500/20 text-gold border border-gold/40 shadow-xs">
          <Sparkles className="w-2.5 h-2.5 text-gold animate-pulse" />
          {badgeText}
        </span>
        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-gold group-hover:translate-x-0.5 transition-all" />
      </div>
    </button>
  )
}

/**
 * Botão LINHA DO TEMPO (Universo GoPlay):
 * Barra fluida ultra-arredondada, translúcida com reflexo suave, ícone Serenity e micro-interação.
 */
export function ProfileTimelineButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-between p-3.5 px-4 rounded-2xl w-full text-left select-none outline-none",
        "bg-gradient-to-r from-purple-950/20 via-secondary/60 to-secondary/30",
        "hover:from-purple-900/30 hover:via-secondary hover:to-purple-950/30",
        "border border-purple-500/20 hover:border-purple-400/50",
        "shadow-xs hover:shadow-md hover:shadow-purple-950/20",
        "transition-all duration-300 ease-out hover:scale-[1.01] active:scale-[0.99]",
        "focus-visible:ring-2 focus-visible:ring-primary/60",
        className,
      )}
    >
      {/* Halo sutil */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-500/10 to-gold/10 opacity-0 group-hover:opacity-100 transition-opacity blur-sm pointer-events-none"
      />

      {/* Luz Zenital */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-0.5 rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none opacity-40 group-hover:opacity-80 transition-opacity"
      />

      <div className="relative z-10 flex items-center gap-3 min-w-0">
        <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-purple-900/30 border border-purple-400/25 text-purple-300 group-hover:scale-105 group-hover:border-gold/40 transition-all shrink-0">
          <History className="w-4 h-4 text-purple-300 group-hover:text-gold transition-colors" />
        </div>
        <div className="flex flex-col items-start min-w-0">
          <span className="font-bold text-sm text-foreground tracking-tight group-hover:text-primary transition-colors truncate">
            {title}
          </span>
          {subtitle && (
            <span className="text-[11px] text-muted-foreground truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-1 shrink-0 text-muted-foreground group-hover:text-gold transition-colors">
        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </button>
  )
}

/**
 * Botão BOT DA VERDADE (Universo GoPlay / IA):
 * Alta intensidade cósmica, Roxo Serenity profundo com acento carmesim nobre e dourado, cápsula holográfica.
 */
export function ProfileBotTruthButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-rose-950/30 via-purple-950/40 to-secondary/60",
        "hover:from-rose-900/40 hover:via-purple-900/50 hover:to-secondary/80",
        "border border-rose-500/30 hover:border-gold/60",
        "shadow-sm hover:shadow-lg hover:shadow-rose-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-rose-500/60",
        className,
      )}
    >
      {/* Halo de luz com tonalidade mística */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-rose-600/15 via-purple-600/15 to-gold/15 opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none"
      />

      {/* Luz Zenital */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-rose-300/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Cápsula do Ícone com robô IA e aura brilhante */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-950/60 via-purple-900/50 to-rose-800/40 border border-rose-400/40 text-rose-300 shadow-sm group-hover:scale-110 group-hover:border-gold/60 transition-all shrink-0">
        <Bot className="w-5 h-5 text-rose-400 group-hover:text-gold transition-colors" />
        <span className="absolute -top-1 -right-1 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
        </span>
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-rose-400 dark:group-hover:text-rose-300 transition-colors line-clamp-2">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}

/**
 * Botão AI AVATAR (Universo GoPlay / IA):
 * Visual estelar 3D com Roxo Serenity radiante, acentos ciano-galácticos e halo de ouro soft.
 */
export function ProfileAiAvatarButton({
  title,
  subtitle,
  onClick,
  className,
}: {
  title: string
  subtitle?: string
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-start gap-2.5 p-3 sm:p-3.5 rounded-2xl w-full text-left select-none outline-none min-h-[72px] h-full",
        "bg-gradient-to-br from-purple-950/40 via-cyan-950/20 to-secondary/60",
        "hover:from-purple-900/50 hover:via-cyan-900/30 hover:to-secondary/80",
        "border border-cyan-500/30 hover:border-gold/60",
        "shadow-sm hover:shadow-lg hover:shadow-cyan-950/30",
        "transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98]",
        "focus-visible:ring-2 focus-visible:ring-cyan-500/60",
        className,
      )}
    >
      {/* Halo de luz galáctica */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/15 via-cyan-400/15 to-gold/15 opacity-0 group-hover:opacity-100 transition-opacity blur-md pointer-events-none"
      />

      {/* Luz Zenital */}
      <span
        aria-hidden="true"
        className="absolute top-0.5 inset-x-3 h-1 rounded-full bg-gradient-to-r from-transparent via-cyan-200/40 to-transparent pointer-events-none opacity-40 group-hover:opacity-90 transition-opacity"
      />

      {/* Cápsula do Ícone com faíscas estelares */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/70 via-cyan-900/40 to-indigo-900/40 border border-cyan-400/40 text-cyan-300 shadow-sm group-hover:scale-110 group-hover:border-gold/60 transition-all shrink-0">
        <Sparkles className="w-5 h-5 text-cyan-300 group-hover:text-gold transition-colors" />
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-gold shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1 overflow-hidden">
        <span className="font-bold text-xs sm:text-sm text-foreground tracking-tight leading-snug group-hover:text-cyan-400 dark:group-hover:text-cyan-300 transition-colors line-clamp-2">
          {title}
        </span>
        {subtitle && (
          <span className="text-[10.5px] sm:text-[11px] text-muted-foreground leading-tight line-clamp-2 mt-0.5 break-words">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="hidden sm:block w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}
