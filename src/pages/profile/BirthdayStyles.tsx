/**
 * Animações da celebração de aniversário (GoPlay).
 *
 * Injetadas via <style> dentro do Dialog para conviver com o encapsulamento
 * do Radix. Classe mestre: .bday-animated (ou .bday-reduced-motion quando o
 * usuário prefere movimento reduzido). Todas as animações novas do pôster
 * Double Exposure têm fallback em @media (prefers-reduced-motion: reduce).
 */
export function BirthdayStyles({ motionClass }: { motionClass: string }) {
  return (
    <style>{`
      /* ============ PALCO ============ */
      /* Entrada cinematográfica: zoom + blur-in */
      .bday-animated { animation: bday-stage-in 0.9s cubic-bezier(0.16, 1, 0.3, 1) both; }
      @keyframes bday-stage-in {
        0% { transform: scale(0.85); filter: blur(14px); opacity: 0; }
        60% { filter: blur(2px); opacity: 1; }
        100% { transform: scale(1); filter: blur(0); opacity: 1; }
      }

      /* Conteúdo em cascata */
      .bday-animated .bday-rise { animation: bday-rise-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
      .bday-animated .bday-rise-1 { animation-delay: 0.25s; }
      .bday-animated .bday-rise-2 { animation-delay: 0.4s; }
      .bday-animated .bday-rise-3 { animation-delay: 0.55s; }
      .bday-animated .bday-rise-4 { animation-delay: 0.7s; }
      .bday-animated .bday-rise-5 { animation-delay: 0.85s; }
      @keyframes bday-rise-in {
        0% { transform: translateY(20px) scale(0.95); opacity: 0; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }

      /* ============ PÔSTER DOUBLE EXPOSURE ============ */
      /* Retrato base: deriva contemplativa lentíssima. O tratamento
         (brilho/contraste/saturação) valoriza a foto em vez de apagá-la;
         blur NUNCA aqui. */
      .bday-animated .bday-poster-veil {
        animation: bday-poster-veil-drift 18s ease-in-out infinite;
        filter: brightness(0.96) contrast(1.12) saturate(0.95);
      }
      @keyframes bday-poster-veil-drift {
        0%, 100% { transform: scale(1) translateY(0); }
        50% { transform: scale(1.025) translateY(-5px); }
      }

      /* Rosto ampliado: respiração contemplativa (~12s), SOMENTE opacidade
         (o zoom/enquadramento é inline e não deve ser sobrescrito). */
      .bday-animated .bday-poster-face {
        animation: bday-poster-face-breathe 12s ease-in-out infinite;
      }
      @keyframes bday-poster-face-breathe {
        0%, 100% { opacity: 0.96; }
        50% { opacity: 1; }
      }

      /* Fumaça roxa Serenity: deriva lenta e profunda */
      .bday-animated .bday-poster-smoke {
        animation: bday-poster-smoke-drift 15s ease-in-out infinite;
      }
      .bday-animated .bday-poster-smoke-2 {
        animation: bday-poster-smoke-drift 19s ease-in-out infinite;
        animation-delay: -6s;
      }
      @keyframes bday-poster-smoke-drift {
        0%, 100% { transform: translate(-50%, 0) scale(1); opacity: 0.55; }
        50% { transform: translate(-52%, -16px) scale(1.12); opacity: 0.8; }
      }

      /* Aura dourada/roxa: brilho que respira */
      .bday-animated .bday-watermark-aura {
        animation: bday-watermark-aura-breathe 9s ease-in-out infinite;
      }
      @keyframes bday-watermark-aura-breathe {
        0%, 100% { opacity: 0.5; transform: translateX(-50%) scale(1); }
        50% { opacity: 0.85; transform: translateX(-50%) scale(1.08); }
      }

      /* Brasas/partículas de luz: deriva sutil para cima */
      .bday-animated .bday-watermark-mote {
        animation: bday-watermark-mote-float ease-in-out infinite;
      }
      @keyframes bday-watermark-mote-float {
        0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.15; }
        50% { transform: translate3d(5px, -14px, 0); opacity: 0.7; }
      }

      /* ============ PAINEL ============ */
      /* Aurora de fundo (roxo Serenity + dourado) */
      .bday-animated .bday-aurora { animation: bday-aurora-breathe 6s ease-in-out infinite; }
      @keyframes bday-aurora-breathe {
        0%, 100% { opacity: 0.55; transform: scale(1) rotate(0deg); }
        50% { opacity: 0.9; transform: scale(1.12) rotate(6deg); }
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

      /* Glow pulsante no nome — onda dourada */
      .bday-animated .bday-glow { animation: bday-glow-gold 2.8s ease-in-out infinite; }
      @keyframes bday-glow-gold {
        0%, 100% { text-shadow: 0 0 14px rgba(250,204,21,0.35), 0 0 34px rgba(250,204,21,0.15); }
        50% { text-shadow: 0 0 24px rgba(250,204,21,0.75), 0 0 58px rgba(253,230,138,0.35); }
      }

      /* Glow pulsante no nome — onda roxa Serenity, defasada da dourada */
      .bday-animated .bday-glow-purple { animation: bday-glow-serenity 2.8s ease-in-out infinite; animation-delay: 1.4s; }
      @keyframes bday-glow-serenity {
        0%, 100% { text-shadow: 0 0 14px rgba(168,85,247,0.35), 0 0 34px rgba(124,58,237,0.15); }
        50% { text-shadow: 0 0 24px rgba(192,132,252,0.75), 0 0 58px rgba(124,58,237,0.4); }
      }

      /* Nome: transição cromática contínua dourado ↔ roxo Serenity */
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

      /* Idade: número gigante radiante, dourado e roxo alternando */
      .bday-animated .bday-age-number {
        animation: bday-age-radiate 4.2s ease-in-out infinite;
      }
      @keyframes bday-age-radiate {
        0%, 100% {
          text-shadow:
            0 0 10px rgba(250,204,21,0.45),
            0 0 30px rgba(250,204,21,0.25),
            0 0 60px rgba(250,204,21,0.12);
          filter: brightness(1) saturate(1);
        }
        33% {
          text-shadow:
            0 0 18px rgba(253,230,138,0.8),
            0 0 44px rgba(250,204,21,0.45),
            0 0 90px rgba(250,204,21,0.2);
          filter: brightness(1.22) saturate(1.15);
        }
        66% {
          text-shadow:
            0 0 18px rgba(192,132,252,0.8),
            0 0 44px rgba(168,85,247,0.45),
            0 0 90px rgba(124,58,237,0.28);
          filter: brightness(1.22) saturate(1.15);
        }
      }

      /* Medalhão da idade: aura que respira em defasagem do número */
      .bday-animated .bday-age-medal {
        animation: bday-medal-breathe 4.2s ease-in-out infinite;
        animation-delay: 0.7s;
      }
      @keyframes bday-medal-breathe {
        0%, 100% { box-shadow: 0 0 18px rgba(250,204,21,0.4), inset 0 0 12px rgba(255,255,255,0.12); }
        50% { box-shadow: 0 0 34px rgba(168,85,247,0.55), 0 0 60px rgba(250,204,21,0.25), inset 0 0 18px rgba(255,255,255,0.2); }
      }

      /* Letras do título acendendo em sequência */
      .bday-animated .bday-letter {
        display: inline-block;
        animation: bday-letter-ignite 3.6s ease-in-out infinite;
      }
      @keyframes bday-letter-ignite {
        0%, 100% { opacity: 0.82; filter: brightness(0.95); transform: translateY(0) scale(1); }
        8% { opacity: 1; filter: brightness(1.45) drop-shadow(0 0 10px rgba(250,204,21,0.75)); transform: translateY(-2px) scale(1.06); }
        20% { opacity: 0.86; filter: brightness(1); transform: translateY(0) scale(1); }
      }

      /* Raios radiais lentos */
      .bday-animated .bday-rays { animation: bday-spin 26s linear infinite; }

      /* ============ CONFETE / EMOJIS / TROFÉU ============ */
      /* Confete dourado caindo (apenas transform/opacity) */
      .bday-animated .bday-confetti { animation: bday-fall linear forwards; will-change: transform, opacity; }
      @keyframes bday-fall {
        0% { transform: translate3d(0, -30px, 0) rotate(0deg); opacity: 0; }
        8% { opacity: 1; }
        85% { opacity: 1; }
        100% { transform: translate3d(var(--bday-drift, 0px), 480px, 0) rotate(var(--bday-spin, 360deg)); opacity: 0; }
      }

      /* Emojis flutuando para cima */
      .bday-animated .bday-float-emoji { animation: bday-float-up linear forwards; }
      @keyframes bday-float-up {
        0% { transform: translateY(40px) scale(0.6) rotate(0deg); opacity: 0; }
        15% { opacity: 1; }
        80% { opacity: 1; }
        100% { transform: translateY(-320px) scale(1.4) rotate(340deg); opacity: 0; }
      }

      /* Troféu flutuando suavemente */
      .bday-animated .bday-trophy { animation: bday-hover-soft 3.4s ease-in-out infinite; }
      @keyframes bday-hover-soft {
        0%, 100% { transform: translateY(0) rotate(-3deg); }
        50% { transform: translateY(-7px) rotate(3deg); }
      }

      /* ============ ACESSIBILIDADE ============ */
      /* Respeitar usuários que preferem movimento reduzido */
      @media (prefers-reduced-motion: reduce) {
        .bday-animated,
        .bday-animated .bday-rise,
        .bday-animated .bday-aurora,
        .bday-animated .bday-halo,
        .bday-animated .bday-shimmer,
        .bday-animated .bday-glow,
        .bday-animated .bday-glow-purple,
        .bday-animated .bday-name-beam,
        .bday-animated .bday-age-number,
        .bday-animated .bday-age-medal,
        .bday-animated .bday-letter,
        .bday-animated .bday-poster-veil,
        .bday-animated .bday-poster-face,
        .bday-animated .bday-poster-smoke,
        .bday-animated .bday-poster-smoke-2,
        .bday-animated .bday-watermark-aura,
        .bday-animated .bday-watermark-mote,
        .bday-animated .bday-confetti,
        .bday-animated .bday-float-emoji,
        .bday-animated .bday-trophy,
        .bday-animated .bday-rays {
          animation: none !important;
        }
      }
    `}</style>
  )
}
