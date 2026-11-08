import type { PostItem } from "@/services/feed"
import { MotionGalleryAthlete } from "./motion-gallery-types"
import { SideCard } from "./MotionGallerySideCard"

export interface MotionGalleryCoreItem {
  post: PostItem
  idx: number
}

export interface MotionGalleryCoreProps {
  athlete: MotionGalleryAthlete
  activePost: PostItem | null
  sportEmoji: string
  onSelectPost: (post: any) => void
  leftPosts: MotionGalleryCoreItem[]
  rightPosts: MotionGalleryCoreItem[]
  activeIndex: number
  onCardClick: (post: PostItem, idx: number) => void
}

export function MotionGalleryCore({
  athlete,
  activePost,
  sportEmoji,
  onSelectPost,
  leftPosts,
  rightPosts,
  activeIndex,
  onCardClick,
}: MotionGalleryCoreProps) {
  return (
    <div className="relative z-10 px-3 sm:px-6 py-6 md:py-8 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-4">
      {/* COLUNA ESQUERDA (cards verticais com cantos arredondados e borda luminosa sutil) */}
      <div className="hidden lg:flex flex-col gap-3 w-40 xl:w-44 flex-shrink-0">
        {leftPosts.map(({ post, idx }) => (
          <SideCard
            key={post.id}
            post={post}
            isActive={idx === activeIndex}
            onClick={() => onCardClick(post, idx)}
          />
        ))}
        {leftPosts.length === 0 && (
          <div className="h-44 rounded-2xl border border-dashed border-purple-500/15 bg-purple-950/10 flex items-center justify-center p-3 text-center">
            <span className="text-[11px] text-purple-300/40">Goplay Arena</span>
          </div>
        )}
      </div>

      {/* NÚCLEO CENTRAL CIRCULAR COM ANÉIS CONCÊNTRICOS LUMINOSOS E CHIPS DECORATIVOS */}
      <div className="relative flex-1 flex flex-col items-center justify-center w-full max-w-[380px] sm:max-w-[440px] md:max-w-[480px]">
        <div className="relative w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] md:w-[380px] md:h-[380px] flex items-center justify-center">
          {/* ANEL EXTERNO: ROXO/VIOLETA SERENITY COM ROTAÇÃO ORBITAL SUAVE */}
          <div
            className="absolute inset-0 rounded-full border border-purple-500/40 shadow-[0_0_25px_rgba(168,85,247,0.35)] motion-safe:animate-[spin_40s_linear_infinite]"
            style={{
              background:
                "radial-gradient(circle, transparent 65%, rgba(147, 51, 234, 0.08) 85%, rgba(168, 85, 247, 0.22) 100%)",
            }}
          >
            {/* CHIP DECORATIVO 1 (Topo-Esquerda): Estrela / Sparkle Roxo */}
            <div
              className="absolute -top-3.5 left-8 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-purple-800 to-[#1f0f38] border border-purple-400/70 shadow-[0_0_15px_rgba(192,132,252,0.6)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              title="Energia Serenity GoPlay"
            >
              <span className="text-purple-200 text-xs">✦</span>
            </div>

            {/* CHIP DECORATIVO 4 (Baixo-Direita): Sparkles Roxo */}
            <div
              className="absolute -bottom-3.5 right-8 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-purple-800 to-[#1f0f38] border border-purple-400/70 shadow-[0_0_15px_rgba(192,132,252,0.6)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              title="Evolução do Atleta"
            >
              <span className="text-purple-200 text-xs">✨</span>
            </div>
          </div>

          {/* ANEL INTERMEDIÁRIO: DOURADO SOFT / ÂMBAR COM ROTAÇÃO ORBITAL REVERSA SUAVE */}
          <div
            className="absolute inset-4 sm:inset-5 md:inset-6 rounded-full border border-amber-400/50 shadow-[0_0_30px_rgba(245,158,11,0.35)] motion-safe:animate-[spin_32s_linear_infinite_reverse]"
            style={{
              background:
                "radial-gradient(circle, transparent 68%, rgba(217, 119, 6, 0.06) 88%, rgba(245, 158, 11, 0.2) 100%)",
            }}
          >
            {/* CHIP DECORATIVO 2 (Topo-Direita): Ícone Alvo Dourado */}
            <div
              className="absolute -top-3 right-8 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-amber-600 to-[#2c1a06] border border-amber-300/80 shadow-[0_0_15px_rgba(251,191,36,0.7)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              title="Foco & Metas"
            >
              <span className="text-amber-200 text-xs">🎯</span>
            </div>

            {/* CHIP DECORATIVO 3 (Baixo-Esquerda): Ajustes / Nível Dourado */}
            <div
              className="absolute -bottom-3 left-8 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-amber-600 to-[#2c1a06] border border-amber-300/80 shadow-[0_0_15px_rgba(251,191,36,0.7)] flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              title="Performance"
            >
              <span className="text-amber-200 text-xs">⚡</span>
            </div>
          </div>

          {/* AURA RESIDUAL NÚCLEO */}
          <div className="absolute inset-10 sm:inset-12 md:inset-14 rounded-full bg-gradient-to-tr from-purple-600/25 via-amber-400/20 to-purple-500/25 blur-md pointer-events-none" />

          {/* GRANDE CÍRCULO CENTRAL: FOTO / MÍDIA ATIVA DO ATLETA + IDENTIDADE SINCRONIZADA */}
          <div
            onClick={() => {
              if (activePost) {
                onSelectPost(activePost)
              }
            }}
            className="relative z-10 w-[200px] h-[200px] sm:w-[240px] sm:h-[240px] md:w-[270px] md:h-[270px] rounded-full overflow-hidden cursor-pointer group border-2 border-amber-400/60 shadow-[0_0_35px_rgba(245,158,11,0.4)] transition-all duration-300 hover:scale-[1.02] hover:border-amber-300"
          >
            {activePost && activePost.media && activePost.media[0] ? (
              <img
                src={activePost.media[0]}
                alt={athlete.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(e) => {
                  if (athlete.avatar) {
                    e.currentTarget.src = athlete.avatar
                  }
                }}
              />
            ) : athlete.avatar ? (
              <img
                src={athlete.avatar}
                alt={athlete.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-tr from-purple-900 via-indigo-950 to-black flex items-center justify-center">
                <span className="text-5xl font-black text-amber-300">
                  {athlete.name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}

            {/* Degradê cinematográfico escuro na base */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

            {/* Selo Goplay e Ícone da Modalidade Sincronizados no Topo do Círculo */}
            <div className="absolute top-3 inset-x-0 flex items-center justify-center gap-1.5 px-3">
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md border border-purple-400/30 rounded-full px-2.5 py-0.5 shadow-md">
                <span className="text-[10px] font-bold text-amber-200">
                  GOPLAY
                </span>
                <span className="text-[10px] text-purple-300">•</span>
                <span className="text-xs">{sportEmoji}</span>
              </div>
            </div>

            {/* Rodapé Interno do Círculo com Nome, Posição e Métricas Reais do Post */}
            <div className="absolute bottom-3 inset-x-3 text-center flex flex-col items-center">
              <span className="text-xs sm:text-sm font-black text-white drop-shadow-md truncate max-w-[90%]">
                {athlete.name}
              </span>
              <span className="text-[10px] text-amber-300/90 font-medium capitalize truncate max-w-[85%]">
                {athlete.position || athlete.sport || "Atleta GoPlay"}
              </span>

              {activePost && (
                <div className="flex items-center justify-center gap-3 mt-1 text-[11px] text-white/90 drop-shadow">
                  <span className="flex items-center gap-1 font-semibold">
                    ❤️ {activePost.likesCount}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-amber-200">
                    💬 {activePost.commentsCount}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Legenda do Post Ativo */}
        {activePost && activePost.content && (
          <p
            onClick={() => onSelectPost(activePost)}
            className="mt-3 text-center text-xs text-purple-200/80 max-w-[280px] sm:max-w-[340px] truncate cursor-pointer hover:text-amber-200 transition-colors"
            title={activePost.content}
          >
            "{activePost.content}"
          </p>
        )}
      </div>

      {/* COLUNA DIREITA */}
      <div className="hidden lg:flex flex-col gap-3 w-40 xl:w-44 flex-shrink-0">
        {rightPosts.map(({ post, idx }) => (
          <SideCard
            key={post.id}
            post={post}
            isActive={idx === activeIndex}
            onClick={() => onCardClick(post, idx)}
          />
        ))}
        {rightPosts.length === 0 && (
          <div className="h-44 rounded-2xl border border-dashed border-amber-500/15 bg-amber-950/10 flex items-center justify-center p-3 text-center">
            <span className="text-[11px] text-amber-300/40">
              Destaques Reais
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
