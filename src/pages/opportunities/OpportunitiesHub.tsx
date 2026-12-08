// Central de Oportunidades — Onda 2 — hub público com os TRÊS CAMINHOS do
// pedido do usuário: (1) encontrar oportunidades esportivas; (2) "meu time
// está procurando atletas"; (3) encontrar equipes e atletas pelo Goplay
// Match. Design premium Roxo Serenity + Dourado Soft, mobile/PWA primeiro.
// Estados vazios HONESTOS: indicadores vêm do banco (hoje: zero) — nada
// fictício. Sem alterar o logotipo Goplay.
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Search,
  Users,
  Target,
  ShieldCheck,
  Sparkles,
  FileText,
} from "lucide-react"
import { supabase } from "@/lib/supabase/client"
import { GoldLinkCard, GoldSoftButton } from "./opportunity-visuals"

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
      to: "/oportunidades/candidaturas",
      icon: FileText,
      title: "Minhas Candidaturas",
      description: "Acompanhe o status e o histórico do que você enviou.",
      count: undefined as number | undefined,
      countLabel: "candidaturas suas",
    },
    {
      to: "/oportunidades/lista",
      icon: Search,
      title: "Buscar vagas",
      description: "Peneiras, bolsas e vagas verificadas.",
      count: stats?.oportunidades,
      countLabel: "vagas ativas",
    },
    {
      to: "/oportunidades/meu-time-procura",
      icon: Users,
      title: "Time busca atletas",
      description: "Publique a vaga do elenco grátis.",
      count: stats?.equipes,
      countLabel: "times buscando",
    },
    {
      to: "/oportunidades/meus-matches",
      icon: Target,
      title: "Goplay Match",
      description: "Sugestões compatíveis com seu perfil.",
      count: stats?.atletas,
      countLabel: "atletas disponíveis",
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
            Oportunidades em{" "}
            <span className="text-amber-300">todos os esportes</span>
          </h1>
          <p className="mx-auto max-w-xl text-sm text-purple-200/80">
            Escolha um caminho. Anúncios verificados e gratuitos.
          </p>
        </header>

        <section
          aria-label="Caminhos da Central de Oportunidades"
          className="mt-8 space-y-4"
        >
          {paths.map((p) => (
            <GoldLinkCard
              key={p.to}
              to={p.to}
              icon={
                <p.icon className="h-5 w-5 text-amber-200" aria-hidden="true" />
              }
              title={p.title}
              subtitle={p.description}
              ariaLabel={p.title}
              className="motion-safe:hover:-translate-y-0.5"
            >
              <span className="pt-1 text-xs font-semibold text-amber-200/90">
                {typeof p.count === "number" ? p.count : "…"} {p.countLabel}
              </span>
            </GoldLinkCard>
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
          <GoldSoftButton
            onClick={() => navigate("/")}
            ariaLabel="Voltar ao Goplay"
          >
            Voltar ao Goplay
          </GoldSoftButton>
        </div>
      </main>
    </div>
  )
}
