# 0.0.1566 — segunda tentativa espaçada de rebuild do preview (sem mudança funcional)

Segunda (e última) tentativa desta rodada, espaçada da primeira, conforme
instrução da dona. Nada de produto alterado, nenhuma migration, Loja intocada
(erro autorizado). Se abortar de novo por timeout do pods-manager, encerrar a
rodada sem novas versões — a única via que resta é o rebuild manual pelo Builder.

## Atualização 13/12 — preview recuperado

O preview se recuperou: o fetch na URL de preview agora serve o build
v0.0.1561 (13/12). Com o serviço de infraestrutura aparentemente normalizado,
esta rodada tenta restabelecer a sincronização com o GitHub, que acumula falhas
"GitHub sync failed: Request timeout - pods-manager not responding" desde a
versão 0.0.1550. Sem bump de APP_VERSION (package.json segue em 0.0.1562) e
sem nenhuma alteração de produto.
