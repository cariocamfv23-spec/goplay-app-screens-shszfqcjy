# Auditoria Arena Go 3.9 — Diagnóstico (nenhuma alteração implementada)

Rodada exclusiva de auditoria. Nada de código funcional, migrations ou deploys foi alterado.

## 1. Versão no preview e estado do commit

- **Preview INDISPONÍVEL.** fetch_url em 4 variações da URL (`goplay-preview.goskip.app`, `--preview`, `-dev` e `-dev--preview`) retornou a página "Preview indisponível / Essa versão ainda não está pronta" — o problema crônico de timeout do pods-manager (13+ rebuilds abortados) continua. **Não foi possível comprovar a versão servindo ao vivo.**
- Última versão conhecida comprovada em rodada anterior: **v0.0.1490** (48 logos limpas + `isGenericLogoUrl` na edge; preview já indisponível naquela rodada).
- `src/lib/app-version.ts` existe no código-fonte (225 linhas); leituras neste run foram interrompidas por timeout do sandbox, então o número exato da const `APP_VERSION` não foi relido nesta rodada.
- Estado do commit: nada foi commitado nesta rodada (audit-only, conforme pedido).

## 2. O que a 3.8 entregou DE FATO (verificado no banco, não só no código)

Tabela `public.arena_competitions` — existe e é real:
- **13 competições, todas em SP** (estados distintos: 1). 9 com `validation_state='Confirmada'`, 4 `Encontrada`, 0 `Em verificação`.
- **6 com evidências reais** (jsonb `evidences` com texto/URL/data), fontes variadas (Prefeituras de Santos/Sorocaba/SJC/Osasco, A NAÇÃO, Agência Mural, Central Periférica/USP, ABC Agora, TVT News).
- Colunas da camada de validação nacional **existem na tabela real**: `validation_state` (CHECK com 6 estados), `discovery_source`, `evidences` (jsonb), `claim_status` (CHECK: nao_reivindicada/solicitada/verificando/concedida/recusada), `claimed_by`.
- **Nenhuma competição reivindicada**: todas `claim_status='nao_reivindicada'`, `claimed_by` NULL em todas — o fluxo de claim existe na estrutura, nunca foi usado.
- Dedupe real: índice único `(name_normalized, COALESCE(city,''))`; índices em city/situation/state/validation_state; trigger `handle_updated_at`.
- Duas camadas de status coexistem: `validation_status` (pendente/validada/rejeitada, antiga) e `validation_state` (pesquisa nacional 3.7.4, migration 20261201200000).

RLS real em `arena_competitions`:
- `arena_competitions_select_public`: SELECT público onde `validation_status <> 'rejeitada'`.
- `arena_competitions_write_admin`: ALL para `is_current_user_admin() = true` (função SECURITY DEFINER que consulta `admin_users` e `profiles.is_admin`).

Conteúdo noticioso real (contexto do portal): `news_articles` — World 659 published, Amateur 11 published, "A classificar" 273 published (+108/11 draft).

## 3. Frontend/painel que consome isso (código, existe)

- `/arena` (ArenaGo): abas World/Amateur/"A classificar", seção de competições embutida (`ArenaCompetitionsSection`) — destaques = `validation_state='Confirmada'`, agrupamento por cidade, filtro várzea/inscrições abertas; usa `competitionsService.listAllValid()`.
- `/arena/competicao/:id` (ArenaCompetitionDetail): exibe evidências, regulamento/página oficial/fonte; seção "Equipes, calendário e resultados" é placeholder ("só publicamos quando confirmado pelo organizador").
- Painel admin real: `AdminArenaCompetitions` dentro de `AdminArenaManager` (abas articles/sources/ingestion/competitions) — criar/editar/validar competições com indicadores reais (`adminListAll`, `adminStats`).
- Camada de serviço: `src/services/arena-competitions.ts` (competitionsService, ARENA_COMPETITION_SITUATIONS) + tipos em `src/types/arena-competitions.ts` (espelham a tabela).
- Taxonomia/classificador: `arena_categories` (dimension/value/label/sport_slug/applies_to_area, RLS admin-only) — existente e reutilizável.

## 4. O que a 3.9 precisaria CRIAR (nada disso existe — verificado com to_regclass)

Não existem no banco: `organizer_profiles`, `teams`, `clubs`, `club_members`, `competition_teams`, `competition_categories`, `competition_seasons`, `team_join_requests`, `organizer_validation_history`, `arena_competition_teams` (a única tabela "team/club/athlete" além disso é `athlete_stats`).

Estruturas existentes REUTILIZÁVEIS (sem duplicar):
- **Perfis**: `profiles` com `account_type_enum` ('athlete','club','coach') — já há 1 perfil club, 10 athlete, 1 coach reais. O enum **não tem** valor 'organizer'; organizador deve ser uma tabela/papel à parte (ou coluna de estado), não novo cadastro — regra do briefing: sem segundo cadastro.
- **Admin**: `is_current_user_admin()` + `admin_users` + `profiles.is_admin` — base pronta para o papel "Admin Goplay".
- **Eventos/inscrições**: `events` (creator_id, RLS select público/insert próprio) e `event_registrations` (policies que já reconhecem o criador do evento como "organizador") — o conceito de organizador já opera em eventos.
- **Categorias**: `arena_categories` é extensível para categorias por regulamento (dimension/value/sport_slug) — mas é classificação editorial; categorias de competição (Sub-15, Veterano 35+...) são outra coisa e podem usar o mesmo padrão de tabela.
- **Notícias**: `news_articles` + pipeline de ingestão já operantes (World/Amateur).
- **Passaporte/feed/chat/notificações**: existem como features do app (stores `usePassportStore`, `useFeedStore`, `useNotificationStorex`, chat em src/pages/messages) — 3.9 se integra a eles, não os recria.

## 5. Painel do organizador — onde se conecta

- Já existe `/organizer` (ChampionshipsList/CreateChampionship/ChampionshipDashboard com abas Visão Geral/Inscrições/Calendário/Resultados/Regulamento), mas é **100% local/mock**: `useChampionshipStore` (zustand persist) com dados fictícios de `src/lib/data.ts` (`Championship`, `ChampionshipParticipant`, `ChampionshipMatch`). Nada disso toca o Supabase.
- Decisão de arquitetura para a 3.9: ou (a) novo painel sob `/arena/organizador` ligado a `arena_competitions` + novas tabelas, ou (b) migrar o `/organizer` existente para o backend real. A (a) preserva melhor as restrições (não toca feed/eventos existentes), mas cria duas experiências de organizador — vale decidir com o usuário.

## 6. Riscos

- **Preview quebrado**: 14+ rebuilds abortados por timeout do pods-manager; só rebuild manual no Builder resolve. Qualquer fase da 3.9 não poderá ser validada no A54 até isso. **Bloqueador #1.**
- **`claimed_by` é `text`** (não uuid com FK para auth.users), enquanto `created_by` é uuid FK — inconsistência a corrigir/reconciliar no fluxo de claim.
- **RLS do claim**: hoje só admin escreve em `arena_competitions`. Um organizador validado precisará de policy própria (claim/update restrito a colunas), com cuidado para não abrir UPDATE geral.
- **Enum de perfil sem 'organizer'**: adicionar valor ao `account_type_enum` é migration destrutiva de risco baixo mas irreversível no Postgres; alternativamente, estado de organizador em tabela separada (recomendado — profiles RLS permite ao usuário editar o próprio perfil, e o estado de validação NÃO pode ser auto-atribuível).
- **Grants service_role**: convenção do projeto — migrations devem reemitir GRANTs em tabelas novas/tocadas (grants não visíveis por role read-only; verificável só via `has_table_privilege`, que hoje confirma service_role ok em arena_competitions/news_articles/app_configs).
- **Código protegido**: `use-store-cart-ui.ts` (Etapa 3 pausada / Loja Goplay) e Loja (`AdminStoreManager`, marketplace) fora do escopo — intocados.
- **Formatter da plataforma** re-achata tipos inline TSX/retornos tipados — usar interfaces nomeadas multilinha (formatter-proof) nas novas tipagens.
- Dois fluxos de "organizador" coexistindo (`/organizer` mock vs. novo painel real) pode confundir o usuário leigo.

## 7. Plano de fases sugerido (incremental, respeitando restrições)

- **Fase 0 (bloqueador)**: rebuild manual do preview no Builder; comprovar banner de versão ≥ v0.0.1490.
- **Fase 1 — Identidade do organizador**: migration `organizer_profiles` (user_id FK → auth.users, validation_state: Cadastro iniciado/Aguardando validação/Validado/Rejeitado/Suspenso, histórico em `organizer_validation_history`), RLS por função, GRANTs service_role. Sem tocar em `profiles.account_type`.
- **Fase 2 — Reivindicação**: UI "Sou o organizador" no detalhe da competição + envio de evidências; policy de UPDATE restrita (`claimed_by`, `claim_status`, evidências) para organizador validado; fila de validação na aba "competitions" do `AdminArenaManager` (admin aprova/recusa). Reconciliar `claimed_by` para uuid.
- **Fase 3 — Equipes/clubes**: tabela `teams` ligada a perfis existentes (account_type 'club' ou responsável athlete); sem novo cadastro de usuário; associação `arena_competition_teams` com situações do briefing (Convidada/Solicitou participação/Inscrição pendente/Confirmada/Desclassificada/Desistiu).
- **Fase 4 — Categorias/temporadas por regulamento**: tabela própria por competição (regulamento real manda; nada universal), reaproveitando padrão/RLS de `arena_categories`.
- **Fase 5 — Painel do organizador**: rotas sob `/arena/organizador` (minhas competições, equipes, categorias, calendários, inscrições, notícias, histórico); integrações com notificações/feed/chat/Passaporte por cima das features existentes.
- **Intocáveis em todas as fases**: Loja Goplay/marketplace, `use-store-cart-ui.ts` (Etapa 3), autenticação/RLS existente, feed, eventos, inscrições, Arena Go World/Amateur.

## 8. Critérios de aceitação da auditoria

1. **3.8 no banco vs. código**: distinguido acima — tabela+colunas de validação nacional EXISTEM no banco (db_describe_object), 13 SP reais com 6 evidências; painel/rotas existem em código; claim NUNCA usado (0 reivindicações).
2. **Tabelas/policies reutilizáveis**: verificadas no schema real (arena_competitions, profiles, events, event_registrations, arena_categories, is_current_user_admin, admin_users) — não só no código.
3. **O que criar**: listado na seção 4, sem duplicar estruturas (organizador = papel novo sobre perfis existentes, não novo cadastro).
4. **Fases com restrições marcadas**: seção 7, Loja e Etapa 3 intocadas.
5. **Versão/commit**: preview indisponível comprovado por fetch_url (4 URLs); última versão conhecida v0.0.1490; nenhum commit nesta rodada.
