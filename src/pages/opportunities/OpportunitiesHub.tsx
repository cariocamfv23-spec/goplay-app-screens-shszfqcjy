// Central de Oportunidades — Onda 2 — hub público com os TRÊS CAMINHOS do
// pedido do usuário: (1) encontrar oportunidades esportivas; (2) "meu time
// está procurando atletas"; (3) encontrar equipes e atletas pelo Goplay
// Match. Design premium Roxo Serenity + Dourado Soft, mobile/PWA primeiro.
// Estados vazios HONESTOS: indicadores vêm do banco (hoje: zero) — nada
// fictício. Sem alterar o logotipo Goplay.
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowRight,
  Search,
  Users,
  Target,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase/client"

interface PublicStats {
  oportunidades: number
  equipes: number
  atletas: number
}

export default function OpportunitiesHub() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<PublicStats | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      // Contagens REAIS do banco — listagem pública (RLS: publicadas).
      const [opp, teams, athletes] = await Promise.all([
        supabase
          .from("sport_opportunities")
          .select("id", { count: "exact", head: true })
          .eq("status", "publicada"),
        supabase
          .from("sport_team_seekings")
          .select("id", { count: "exact", head: true })
          .eq("status", "ativa")
          .eq("verification_state", "verificada"),
        supabase
          .from("sport_athlete_seekings")
          .select("id", { count: "exact", head: true })
          .eq("status", "ativa"),
      ])
      if (!active) return
      setStats({
        oportunidades: opp.count ?? 0,
        equipes: teams.count ?? 0,
        atletas: athletes.count ?? 0,
      })
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  const paths = [
    {
      to: "/oportunidades/lista",
      icon: Search,
      title: "Encontrar oportunidades esportivas",
      description:
        "Peneiras, bolsas, recrutamento, vagas, patrocínios, projetos e programas de formação — em todos os esportes, verificadas pela equipe Goplay.",
      count: stats?.oportunidades,
      countLabel: "oportunidades publicadas",
      tone: "from-purple-600/90 to-purple-900",
      ring: "ring-amber-300/40",
    },
    {
      to: "/oportunidades/meu-time-procura",
      icon: Users,
      title: "Meu time está procurando atletas",
      description:
        "Publique gratuitamente a necessidade do seu elenco: modalidade, posição correta, categoria, treinos e o que o time oferece.",
      count: stats?.equipes,
      countLabel: "equipes procurando",
      tone: "from-amber-500/90 to-amber-700",
      ring: "ring-purple-400/40",
    },
    {
      to: "/oportunidades/meus-matches",
      icon: Target,
      title: "Encontrar equipes e atletas pelo Goplay Match",
      description:
        "O motor de compatibilidade cruza modalidade, posição, categoria, nível, cidade e disponibilidade — e mostra os motivos de cada sugestão.",
      count: stats?.atletas,
      countLabel: "atletas se oferecendo",
      tone: "from-purple-800/90 to-amber-800",
      ring: "ring-amber-300/40",
    },
  ]

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#150e28] via-[#1c1338] to-[#120c22] text-purple-50">
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:pt-10">
        <header className="space-y-3 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Central de Oportunidades
          </p>
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">
            Conectando atletas, equipes, técnicos e organizações em{" "}
            <span className="text-amber-300">todos os esportes</span>
          </h1>
          <p className="mx-auto max-w-xl text-sm text-purple-200/80">
            Escolha um caminho abaixo. Anúncios verificados pela equipe Goplay,
            gratuitos para atletas e equipes amadoras.
          </p>
        </header>

        <section
          aria-label="Caminhos da Central de Oportunidades"
          className="mt-8 space-y-4"
        >
          {paths.map((p) => (
            <Link
              key={p.to}
              to={p.to}
              className={`block rounded-2xl bg-gradient-to-br ${p.tone} p-5 ring-1 ${p.ring} shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 hover:brightness-110 motion-safe:transition`}
              aria-label={p.title}
            >
              <div className="flex items-start gap-4">
                <span className="rounded-xl bg-white/10 p-3" aria-hidden="true">
                  <p.icon className="h-6 w-6 text-white" />
                </span>
                <div className="flex-1 space-y-1">
                  <h2 className="flex items-center gap-2 font-bold text-white">
                    {p.title}
                    <ArrowRight
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  </h2>
                  <p className="text-sm text-white/85">{p.description}</p>
                  <p className="pt-1 text-xs font-semibold text-white/70">
                    {typeof p.count === "number" ? p.count : "…"} {p.countLabel}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </section>

        <section
          aria-label="Verificação e segurança"
          className="mt-8 rounded-2xl border border-purple-400/20 bg-white/5 p-5"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-5 w-5 text-amber-300"
              aria-hidden="true"
            />
            <h2 className="font-semibold">Verificação e segurança</h2>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-purple-200/80">
            <li>
              • Anúncios passam por verificação de legitimidade antes de
              aparecer.
            </li>
            <li>• Telefone, endereço e documentos nunca são publicados.</li>
            <li>• Menores: contato só com consentimento do responsável.</li>
            <li>
              • Cada anúncio tem botão de denúncia (anúncio falso, fraude,
              assédio).
            </li>
          </ul>
        </section>

        <div className="mt-8 text-center">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="text-purple-200 hover:text-white"
          >
            Voltar ao Goplay
          </Button>
        </div>
      </main>
    </div>
  )
}
