// Central de Oportunidades — Onda 2 — casca visual e badges compartilhados
// das telas do Goplay Match (Roxo Serenity #7C6BAF + Dourado Soft #C9A45C).
// Sem dado fictício: badges refletem exatamente o estado do banco.
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type {
  InterestStatus,
  SeekingStatus,
  TeamVerificationState,
} from "@/services/sport-match"
import {
  INTEREST_STATUS_LABELS,
  SEEKING_STATUS_LABELS,
  VERIFICATION_LABELS,
} from "@/services/sport-match"

export function MatchPageShell(props: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#150e28] via-[#1c1338] to-[#120c22] text-purple-50">
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6">
        <Link
          to="/oportunidades"
          className="inline-flex items-center gap-1 text-sm text-purple-200/80 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
          aria-label="Voltar para a Central de Oportunidades"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Central de Oportunidades
        </Link>
        <header className="mt-4 space-y-1">
          <h1 className="text-xl font-bold sm:text-2xl">{props.title}</h1>
          <p className="text-sm text-purple-200/80">{props.subtitle}</p>
        </header>
        <div className="mt-6 space-y-4">{props.children}</div>
      </main>
    </div>
  )
}

const STATUS_BADGE_STYLES: Record<SeekingStatus, string> = {
  ativa: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  pausada: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  encerrada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
  expirada: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
}

export function SeekingStatusBadge({ status }: { status: SeekingStatus }) {
  return (
    <Badge variant="outline" className={STATUS_BADGE_STYLES[status]}>
      {SEEKING_STATUS_LABELS[status] ?? status}
    </Badge>
  )
}

const VERIFICATION_BADGE_STYLES: Record<TeamVerificationState, string> = {
  aguardando_verificacao: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  verificada: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejeitada: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  suspensa: "bg-orange-500/15 text-orange-300 border-orange-500/30",
}

export function VerificationBadge({ state }: { state: TeamVerificationState }) {
  return (
    <Badge variant="outline" className={VERIFICATION_BADGE_STYLES[state]}>
      {VERIFICATION_LABELS[state] ?? state}
    </Badge>
  )
}

const INTEREST_BADGE_STYLES: Record<InterestStatus, string> = {
  enviado: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  aceito: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  recusado: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  cancelado: "bg-zinc-500/15 text-zinc-300 border-zinc-500/30",
}

export function InterestStatusBadge({ status }: { status: InterestStatus }) {
  return (
    <Badge variant="outline" className={INTEREST_BADGE_STYLES[status]}>
      {INTEREST_STATUS_LABELS[status] ?? status}
    </Badge>
  )
}

export const LEVEL_OPTIONS = [
  { value: "profissional", label: "Profissional" },
  { value: "semiprofissional", label: "Semiprofissional" },
  { value: "amador", label: "Amador" },
  { value: "recreativo", label: "Recreativo" },
  { value: "escolar", label: "Escolar" },
  { value: "universitario", label: "Universitário" },
] as const

export const SPORT_OPTIONS = [
  "Futebol",
  "Futsal",
  "Basquete",
  "Vôlei",
  "Vôlei de praia",
  "Handebol",
  "Rugby",
  "Beach tênis",
  "Padel",
  "Natação",
  "Atletismo",
  "Tênis",
  "Judô",
  "Jiu-Jitsu",
  "Artes marciais",
  "Ciclismo",
  "Ginástica",
  "Esportes paralímpicos",
] as const

export const CATEGORY_OPTIONS = [
  { value: "sub_13", label: "Sub-13" },
  { value: "sub_15", label: "Sub-15" },
  { value: "sub_17", label: "Sub-17" },
  { value: "sub_20", label: "Sub-20" },
  { value: "adulto", label: "Adulto" },
  { value: "master", label: "Master (30+)" },
] as const

export function categoryLabel(value: string | null | undefined): string {
  if (!value) return ""
  return (
    CATEGORY_OPTIONS.find((option) => option.value === value)?.label ?? value
  )
}

export const GENDER_OPTIONS = [
  { value: "masculino", label: "Masculino" },
  { value: "feminino", label: "Feminino" },
  { value: "misto", label: "Misto" },
] as const

export function genderLabel(value: string | null | undefined): string {
  if (!value) return ""
  return GENDER_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export const TEAM_TYPE_OPTIONS = [
  { value: "profissional", label: "Profissional" },
  { value: "amadora", label: "Amadora" },
  { value: "veterana", label: "Veterana" },
  { value: "universitaria", label: "Universitária" },
  { value: "recreativa", label: "Recreativa" },
] as const

export function teamTypeLabel(value: string | null | undefined): string {
  if (!value) return ""
  return (
    TEAM_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value
  )
}

export const COMPENSATION_OPTIONS = [
  { value: "voluntario", label: "Voluntariado (sem remuneração)" },
  { value: "ajuda_de_custo", label: "Ajuda de custo" },
  { value: "bolsa", label: "Bolsa / apoio" },
  { value: "a_combinar", label: "A combinar" },
] as const

export const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
