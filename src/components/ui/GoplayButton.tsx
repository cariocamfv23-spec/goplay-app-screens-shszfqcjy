import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"

/**
 * SISTEMA CENTRAL DE BOTÕES GOPLAY
 * - Cores oficiais: Roxo Serenity (#7c3aed / #8b5cf6 / #c084fc) + Dourado Soft (#fbbf24 / #f59e0b).
 * - Formas orgânicas ultra-arredondadas (rounded-full / rounded-2xl).
 * - Luz zenital e especular superior.
 * - Halo cósmico suave e micro-interação ao toque (scale-down no press).
 * - Hierarquia completa:
 *   1. primary: Goplay Action principal (PUBLICAR, SALVAR, CONTINUAR, MENSAGEM)
 *   2. gold: Destaque especial / conquistas / premium / Passaporte
 *   3. secondary: Vidro translúcido Serenity, integrado
 *   4. outline: Borda refinada com fundo sutil
 *   5. ghost: Ação discreta sem competir
 *   6. live: Go Live (🔴 transmissão ao vivo)
 *   7. alert / destructive: Encerrar, excluir, recusar, cancelar (vermelho profundo, sem usar roxo/ouro)
 *   8. success: Aprovar, autorizar, confirmar (verde esmeralda)
 */
export const goplayButtonVariants = cva(
  "group relative inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold select-none outline-none transition-all duration-300 ease-out cursor-pointer focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.96] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // 1. GOPLAY ACTION (Primário)
        primary: cn(
          "bg-gradient-to-r from-purple-700 via-primary to-purple-600 text-white",
          "hover:from-purple-600 hover:via-purple-500 hover:to-indigo-600",
          "border border-purple-400/40 hover:border-gold/60",
          "shadow-[0_4px_18px_rgba(124,58,237,0.32)] hover:shadow-[0_6px_24px_rgba(124,58,237,0.48)]",
          "active:shadow-[0_2px_10px_rgba(124,58,237,0.3)]",
        ),
        // 2. GOLD ACTION (Dourado Soft)
        gold: cn(
          "bg-gradient-to-r from-amber-300 via-gold to-yellow-500 text-amber-950 font-black",
          "hover:from-yellow-200 hover:via-amber-300 hover:to-amber-400",
          "border border-amber-200/70 hover:border-white/80",
          "shadow-[0_4px_18px_rgba(245,158,11,0.35)] hover:shadow-[0_6px_24px_rgba(245,158,11,0.55)]",
        ),
        // 3. SECUNDÁRIO (Vidro Serenity)
        secondary: cn(
          "bg-secondary/75 text-foreground hover:bg-secondary hover:text-foreground",
          "border border-border/70 hover:border-primary/40",
          "shadow-xs hover:shadow-sm backdrop-blur-sm",
        ),
        // 4. OUTLINE
        outline: cn(
          "border border-border/80 bg-background/80 hover:bg-secondary/60 text-foreground hover:text-foreground hover:border-primary/50",
          "shadow-xs backdrop-blur-sm",
        ),
        // 5. GHOST
        ghost: cn(
          "text-muted-foreground hover:text-foreground",
          "hover:bg-purple-500/10 border border-transparent hover:border-purple-500/20",
        ),
        // 6. LIVE (Go Live / Transmitir)
        live: cn(
          "bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white font-bold",
          "hover:from-red-500 hover:via-rose-500 hover:to-red-600",
          "border border-red-400/60 shadow-[0_0_20px_rgba(220,38,38,0.5)] hover:shadow-[0_0_28px_rgba(220,38,38,0.7)]",
        ),
        // 7. DESTRUTIVO / ALERTA (Excluir, Cancelar, Encerrar, Recusar)
        destructive: cn(
          "bg-gradient-to-r from-red-600 via-red-500 to-rose-600 text-white",
          "hover:from-red-500 hover:via-red-600 hover:to-rose-700",
          "border border-red-400/40 shadow-[0_4px_16px_rgba(239,68,68,0.3)] hover:shadow-[0_6px_22px_rgba(239,68,68,0.45)]",
        ),
        // 8. SUCESSO / APROVAR
        success: cn(
          "bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white font-bold",
          "hover:from-emerald-500 hover:via-emerald-600 hover:to-teal-700",
          "border border-emerald-400/40 shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_22px_rgba(16,185,129,0.45)]",
        ),
      },
      size: {
        sm: "h-9 px-3.5 text-xs font-semibold rounded-full",
        md: "h-11 px-5 text-sm font-bold rounded-full",
        lg: "h-13 px-7 text-base font-extrabold rounded-full",
        icon: "h-11 w-11 p-0 rounded-full justify-center",
        "icon-sm": "h-9 w-9 p-0 rounded-full justify-center",
        "icon-lg": "h-13 w-13 p-0 rounded-full justify-center",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
)

export interface GoplayButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof goplayButtonVariants> {
  asChild?: boolean
  loading?: boolean
  glow?: boolean
  zenith?: boolean
  iconLeft?: React.ReactNode
  iconRight?: React.ReactNode
}

export const GoplayButton =
  React.forwardRef<HTMLButtonElement, GoplayButtonProps>(
    (
      {
        className,
        variant = "primary",
        size = "md",
        asChild = false,
        loading = false,
        glow,
        zenith = true,
        iconLeft,
        iconRight,
        children,
        disabled,
        ...props
      },
      ref,
    ) => {
      const shouldGlow =
        glow ??
        (variant === "primary" || variant === "gold" || variant === "live")
      const isGold = variant === "gold"
      const Comp = asChild ? Slot : "button"

      return (
        <Comp
          ref={ref}
          type={asChild ? undefined : "button"}
          disabled={disabled || loading}
          className={cn(goplayButtonVariants({ variant, size, className }))}
          {...props}
        >
          {/* Halo de luz cósmica */}
          {shouldGlow && (
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 rounded-full blur-md opacity-35 pointer-events-none transition-opacity duration-300 group-hover:opacity-75",
                isGold
                  ? "bg-gradient-to-r from-amber-400 via-gold to-yellow-500"
                  : variant === "live"
                    ? "bg-red-500"
                    : variant === "destructive"
                      ? "bg-rose-600"
                      : "bg-gradient-to-r from-purple-600 via-primary to-gold/40",
              )}
            />
          )}

          {/* Luz Zenital especular superior (relevo 3D orgânico) */}
          {zenith &&
            (variant === "primary" ||
              variant === "gold" ||
              variant === "live" ||
              variant === "destructive" ||
              variant === "success") && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-0.5 inset-x-3 h-1 rounded-full pointer-events-none opacity-45 group-hover:opacity-90 transition-opacity",
                  isGold
                    ? "bg-gradient-to-r from-transparent via-white/70 to-transparent"
                    : "bg-gradient-to-r from-transparent via-white/40 to-transparent",
                )}
              />
            )}

          {/* Conteúdo */}
          <span className="relative z-10 inline-flex items-center justify-center gap-2">
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              iconLeft
            )}
            {children}
            {!loading && iconRight}
          </span>
        </Comp>
      )
    },
  )

GoplayButton.displayName = "GoplayButton"
