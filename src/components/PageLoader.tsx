import { useState, useEffect } from "react"
import { Logo } from "@/components/Logo"
import { AppIcon } from "@/components/AppIcon"

const phrases = [
  "A grandeza exige tempo...",
  "Preparando o seu palco...",
  "O suor de hoje é a vitória de amanhã...",
  "Entrando em campo...",
  "Ajustando os detalhes finais...",
  "O seu esporte, levado a sério...",
]

/**
 * PageLoader — fallback de carregamento do React.lazy.
 *
 * Versão "instantânea" para navegação entre abas: sem animações longas
 * (fade/zoom/slide de 700–1000 ms) nem frases rotativas, que faziam cada
 * troca de rota parecer lenta. A arte completa (AppIcon, logo, frases)
 * continua reservada para o Splash de entrada.
 *
 * Uso de timer curto (160 ms) para a frase: evita flash de conteúdo vazio
 * em telas que ficam carregando por mais tempo (ex: ProtectedRoute na
 * hidratação da sessão), sem introduzir atraso perceptível na navegação.
 */
export const PageLoader = () => {
  const [phrase, setPhrase] = useState("")

  useEffect(() => {
    const timer = window.setTimeout(
      () => setPhrase(phrases[Math.floor(Math.random() * phrases.length)]),
      160,
    )
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background relative overflow-hidden">
      <div className="relative z-10 flex flex-col items-center gap-5">
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-background/50 flex items-center justify-center border border-border/50 shadow-xl backdrop-blur-sm z-20 relative">
            {/* Enable Seasonal Elements for Splash Screen */}
            <AppIcon className="w-16 h-16" enableSeasonal={true} />
          </div>
        </div>

        <Logo variant="text" className="text-4xl" />

        <div className="mt-1 flex gap-1">
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]"></div>
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce"></div>
        </div>

        {phrase && (
          <p className="mt-4 text-sm font-medium text-muted-foreground text-center animate-pulse px-6">
            {phrase}
          </p>
        )}
      </div>
    </div>
  )
}
