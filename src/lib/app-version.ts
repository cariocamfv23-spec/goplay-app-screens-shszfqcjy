// v0.0.1418 — Rodada 3.6.6 da Arena Go (correções de dados + fontes amadoras):
// (1) filtro do reclassify corrigido — agora cobre area='Amateur' (o valor real
//     da coluna; 'Amador' nunca existiu no banco), além de 'A classificar' e
//     level Base/Amador;
// (2) reclassify recalcula também sport/category — 25 artigos de clubes
//     profissionais que estavam com sport 'Amador/Várzea' foram corrigidos;
//     amateurHit passa a ter precedência sobre worldHit quando o texto é
//     genuinamente amador (ex.: campeonatos estaduais de futsal sub-17);
// (3) reclassify executado — Náutico e Santos fora da Amateur (comprovado no
//     banco via modo stats da função; Amateur reduzida a conteúdo real);
// (4) fontes amadoras reais cadastradas em news_sources (migration):
//     CBDE (desporto escolar, feed validado) e LINFA (futebol amador);
//     auto_publish=true, classificação continua passando pelo editorial.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
export const APP_VERSION: string = "v0.0.1418"
