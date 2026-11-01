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
        "group relative flex items-center justify-start gap-3 p-3.5 rounded-2xl w-full text-left select-none outline-none",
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
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-900/60 via-primary/30 to-purple-800/40 border border-purple-400/30 text-purple-300 shadow-sm group-hover:scale-110 transition-transform">
        <BarChart2 className="w-5 h-5 text-primary dark:text-purple-300" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1">
        <span className="font-bold text-sm text-foreground tracking-tight group-hover:text-primary transition-colors">
          {title}
        </span>
        {subtitle && (
          <span className="text-[11px] text-muted-foreground truncate">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="w-3.5 h-3.5 text-purple-400/40 group-hover:text-purple-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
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
        "group relative flex items-center justify-start gap-3 p-3.5 rounded-2xl w-full text-left select-none outline-none",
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

      {/* Ícone com cápsula orgânica Dourado Soft */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-950/60 via-amber-800/40 to-yellow-900/30 border border-gold/40 text-gold shadow-sm group-hover:scale-110 transition-transform">
        <Trophy className="w-5 h-5 text-gold fill-gold/20" />
      </div>

      <div className="flex flex-col items-start min-w-0 flex-1">
        <span className="font-bold text-sm text-foreground tracking-tight group-hover:text-gold transition-colors">
          {title}
        </span>
        {subtitle && (
          <span className="text-[11px] text-muted-foreground truncate">
            {subtitle}
          </span>
        )}
      </div>

      <Sparkles className="w-3.5 h-3.5 text-gold/40 group-hover:text-gold opacity-0 group-hover:opacity-100 transition-all shrink-0" />
    </button>
  )
}
