// v0.0.1596 — Redesign premium conversacional do Criar Flyer (/explore/flyer):
// (1) Primeira tela minimalista mobile-first: "Vamos criar seu flyer?", campo
//     grande de descrição, anexos múltiplos com preview/identificação/remoção
//     individual (escudo/fundo/referência — persistem durante a conversa) e
//     botão único "✦ Criar meu flyer" (motor determinístico real, sem IA
//     simulada). Templates inteiros preservados na área secundária recolhida
//     "Modelos e opções avançadas" — NENHUM template removido.
// (2) Pós-criação direta: "Criar meu flyer" leva à arte em destaque + chat de
//     ajustes (Etapa A: versões, desfazer/refazer/recuperar) + ações Baixar
//     PNG / Compartilhar / Editar design / Nova versão (variação determinística).
// v0.0.1592 — Goplay Flyer AI — fechamento da Etapa B: QA final (sem escopo novo).
// (1) types.ts re-formatado na forma estável (Args multiline, um arg por linha,
//     Returns em linha separada) — todos os blocos re-achatados pelo formatter,
//     inclusive team_seeking_set_status, team_seeking_submit, strip_html_pg,
//     unaccent, unsubscribe_user_email.
// (2) Sonda de teste da rodada anterior inexistente no projeto (sem referências).
// v0.0.1591 — Goplay Flyer AI — ETAPA B: gateway de IA no ar (sem chamada paga).
// (1) Edge function flyer-ai-gateway DEPLOYADA — a causa do 'Entrypoint file
//     not found' era o campo "entrypoint" no den.json da function (fora do
//     padrão das functions existentes do projeto); removido e o deploy passou.
//     A function: valida JWT Supabase (nunca anon), valida payload (64KB,
//     kind/prompt), registra uso em public.flyer_ai_requests (service role,
//     RLS dono-only para leitura), limites diários por app_configs, e NENHUMA
//     chamada paga: flyer_ai_enabled=0 mantém geração desativada (503) e
//     GEMINI_API_KEY não existe nos segredos — quando existir e a flag ligar,
//     o caminho do provedor responde PROVIDER_NOT_CONFIGURED. Rota no ar
//     comprovada: 401 UNAUTHORIZED_NO_HEADER sem sessão.
// (2) Cliente frontend src/lib/flyer-ai-gateway-client.ts: único ponto que
//     fala com o gateway, com a sessão Supabase (JWT no header), timeout,
//     resultado estruturado {ok, code, error} — nunca lança. Interruptor
//     FLYER_AI_GATEWAY_ENABLED = false: zero chamada de rede do chat hoje.
// (3) Etapa A intocada em comportamento: interpretador determinístico local,
//     versões, desfazer/refazer, export PNG — sem simulação de IA na UI.
// v0.0.1590 — Goplay Flyer AI — ETAPA A completa: edição conversacional da arte.
// (1) Chat "Assistente de criação" dentro do Criar Flyer (Design e Resultado):
//     campo de mensagem PT-BR, mensagens anteriores visíveis e cada comando
//     entendido MUTA o estado que gera o FlyerArtSpec (flyerData + designData +
//     overlay exclusivo do chat) — o preview canvas real atualiza na hora.
//     Interpretador 100% determinístico por regras PT-BR
//     (src/lib/flyer-conversation.ts): rotulagem honesta, nada de "IA
//     generativa", sem setTimeout fake, sem chave, sem API paga.
// (2) Histórico de versões: cada comando cria uma NOVA versão (nada apagado),
//     com desfazer, refazer e recuperar qualquer versão; persistência LOCAL
//     (localStorage, flyer-chat-history.ts) — sem tabelas novas, sem backend.
// (3) Mutação cirúrgica: só o que o comando pede muda; escudo, fundo e demais
//     elementos não solicitados são preservados.
// v0.0.1523 — sync do espelho GitHub: sem mudanças funcionais — apenas
//     alinhamento do APP_VERSION ao package.json (0.0.1523, cujo commit vazio
//     já existe) para gravar um commit e disparar o push do espelho GitHub,
//     que estava desatualizado (timeouts recorrentes do pods-manager nas
//     rodadas anteriores). Precedentes: 0.0.1474 / 0.0.1472. Todo o conteúdo
//     das versões 0.0.1499–0.0.1522 segue intacto — nada de código alterado.
//     [nota de sync] tentativa 1 falhou: push ao GitHub abortou por timeout
//     do pods-manager (comet 0.0.1524/1e33e99 salvo no Skip). Esta é a
//     tentativa 2 — única, conforme instrução da dona.
// v0.0.1501 — correção pós-validação do usuário (print A54) na Central de
//     Oportunidades / Arena Go 3.9:
// (1) organizer_profiles/organizer_validation_history estavam SEM GRANT para
//     authenticated (só service_role) — "permission denied for table
//     organizer_profiles" ao enviar o cadastro em /arena/organizador.
//     Migration 20261206130000 reemite SELECT/INSERT/UPDATE ao authenticated
//     (perfil) e SELECT ao histórico; policies RLS da Fase 1 intactas (dono
//     cria só em 'iniciado', nunca altera validation_state, sem auto-aprovação).
// (2) card "Enviar oportunidade" movido do fim das notícias da ArenaGo para a
//     aba Painel (/organizer), em destaque acima dos KPIs — visível só para
//     organizador elegível via canSubmit() do serviço (comportamento inalterado).
// v0.0.1477 — fechamento do ciclo og:image: types.ts reformado no formato
//     estável (multilinha + formatter-proof; Args inline re-achados pelo
//     formatter corrigidos), backfill real executado 2x (44+38 artigos varridos,
//     44 imagens gravadas; 19 published restantes são ESPN/Sky com desafio
//     anti-bot — comprovado), QA verde com apenas o TS1005 autorizado.
// v0.0.1476 — Arena Go 3.10 — backfill de imagens das notícias (og:image na
//     página original): ingest-news agora extrai og:image/twitter:image da
//     página do artigo quando o feed não traz mídia, valida (content-type
//     image/*, ≥10KB) e grava; modo backfill-images paralelizado (chunks de 8)
//     e validando antes de gravar; allowlist do media-proxy e do
//     NewsArticleImage ampliada (uolcdn, wp.com, trrsf, infoglobo, yimg etc).
//     Backfill executado ao vivo contra os 65 artigos published sem image_url.
// v0.0.1474 — infra/rebuild do preview: 0.0.1473 (b41362c) está commitada com
//     QA verde, mas o preview segue servindo v0.0.1468 (comprovado por
//     fetch_url com cachebust; rebuilds abortam por timeout do pods-manager e
//     deploy_backend não aplica nada ao preview, comprovado 6x). Bump de
//     APP_VERSION para acompanhar o package.json (0.0.1474) e destravar o ciclo
//     QA → commit → rebuild (precedentes 0.0.1437/0.0.1443/0.0.1460).
//     Sem mudanças funcionais.
// v0.0.1472 — infra/rebuild do preview: 0.0.1472 (ed2dd91) continha toda a
//     3.9.1 + correções de imagens já commitadas, mas o preview continuou
//     servindo v0.0.1468 (comprovado por fetch_url com cachebust; 4 rebuilds
//     abortaram por timeout pods-manager e 2 deploys de backend não aplicaram
//     nada). Bump de APP_VERSION para alinhar ao package.json e destravar o
//     ciclo QA → commit → deploy (precedentes 0.0.1437/0.0.1443/0.0.1460).
//     Sem mudanças funcionais.
// v0.0.1468 — rodada de fechamento: QA + comprovações da 3.9.1 (db, proxy,
//     código) e nova tentativa de rebuild do preview (timeout pods-manager
//     recorrente desde 0.0.1436). Sem mudanças funcionais — bump para destravar
//     o ciclo QA → commit → deploy.
// v0.0.1467 — rebuild do preview (rodada de verificação): sem mudanças
//     funcionais — apenas alinhamento do APP_VERSION ao package.json (0.0.1466
//     já continha toda a 3.9.1 commitada) para destravar o ciclo
//     QA → commit → deploy e forçar o rebuild (precedente 0.0.1437/0.0.1443).
// v0.0.1464 — rebuild do preview (rodada de verificação): sem mudanças
//     funcionais — apenas alinhamento do APP_VERSION ao package.json (0.0.1463
//     já continha toda a 3.9.1 commitada) para destravar o ciclo
//     QA → commit → deploy e forçar o rebuild (precedente 0.0.1437/0.0.1443).
// v0.0.1462 — 3º try do rebuild do preview: 0.0.1461 e 0.0.1462 abortaram por
//     timeout do pods-manager. Último retry desta rodada.
// v0.0.1461 — retry do rebuild do preview: o commit 0.0.1461 passou mas o
//     rebuild abortou novamente por timeout do pods-manager. Novo ciclo
//     QA → commit → deploy (rodadas anteriores passaram no 2º/3º try).
// v0.0.1460 — rodada de rebuild do preview: commit f8ab8e9 já continha a 3.9.1
//     completa, but the rebuild abortou por timeout do pods-manager (sintoma
//     recorrente desde a 0.0.1436) e o preview ficou servindo build antigo.
//     Sem mudanças funcionais — apenas este comentário para destravar o ciclo
//     QA → commit → deploy e forçar o rebuild (precedente 0.0.1437/0.0.1443).
// v0.0.1460 — Arena Go 3.9.1 — fechamento da correção de imagens/resumos:
// (1) NewsArticleImage.tsx: erro de compilação REAL corrigido — o formatter da
//     plataforma re-achatava `type Candidate = { src: string viaProxy: boolean }`
//     (sem ';'); agora interface nomeada multilinha NewsImageCandidate
//     (formatter-proof, convenção 0.0.1349);
// (2) allowlist do media-proxy + do NewsArticleImage: hosts reais do banco
//     que faltavam — ichef.bbci.co.uk (91 artigos BBC, majoritário na World) e
//     img.youtube.com — adicionados e COMPROVADOS por fetch HTTP real: proxy
//     200 imagem (tenisbrasil.uol.com.br e ichef.bbci.co.uk), origem direta
//     também 200 (BBC não bloqueia);
// (3) strip_html_pg corrigido: padrão '&([0-9]{1,7});' não casava '&#8217;'
//     (faltava o '#') — migration 20261205000000 corrige a função e reprocessa
//     title/summary/content; comprovado por db_query: 0/701 published com
//     entidade numérica, entidade nomeada ou tag HTML;
// (4) distorção: containers com aspect-[16/9], aspect-[16/8], aspect-[21/9]
//     fixos + img object-cover (Admin 64px w-16 h-16) — sem stretch.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts (arquivo protegido, preventAI).
// Histórico — v0.0.1459 — Arena Go 3.9 — imagens e resumos das notícias (prints do A54):
// (1) causa da DISTORÇÃO provada: ingestão gravava MINIATURAS como image_url —
//     Blogger `/s72-c/` (72px, card de várzea) e YouTube `/default.jpg`
//     (120×90, LINFA, fora da allowlist). Fix em 3 camadas: upgradeFeedThumbnail
//     in ingest-news (novos artigos), migration 20261204000010 (banco, s72→s1600
//     e default.jpg→hqdefault.jpg) e promoção em runtime em NewsArticleImage;
// (2) media-proxy: User-Agent de browser + Referer (Google devolvia 400 ao UA
//     de bot — provado por fetch real: origem 200, proxy 400) e allowlist
//     ampliada (i.ytimg.com, img.usecurling.com, blogger, ggpht);
// (3) NewsArticleImage: cascata proxy→origem direta→fallback (nunca fallback
//     silencioso quando a URL existe) + miniatura promovida antes de exibir;
// (4) HTML cru (`div class="pag…` do LINFA, `<p><p` da Agência Brasil): texto
//     já gravado sem `<`/`>` — migration 20261204000000 anula (summary NOT NULL
//     → '') e ingest-news ganha looksLikeChewedMarkup para nunca mais gravar;
// (5) GRANTs reemitidos na migration (convenção). Migration aplicada no banco.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts (arquivo protegido, preventAI).
// Histórico — v0.0.1454 — Arena Go 3.8 — fechamento (validação nacional das competições):
// (1) migration 20261201200000 (validation_state, discovery_source, evidences
//     JSONB, claim_status/claimed_by) REEMITE os GRANTs dentro dela mesma
//     (convenção do projeto) — provado no banco: service_role com
//     INSERT/SELECT em news_articles, news_ingestion_runs e
//     arena_competitions (has_table_privilege = true);
// (2) ingestão executada ao vivo nesta rodada: news_source_runs inseridos com
//     status success (Folha, ESPN Brasil, CBDE, LINFA) e run de fechamento
//     c461f05c-... (17:17 UTC) com status success — nada quebrou com a
//     migration apply;
// (3) 13 competições REAIS de São Paulo em arena_competitions (7 Confirmadas,
//     6 Encontradas, todas com fonte e URL) — cobertura SOMENTE de SP, não é
//     nacional; arquitetura pronta para expansão de outros estados;
// (4) aba Amateur: seções "Competições em destaque", "Copas de várzea",
//     "Campeonatos da sua região", "Inscrições abertas" e "Próximas
//     competições"; página /arena/competicao/:id mostra situação e estado de
//     validação; painel admin com botões de confirmação.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts (arquivo protegido, preventAI).
// Histórico — v0.0.1443 — rebuild do preview (rodada anterior abortou por timeout da
//     plataforma, não por erro de build). Sem mudanças funcionais: apenas
//     alinhamento do APP_VERSION ao package.json (0.0.1443).
// v0.0.1439 — Arena Go — hotfix de produção: crash "unclassifiedCount is not
//     defined" ao abrir /arena (tela "Olocorr um problema" no celular da
//     usuária). Causa real: ArenaHeroProps declarava unclassifiedCount e o
//     JSX o consumia, mas a desestruturação de props de ArenaHero esqueceu de
//     extraí-lo (ReferenceError em runtime; o build Vite não faz typecheck).
//     Fix: `unclassifiedCount` extraído na desestruturação. types.ts veio
//     re-achatado pela plataforma e foi reformatado (multilinha +
//     "// formatter-proof"); QA verde com apenas o TS1005 autorizado de
//     use-store-cart-ui.ts:14.
// Histórico — v0.0.1437 — Arena Go 3.7 — retomada: bump de versão para forçar rebuild do
//     preview (0.0.1436 commitou mas o rebuild abortou por timeout). Sem
//     mudanças funcionais: componente ArenaCompetitionDetail + rota
//     /arena/competicao/:id confirmados no código, 9 artigos Amateur e 8
//     competições de várzea comprovados no Supabase.
// Histórico — v0.0.1436 — Arena Go 3.7 — fechamento: bump de versão para
//     forçar rebuild do preview (rodada anterior commitou 0.0.1436 mas o
//     rebuild abortou por timeout no pods-manager e o preview ficou servindo
//     build antigo). Sem mudanças funcionais: 3.7 já comprovada na rodada
//     anterior (aba Amateur consulta por área, contador = mesma query, 9
//     artigos Amateur publicados no banco, 8 competições de várzea com
//     fonte/URL).
// Histórico — v0.0.1429 — Arena Go 3.6.1 — fechamento: bump de versão forçando
//     rebuild do preview (rodadas anteriores abortaram por timeout no
//     pods-manager; 0.0.1428 commitado mas rebuild abortado). Sem mudanças
//     funcionais: 0.0.1427 comprovado no Supabase (16 artigos CBDE/LINFA
//     publicados, dedupe intacto, janelas CBDE=90d/LINFA=180d/demais=7d) e no
//     banco (13 Amador/Várzea + 1 Futebol + 2 Judô, jun–nov).
// Histórico — v0.0.1422 — Arena Go 3.6.1 — Janela Inteligente por Fonte (execução real):
// (1) janelas de idade configuradas em news_sources.max_age_days:
//     CBDE=90, LINFA=180 (frequência de publicação real), profissionais=7;
// (2) ingestão executada: CBDE 10 artigos e LINFA 6 importados com as
//     datas ORIGINAIS do feed (published_at preservado mesmo em rascunho);
// (3) dedupe intacto — URLs/canonicals sem repetição (unique index);
// (4) painel admin: janela por fonte exibida e alterável (Select 7–180 dias);
// (5) fix no parser Atom/Blogger: <link rel="alternate"> precede o link de
//     comments (LINFA apontava para /feeds/.../comments/default);
// (6) backfill de published_at para os 16 artigos importados antes do fix.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
// Histórico — v0.0.1419 — Rodada de fechamento da Arena Go (fontes amadoras):
// (1) ingest-news disparado em modo ingest (cron 00:09 + disparos manuais) —
//     11 fontes, 11 com sucesso, 0 falhas;
// (2) CBDE e LINFA parseiam SEM ERRO (runs: CBDE items_found=10, LINFA=25,
//     error null) — parser WordPress e Atom/Blogger ok; fontes mantidas ATIVAS;
// (3) 0 artigos importados das duas fontes: causa comprovada no código da
//     função — janela news_ingestion_max_age_days=7 (app config) descarta
//     silenciosamente itens mais antigos (CBDE mais recente = 19/11, ~10 dias;
//     LINFA = 20/08). Nenhum U+FFFD, nenhum erro de parse.
//     Próxima rodada: ampliar a janela (config, não código) e reingerir.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
// Histórico — v0.0.1418 (rodada 3.6.6): filtro do reclassify cobrindo
//     area='Amateur'/'A classificar'/level Base-Amador; reclassify recalcula
//     sport/category com amateurHit precedendo worldHit; fontes amadoras
//     reais CBDE e LINFA cadastradas (auto_publish=true).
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
// v0.0.1479 — Arena Go 3.11.1 — acervo de fotos SEMEADO e hospedado:
// (1) bug TDZ na edge seed-arena-images corrigido (seedToken usado antes de
//     declarado — nenhuma requisição passava da checagem de autorização);
// (2) token dedicado 'seed_arena_images_token' criado em app_configs e edge
//     INVOCADA 2x ao vivo (fetch autenticado por token): 21/21 modalidades
//     com status='ready', uploaded_at preenchido;
// (3) comprovado no Storage (storage.objects): 21 arquivos
//     arena/illustrations/<slug>.jpg, mimetype image/jpeg, 120KB–750KB
//     (≥10KB); 3 URLs públicas servindo (futebol, basquete, natação).
// Histórico — v0.0.1478 — Arena Go 3.11:
// (1) Agendamento automático da ingestão: migration instala pg_cron + pg_net,
//     cria trigger_arena_news_ingestion() e job 'arena-go-ingest-news-2h'
//     (0 */2 * * *) chamando a edge ingest-news sem disparo manual; falhas
//     ficam em app_configs + telemetria existente e re-tentam na janela
//     seguinte. Ingestão (dedupe, janelas, classificação) INTOCADA.
// (2) Acervo de fotos por modalidade: tabela arena_sport_images + edge
//     seed-arena-images hospeda 1 foto por modalidade no bucket público
//     'public-assets' (arena/illustrations/<slug>.jpg, sem hotlink);
//     NewsArticleImage tenta a foto do acervo ANTES do gradiente+ícone, com
//     selo discreto "Ilustração" nos cards que usam acervo.
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts.
// v0.0.1481 — infra/rebuild do preview: 0.0.1480 (8cf2ef1) contém toda a
//     rodada 3.11.1 commitada, mas o rebuild abortou por timeout do
//     pods-manager (sintoma recorrente) e o preview ficou indisponível.
//     Sem mudanças funcionais — apenas este bump para disparar um novo
//     rebuild via ciclo QA → commit (precedente 0.0.1474).
// v0.0.1485 — infra/rebuild do preview: 8 builds abortaram por timeout do
//     pods-manager (0.0.1481–0.0.1483 abortaram; 0.0.1484 subiu recentemente
//     via bump de APP_VERSION). Sem mudanças funcionais — apenas este bump
//     para disparar um novo rebuild via ciclo QA → commit (precedentes
//     0.0.1474 e 0.0.1484).
// v0.0.1486 — infra/rebuild do preview: tentativa 1 (0.0.1485) abortou por
//     timeout do pods-manager. Sem mudanças funcionais — apenas este bump
//     para disparar um novo rebuild via ciclo QA → commit (precedentes
//     0.0.1474 e 0.0.1484).
// v0.0.1489 — infra/rebuild do preview: 11 rebuilds abortaram por timeout do
//     pods-manager (0.0.1481–0.0.1488) e o preview segue indisponível.
//     Sem mudanças funcionais — apenas este bump para disparar um novo
//     rebuild via ciclo QA → commit (precedentes 0.0.1474 e 0.0.1484).
// v0.0.1490 — Arena Go 3.11: limpeza de logos genéricas em news_articles
//     (48 artigos UOL/ge.globo/Folha → image_url NULL → acervo por modalidade)
//     + heurística anti-logo na edge ingest-news (social-image.ts e parse do
//     feed). Migration 20261205200000_arena_purge_logo_images.
// v0.0.1491 — Arena Go 3.12 — redesenho compacto dos filtros (World e Amateur):
//     barra única (~120px) com só Modalidade + Categoria visíveis + botão
//     "Filtros" que abre bottom sheet (Região, Localização, Período, Área e
//     avançados) + chips ativos Roxo Serenity/Dourado Soft. Correções da rodada
//     anterior: `|| true` residual removido (no-constant-binary-expression),
//     imports mortos e helpers fantasma eliminados.
// v0.0.1496 — Auditoria somente leitura "Fase de Crescimento 1.0 — Central de
//     Oportunidades Esportivas" (AUDITORIA-CENTRAL-OPORTUNIDADES.md na raiz):
//     16 áreas auditadas (perfis, passaporte, busca, clubes/técnicos, eventos/
//     peneiras, notificações, chat, admin, RLS, parceiros, compartilhamento,
//     migrations, rotas, PWA, preview, filtros compactos). Nenhuma mudança
//     funcional — apenas o documento + este bump.
// v0.0.1498 — Fase C1 concluída: serviço completo da Central de Oportunidades
//     (OPPORTUNITY_TYPE_OPTIONS / OPPORTUNITY_LEVEL_OPTIONS, mySubmissions,
//     canSubmit — porta de elegibilidade via organizer_profiles — e submit,
//     que cria rascunho e envia para verificação via RPC SECURITY DEFINER),
//     correção do tipo do runRpc na aba admin (OpportunityMutationResult) e
//     rota /oportunidades/enviar confirmada em App.tsx.
// v0.0.1500 — Correção do relato "não acho a Central de Oportunidades":
//     entrada "Enviar oportunidade" na Arena Go (card OpportunityEntryCard,
//     só para quem passa em canSubmit) + correção de canSubmit, que lia a
//     coluna inexistente validation_status em vez de validation_state —
//     isso rejeitava até organizadores válidos.
// v0.0.1504 — Redesign visual completo da aba "Painel Clube & Organizador"
//     (/organizer): novo kit visual premium em src/pages/organizer/
//     panel-visuals.tsx — botão-herói "Criar Peneira ou Evento" com gradiente
//     Roxo Serenity + sweep dourado, KPIs com número gigante em degradê e
//     número-fantasma de fundo, abas em pills flutuantes com emoji e glow
//     quando ativa, busca com foco luminoso, estados vazios e loading
//     coerentes. Copy revisada (verbos de ação, rótulos curtos) e índices
//     traduzidos (en/es/fr/de). Zero mudança funcional: handlers, hooks,
//     consultas, rotas e o card "Enviar oportunidade" intocados.
// v0.0.1503 — Correção do "erro ao enviar" no cadastro de organizador
//     (/arena/organizador): migration 20261206140000 recarrega o plano do
//     PostgREST (NOTIFY pgrst), reemite GRANTs e endurece o RPC
//     organizer_submit_for_validation com mensagens de erro claras por estado
//     (0 cadastros, duplicidade, já enviado) — sem brecha de auto-aprovação
//     (transição 'iniciado' -> 'aguardando_validacao' continua a única via do
//     dono; 'validado' segue admin-only) e política UPDATE com nome de coluna
//     qualificado (evita ambiguidade na RLS).
// v0.0.1505 — Fechamento do redesign da aba "Painel Clube & Organizador"
//     (/organizer): correção dos TS1005 em src/lib/supabase/types.ts causados
//     pelo re-achatamento do formatter em tipos inline, kit visual premium
//     (panel-visuals.tsx) confirmado plugado em ChampionshipsList.tsx (herói,
//     KPIs, pílulas de abas, busca, vazios/loading) e card "Enviar oportunidade"
//     (OpportunityEntryCard) preservado no topo da aba. Nenhuma mudança
//     funcional: handlers, hooks, consultas e rotas intocados.
// v0.0.1514 — Onda 2 fechada: "Meus Matches" (/oportunidades/meus-matches) no
//     ar — matches sugeridos com os motivos EXATOS do RPC match_find (nenhuma
//     precisão estatística inventada), interesses enviados/recebidos com
//     aceitar/recusar/cancelar, conexões aceitas e encerramento de procura —
//     tudo via seekingService (sem dado fictício; vazios convidam à ação).
//     Fonte única de LEVEL_OPTIONS/SPORT_OPTIONS em match-shared.tsx,
//     consumida também pelos formulários "Meu time procura" e "Estou
//     procurando equipe" (TS2305 eliminado). Rotas registradas no App.tsx.
// v0.0.1506 — Botão mágico de OPORTUNIDADE na aba Painel Clube
//     (/organizer): "Enviar Oportunidade" virou botão-herói premium
//     (PanelMagicButton no kit panel-visuals.tsx) — moldura dourada
//     luminosa em degradê roxo→dourado, glow pulsante SUAVE (2 ciclos,
//     motion-reduce respeitado), varredura de luz no hover/toque e
//     sparkles ✨ em CSS puro. Copy nova ("Conecte atletas à próxima
//     grande chance") e novo keyframe goplay-magic-glow em main.css.
//     Comportamento intacto: canSubmit() continua a porta de exibição e
//     o toque segue para /oportunidades/enviar.
// v0.0.1515 — Correção do build da Onda 2: SPORT_POSITIONS_CATALOG exportado
//     de src/services/sport-positions-catalog.ts na forma consumida pela
//     Central (array {sport, sportLabel, positions} com posições REAIS por
//     modalidade — natação/atletismo etc. com lista vazia por design) e
//     hook use-position-options alinhado via positionsForSport(); TS1005 em
//     MyMatchesPage.tsx corrigido com a convenção formatter-proof (interface
//     SeekingRow nomeada). Zero mudança funcional nas telas da Onda 2.
// v0.0.1519 — Kit visual dourado da Central de Oportunidades no ar: botão
//     mágico Filtros e cards de resultado na lista (MagicGoldButton/
//     GoldResultCard), 3 cards-caminho do hub (GoldLinkCard), ShareActions
//     premium no detalhe (GoldSoftButton) e CTAs dourados nos formulários e
//     Meus Matches (GoldPillButton/GoldSoftButton) — módulo próprio
//     opportunity-visuals.tsx, sem tocar handlers/rotas/serviços. Correção do
//     MISSING_EXPORT do build anterior: o kit exporta MagicGoldButton (não
//     GoldMagicButton) e o uso na lista foi alinhado às props do kit.
// v0.0.1520 — Redesign dourado mágico da Central de Oportunidades: botões e
//     cards com visual de ouro (moldura degradê roxo→dourado, glow suave,
//     varredura de luz, sparkles ✨ e resposta tátil). Aplicado nos 6 pontos
//     mapeados: (1) 3 cards do hub (/oportunidades) via OpportunityGoldCard,
//     (2) botão "Interesse ✨" e (3) botões "Aceitar" / "Recusar" em Meus
//     Matches (/oportunidades/meus-matches) via OpportunityActionButton,
//     (4) CTA "Enviar vaga ✨" no formulário de time, (5) CTA "Publicar vaga ✨"
//     no formulário de atleta via OpportunityHeroButton, e (6) botões de
//     compartilhar (Compartilhar, WhatsApp, Copiar link) no detalhe da
//     oportunidade. Textos enxutos e diretos para visualização mobile.
//     Preservação integral de regras de negócio, canSubmit, rotas e tabelas.
// v0.0.1522 — Dois bugs da Central corrigidos na causa raiz: (1) "children is
//     not defined" ao abrir "Buscar vagas" — OpportunityMagicButton renderizava
//     {children} sem recebê-lo nas props (agora desestruturado, tipo
//     OpportunityMagicButtonProps com children?: ReactNode; GoldGradientText
//     com interface nomeada formatter-proof e uso sem a prop inexistente
//     as="h1" no formulário de atleta, agora <h1> real envolvendo o texto).
//     (2) Navegação com recarga do app inteiro (splash de boot) — GoldLinkCard
//     usava <a href> cru; agora <Link> do react-router (SPA real) e as 7 rotas
//     da Central entraram no prefetch de janela ociosa (prefetch-routes.ts),
//     eliminando o fallback de chunk no 1º toque. Visual dourado intacto.
// v0.0.1527 — C2.1 concluída e commitada: INTEGRAÇÃO REAL CHAT+NOTIFICAÇÕES no aceite de
//     interesse e EXPIRAÇÃO AUTOMÁTICA agendada. No aceite (interest_respond),
//     conversa privada canônica criada/reutilizada (participant1<participant2,
//     UNIQUE — nunca duplica) e notificações 'connection'/'interest'
//     idempotentes no sistema existente; botão "Conversar" em Meus Matches
//     navega via SPA (/messages/user-{id}) sem recarregar o app. Expiração:
//     cron job goplay-match-expire-hourly (0 * * * *) chamando
//     opportunity_auto_expire + sport_seeking_auto_expire — histórico
//     preservado, não toca cancelado/encerrado/sem prazo, conexões aceitas
//     permanecem. Menores seguem bloqueados no interest_send.
// v0.0.1533 — C3 (Candidatura Inteligente) FECHADA no frontend: detalhe da
//     oportunidade com query nas colunas reais (status='publicada', sem
//     verification_state em sport_opportunities), ApplicationModal renderizado
//     e ligado via applicationService (RPCs application_submit / application_cancel
//     — duplicata amigável ALREADY_APPLIED, nunca erro cru), CTA "Entrar para se
//     candidatar" para não logados, rota /oportunidades/candidaturas registrada,
//     card Minhas Candidaturas na Central e ReceivedApplicationsPanel na aba
//     Candidaturas do painel do organizador (organizer_profiles.profile_id).
// v0.0.1535 — C4 — PARTE 1 (BACKEND) — Inteligência da Central de
//     Oportunidades no banco: migration 20261210000000 com (a)
//     sport_opportunity_favorites (UNIQUE por usuário/oportunidade, RLS
//     dono-only), (b) sport_alert_preferences (RLS dono-only), (c) RPC
//     opportunities_for_you (recomendação com motivos legíveis, SEM
//     percentuais — reutiliza os princípios do match_find), (d)
//     opportunity_favorite_toggle / opportunity_favorites_list, (e)
//     alert_preferences_get / alert_preferences_upsert, (f)
//     alert_notify_new_opportunity (padrão opportunity_notify_once +
//     UNIQUE anti-duplicata, nunca notifica o próprio organizador), (g)
//     opportunity_track_event → analytics_events ('opportunity_view',
//     'opportunity_click', 'recommendation_shown' — recomendação exibida
//     NUNCA conta como candidatura/conversão) e (h)
//     admin_opportunity_dashboard (admin-only, indicadores REAIS —
//     eventos de interação separados das métricas de negócio). Serviço
//     frontend src/services/opportunities-intelligence.ts (wrappers
//     tipados, formatter-proof). Nenhuma tela alterada — frontend C4 vem
//     na parte 2.
// v0.0.1544 — FOOD SPORT F3 — fechamento (parte 2):
// (1) aba "FOOD SPORT" montada no AdminDashboard (TabsTrigger orange +
//     TabsContent com FoodEditorialAdminSection — aprovar/publicar, rejeitar,
//     arquivar, editar título/resumo editorial), separada da Arena Go;
// (2) ingestão editorial disparada manualmente: causa raiz de ZERO linhas
//     food_sport era classifySportAndCategory SEM retorno de fallback —
//     texto sem palavra-chave esportiva (todo o feed de saúde/OMS) retornava
//     undefined e a fonte inteira abortava ("Cannot read properties of
//     undefined (reading 'category')"). Fallback adicionado (sport=Outros,
//     category=Geral) e deploy da edge; Agência Brasil — Saúde e OMS agora
//     ingerem (rascunhos inseridos); publicação no hub food_sport continua
//     condicionada a food_relevance='principal' do classificador.
// v0.0.1553 — FOOD SPORT F5 — fechamento (tribos): fix do TS1005 em
//     src/lib/supabase/types.ts:4375 (bloco de função formatter re-achatado,
//     reescrito formatter-proof multilinha), resíduo total_undefined_guard
//     removido de FoodTribesSection.tsx, novo FoodTribeDetailPanel.tsx
//     (detalhe da tribo com posts F2 + editorial F3, contagens reais,
//     filtro de modalidade do catálogo oficial — modalidade ativa tem
//     prioridade sobre a categoria da tribo, compartilhamento padrão F4),
//     e FoodTribesSection montado na página FoodSport. F1–F4 preservadas.
// v0.0.1557 — FOOD SPORT F6 — fechamento final (denúncias no admin):
//     novo FoodReportsAdminSection.tsx (lista via food_reports_admin_list,
//     filtros tipo/motivo/status, conteúdo denunciado via food_report_content,
//     decisões aprovar/ocultar/remover/descartar/restaurar via
//     food_report_decide com justificativa obrigatória, histórico
//     append-only em food_moderation_log), aba "Denúncias Food Sport"
//     integrada ao AdminDashboard ao lado da aba FOOD SPORT, e migration
//     suplementar 20261213140000: food_report_decide aceita redecisão sobre
//     denúncia já decidida (reabrir/reverter), log continua append-only.
// v0.0.1559 — FOOD SPORT F7.1 — execução editorial CFN (itens 1 e 2 da
//     auditoria, sem exclusão): migration 20261215000000 publica Danone e
//     Guia de Fiscalização (status published + content_type Notícia +
//     food_relevance principal + hub food_sport + published_at), arquiva 16
//     registros (9 fora de escopo + gêmeos + 2 duplicatas dos publicados)
//     via status='archived' com justificativa e histórico em
//     food_moderation_log (content_type='editorial', action aprovar/
//     descartar, admin_id real), preserva CAPES/CONSEA como rascunho, NUNCA
//     DELETE (7 pares intactos). Dedupe da edge ingest-news normaliza barra
//     final (variantes com/sem "/" no casamento + gravação sem barra).
// Bloqueio conhecido (autorizado pela dona): TS1005 na linha 14 de
// use-store-cart-ui.ts (arquivo protegido, preventAI).
// v0.0.1561 — fechamento da rodada editorial CFN: todos os blocos `Args:`
// inline de src/lib/supabase/types.ts (~32 funções, linhas 4089–4931)
// reescritos no padrão formatter-proof multilinha (um argumento por linha) —
// o lint:fix do run_qa não consegue mais achatá-los (TS1005 crônico desde
// 0.0.1521). QA fecha SÓ com o erro autorizado da Loja
// (use-store-cart-ui.ts:14, arquivo protegido preventAI). Commit também
// dispara rebuild do preview, que abortou por timeout na rodada anterior.
// Sem mudanças funcionais.
// v0.0.1580 — rodada técnica curta: reparo formatter-proof dos blocos `Args:`
// inline single-line que sobreviveram em src/lib/supabase/types.ts (quebra
// crônica do lint:fix: remove o ';' e vira TS1005). Sem mudanças funcionais.
// v0.0.1584 — Flyer Creator 2.0: correção do aviso react-hooks/exhaustive-deps
//     (effectiveTypography agora é uma constante de módulo, referência estável
//     entre renders — sem eslint-disable). Conferidos flyer-styles.ts e
//     flyer-generate.ts (import de StockItem e tipos — sem erros no tsc).
// v0.0.1585 — Flyer Creator: continuação da rodada interrompida — upload de
//     escudo do time (preview + PNG exportado, opcional/removível) e layout
//     compacto do editor com preview fixo durante a escolha de cores.
// v0.0.1586 — Flyer Creator: causa real do bug do "flyer sumindo" corrigida —
//     renderFlyerToCanvasInto agora é exportada pelo renderizador (a UI já a
//     chamava; sem ela TODO redesenho do preview lançava erro e o canvas
//     ficava apagado). Escudo-como-fundo agora é honrado no render; UI passa
//     badgeSpec ao export (preview = export). Sem migrations, sem backend.
// v0.0.1587 — Flyer Etapa A: interpretador conversacional PT-BR determinístico
//     (src/lib/flyer-conversation.ts) reescrito e válido — recebe mensagem +
//     FlyerArtSpec e devolve spec mutado (só os campos citados) + rótulos
//     honestos do que mudou; sem IA simulada, sem rede. Render agora consome
//     titleScale/badgeScale/emphasizedInfo em todos os layouts (efeito visual
//     real para "Aumente o nome dos times" e "Deixe o horário mais
//     destacado"). UI de chat fica para a Etapa B — FlyerCreator intacto.
// v0.0.1594 — FECHAMENTO da Etapa C do Flyer AI (preparação da geração real
//     de fundos por IA): (1) aviso honesto do comando /fundo ("recurso
//     desativado") movido para o ESTADO LOCAL do FlyerChatPanel — sem tocar
//     no hook protegido use-flyer-chat.ts (que não expõe notify); (2) blocos
//     `Args:` inline de src/lib/supabase/types.ts reescritos no padrão
//     formatter-proof multilinha; (3) flags de IA permanecem DESLIGADAS
//     (FLYER_AI_GATEWAY_ENABLED=false, GEMINI_API_KEY ausente) — nenhuma
//     chamada de rede ou paga parte do frontend. Editor, chat determinístico
//     da Etapa A e exportação PNG preservados.
// v0.0.1595 — REDESIGN PREMIUM da primeira tela do Criar Flyer (/explore/flyer):
//     experiência conversacional mobile-first ("Vamos criar seu flyer?") —
//     campo grande de descrição, botão "Adicionar imagens" com preview,
//     identificação, papel (escudo/fundo/referência), remoção individual e
//     validação (PNG/JPG/WebP, 5MB), botão único "✦ Criar meu flyer" com
//     feedback de processamento; templates movidos para área secundária
//     "Modelos e opções avançadas" (NENHUM template excluído); anexos vivem
//     no estado da TELA e sobrevivem à conversa; editor, chat da Etapa A,
//     histórico, export PNG e flags de IA DESLIGADAS preservados.
export const APP_VERSION: string = "v0.0.1596"
