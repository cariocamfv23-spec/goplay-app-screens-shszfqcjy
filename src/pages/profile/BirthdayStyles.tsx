/**
 * Animações da celebração de aniversário (GoPlay).
 *
 * Injetadas via <style> dentro do Dialog para conviver com o encapsulamento
 * do Radix. Classe mestre: .bday-animated (ou .bday-reduced-motion quando o
 * usuário prefere movimento reduzido). Todas as animações do pôster Double
 * Exposure e do painel compacto têm fallback em @media (prefers-reduced-motion: reduce).
 */
export function BirthdayStyles({ motionClass }: { motionClass: string }) {
  return (
    <style>{`
      /* ============ PALCO & ENTRADA ============ */
      .bday-animated { animation: bday-stage-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; }
      @keyframes bday-stage-in {
        0% { transform: scale(0.9) translate(-50%, -46%); filter: blur(10px); opacity: 0; }
        100% { transform: scale(1) translate(-50%, -50%); filter: blur(0); opacity: 1; }
      }

      /* Conteúdo em cascata suave */
      .bday-animated .bday-rise { animation: bday-rise-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
      .bday-animated .bday-rise-1 { animation-delay: 0.15s; }
      .bday-animated .bday-rise-2 { animation-delay: 0.28s; }
      .bday-animated .bday-rise-3 { animation-delay: 0.42s; }
      .bday-animated .bday-rise-4 { animation-delay: 0.55s; }
      .bday-animated .bday-rise-5 { animation-delay: 0.68s; }
      @keyframes bday-rise-in {
        0% { transform: translateY(14px) scale(0.97); opacity: 0; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }

      /* ============ ARTE POR MODALIDADE (CAMADA A) ============ */
      .bday-animated .bday-poster-art {
        animation: bday-poster-drift 22s ease-in-out infinite;
      }
      @keyframes bday-poster-drift {
        0%, 100% { transform: scale(1) translateY(0); }
        50% { transform: scale(1.03) translateY(-6px); }
      }

      /* Fumaça roxa Serenity: deriva profunda */
      .bday-animated .bday-poster-smoke {
        animation: bday-poster-smoke-drift 15s ease-in-out infinite;
      }
      @keyframes bday-poster-smoke-drift {
        0%, 100% { transform: translate(-50%, 0) scale(1); opacity: 0.55; }
        50% { transform: translate(-51%, -12px) scale(1.08); opacity: 0.8; }
      }

      /* Aura dourada/roxa: brilho que respira */
      .bday-animated .bday-watermark-aura {
        animation: bday-watermark-aura-breathe 8s ease-in-out infinite;
      }
      @keyframes bday-watermark-aura-breathe {
        0%, 100% { opacity: 0.5; transform: translateX(-50%) scale(1); }
        50% { opacity: 0.82; transform: translateX(-50%) scale(1.06); }
      }

      /* Brasas/partículas de luz: deriva sutil para cima */
      .bday-animated .bday-watermark-mote {
        animation: bday-watermark-mote-float 8s ease-in-out infinite;
      }
      @keyframes bday-watermark-mote-float {
        0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.2; }
        50% { transform: translate3d(4px, -12px, 0); opacity: 0.85; }
      }

      /* ============ PAINEL COMPACTO ============ */
      /* Aurora de fundo (roxo Serenity + dourado) */
      .bday-animated .bday-aurora { animation: bday-aurora-breathe 6s ease-in-out infinite; }
      @keyframes bday-aurora-breathe {
        0%, 100% { opacity: 0.45; transform: scale(1) rotate(0deg); }
        50% { opacity: 0.75; transform: scale(1.08) rotate(4deg); }
      }

      /* Anel giratório de luz atrás do avatar */
      .bday-animated .bday-halo { animation: bday-spin 7s linear infinite; }
      @keyframes bday-spin { to { transform: rotate(360deg); } }

      /* Brilho varrendo o título */
      .bday-animated .bday-shimmer { animation: bday-sweep 2.6s ease-in-out infinite; }
      @keyframes bday-sweep {
        0% { transform: translateX(-130%) skewX(-18deg); }
        55%, 100% { transform: translateX(230%) skewX(-18deg); }
      }

      /* Glow no nome */
      .bday-animated .bday-glow { animation: bday-glow-gold 2.8s ease-in-out infinite; }
      @keyframes bday-glow-gold {
        0%, 100% { text-shadow: 0 0 10px rgba(250,204,21,0.35); }
        50% { text-shadow: 0 0 18px rgba(250,204,21,0.7), 0 0 34px rgba(253,230,138,0.3); }
      }

      .bday-animated .bday-glow-purple { animation: bday-glow-serenity 2.8s ease-in-out infinite; animation-delay: 1.4s; }
      @keyframes bday-glow-serenity {
        0%, 100% { text-shadow: 0 0 10px rgba(168,85,247,0.35); }
        50% { text-shadow: 0 0 18px rgba(192,132,252,0.7), 0 0 34px rgba(124,58,237,0.35); }
      }

      /* Nome: transição cromática suave dourado ↔ roxo */
      .bday-animated .bday-name-beam {
        background: linear-gradient(90deg, #FDE68A, #FACC15, #A855F7, #7C3AED, #FDE68A);
        background-size: 300% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: bday-hue-drift 5.6s linear infinite;
      }
      @keyframes bday-hue-drift {
        0% { background-position: 0% 50%; }
        100% { background-position: 300% 50%; }
      }

      /* Letras do título acendendo em sequência */
      .bday-animated .bday-letter {
        display: inline-block;
        animation: bday-letter-ignite 3.6s ease-in-out infinite;
      }
      @keyframes bday-letter-ignite {
        0%, 100% { opacity: 0.88; filter: brightness(0.98); transform: translateY(0) scale(1); }
        8% { opacity: 1; filter: brightness(1.35) drop-shadow(0 0 8px rgba(250,204,21,0.6)); transform: translateY(-1.5px) scale(1.04); }
        20% { opacity: 0.9; filter: brightness(1); transform: translateY(0) scale(1); }
      }

      /* Raios radiais sutis */
      .bday-animated .bday-rays { animation: bday-spin 30s linear infinite; }

      /* ============ CONFETE & EMOJIS ============ */
      .bday-animated .bday-confetti { animation: bday-fall linear forwards; will-change: transform, opacity; }
      @keyframes bday-fall {
        0% { transform: translate3d(0, -20px, 0) rotate(0deg); opacity: 0; }
        10% { opacity: 1; }
        85% { opacity: 1; }
        100% { transform: translate3d(var(--bday-drift, 0px), 360px, 0) rotate(var(--bday-spin, 360deg)); opacity: 0; }
      }

      .bday-animated .bday-float-emoji { animation: bday-float-up linear forwards; }
      @keyframes bday-float-up {
        0% { transform: translateY(30px) scale(0.6) rotate(0deg); opacity: 0; }
        18% { opacity: 1; }
        80% { opacity: 1; }
        100% { transform: translateY(-240px) scale(1.2) rotate(320deg); opacity: 0; }
      }

      /* ============ ACESSIBILIDADE ============ */
      @media (prefers-reduced-motion: reduce) {
        .bday-animated,
        .bday-animated .bday-rise,
        .bday-animated .bday-aurora,
        .bday-animated .bday-halo,
        .bday-animated .bday-shimmer,
        .bday-animated .bday-glow,
        .bday-animated .bday-glow-purple,
        .bday-animated .bday-name-beam,
        .bday-animated .bday-letter,
        .bday-animated .bday-poster-art,
        .bday-animated .bday-poster-smoke,
        .bday-animated .bday-watermark-aura,
        .bday-animated .bday-watermark-mote,
        .bday-animated .bday-confetti,
        .bday-animated .bday-float-emoji,
        .bday-animated .bday-rays {
          animation: none !important;
        }
      }
    `}</style>
  )
}
