// v0.0.1370 — Fim da faixa preta: fundo do story (editor, visualizador e
// exportação) agora é a foto PRÉ-DESFOCADA EM CANVAS (downsampling bilinear,
// cache 1× por foto) — sem CSS `filter: blur` (amostragem inconsistente no
// rasterizador do A54) e sem bleed/expansão (nada vaza para fora do quadro,
// "tela ao fundo da postagem"). Foto nítida fica CENTRADA (contain, x/y 0.5)
// e a exportação sai 1080×1920 idêntica ao editor (WYSIWYG).
export const APP_VERSION: string = "v0.0.1370"
