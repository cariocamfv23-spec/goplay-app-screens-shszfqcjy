// v0.0.1364 — 2A hotfix meiões: TECIDO INTEGRAL (32 polígonos com topo em
// y=0.680 da célula — evidência de runtime: f1 cobria 5/311 px, f2 45/324,
// f4E 0/145) + TETO DURO do calção na costura calção→meião (SHORTS_SEAM_
// FRACTION = 0.68 em uniform-mask.ts — o flood fill do calção vazava sobre
// meião e chuteira; painel "Calção recolorido" do debug provou a descida).
export const APP_VERSION: string = "v0.0.1364"
