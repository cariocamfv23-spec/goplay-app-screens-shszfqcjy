# AUDITORIA — CENTRAL DE OPORTUNIDADES ESPORTIVAS (Crescimento 1.0)

- **Data:** 2026-12-06 · **Versão auditada:** código em v0.0.1493 (preview servindo v0.0.1493 comprovado por fetch_url com cachebust em 2026-12-06)
- **Natureza:** auditoria SOMENTE LEITURA (código + catálogo do banco via information_schema + contagens reais via db_query). Nenhum arquivo funcional alterado neste commit — apenas este documento e bump de versão em `src/lib/app-version.ts`.
- **Modelo de formato:** `AUDITORIA-ARENA-GO-3.9.md` (commit 0.0.1494).
- **Objetivo:** preparar a Central de Oportunidades Esportivas — nova área que conecta atletas a oportunidades reais (peneiras, clubes procurando atletas, bolsas esportivas, projetos esportivos), todos os esportes, com verificação administrativa antes de publicar.

---

## 1. PERFIS DE ATLETAS — `public.profiles`

**O que existe (comprovado no banco, 12 registros totais):**
- Colunas esportivas reais em `profiles`: `sport` (text), `position`, `birth_date` (date), `city`, `state`, `bio`, `experience`, `previous_clubs`, `sports_goals`, `club_name`, `categories`, `specialties`, `certifications`, `institutional_description`, `contact_info`, `account_type` (enum `account_type_enum`), `is_demo` (bool), `is_admin` (bool), `pro_info_enabled`, `search_normalized` (usada pela busca sem acento, migration `20261102000000_unaccent_search.sql`).
- **Números reais:** 12 perfis → 10 atletas, 1 clube, 1 técnico. 9 com `sport` preenchido, 5 com `position`, 3 com `city`/`state`, 3 com `bio`, 8 marcados `is_demo=true` (**apenas 4 perfis reais não-demo**, dos quais 3 com dados esportivos completos: Futebol/Atacante, Futebol/Meio-campista, Jiu-jítsu/Faixa Roxa −82kg, ambos SP/SP). Distribuição por modalidade: Futebol 3, Jiu-jítsu 2, Natação 1, Judô 1, Basquete 1, Vôlei 1, sem esporte 3.
- Hooks/serviços: `src/hooks/use-auth.tsx`, `src/services/profiles.ts` (`profileService.getProfileById`, tipo `PublicProfileItem`).

**Usa dados reais?** Sim — perfis são Supabase puro; mas o volume real é mínimo (4 não-demo).
**Está funcional?** Sim.
**Pode ser reutilizada?** Sim — é a base da "compatibilidade" da Central (cruzar `sport`/`position`/`city`/`state` do atleta com a oportunidade).
**O que complementar:** colunas `categories` e `specialties` existem mas estão vazias em 100% dos registros; a compatibilidade fina (categoria sub-17, faixa, peso) dependerá de preenchimento no onboarding — hoje só `sport`/`position`/`city`/`state` são confiáveis.

## 2. PASSAPORTE ESPORTIVO

**O que existe:**
- Página `src/pages/profile/SportsPassport.tsx` (373 linhas), rotas registradas em `src/App.tsx` (linhas ~411–415): `/passport/:id`, `/passport`, `/p/:id` — **pública** (fora do grupo autenticado).
- Componentes: `src/components/passport/PassportCard.tsx`, `CompetitionHistory.tsx`, `Certifications.tsx`, `GoalsTracker.tsx`, `EventLinkDialog.tsx`, `StrategicVisualPassport.tsx`.
- Tabelas reais (migration `20261101230000_create_passport_tables.sql`): `passport_competitions` (colunas `user_id, name, date, role, result, verified, location, organizer`), `passport_certifications`, `passport_goals`. Store: `src/stores/usePassportStore.ts` (`loadAthleteData`). Stats agregadas: `athlete_stats` + RPC `get_public_athlete_stats` (migration `20261103021500`).
- **Dados reais:** `passport_competitions` = 2 registros, `passport_certifications` = 1, `passport_goals` = 0, `athlete_stats` = 2. Campo `verified` boolean já existe nas competições.
**Usa dados reais?** Sim (Supabase), volume baixo.
**Está funcional?** Sim — aba Card/Visual/Histórico/Certificados/Metas + botão "Vincular Evento" (owner) + compartilhamento público.
**Pode ser reutilizada?** Sim, de duas formas: (a) o selo "verificado" da Central pode espelhar o padrão `verified` do Passaporte; (b) a candidatura a uma oportunidade pode anexar o link público `/p/:id` como currículo esportivo do atleta — zero criação necessária.
**O que complementar:** nada estrutural; opcionalmente exibir o card do Passaporte dentro da candidatura.

## 3. BUSCA DE TALENTOS

**O que existe:**
- `src/services/search.ts` — `searchService.searchProfiles(filters)` com filtros `query, accountType, sport, position, city, state, includeDemo, page, pageSize`; paginação real (page size 12, máx 50), `ilike` tolerante + coluna `search_normalized` sem acento, `or(...)` sobre `full_name/sport/position/club_name/city/search_normalized`, ordenação por `created_at desc`.
- Páginas: `/explore/talents` (`src/pages/explore/TalentsList.tsx` — busca por texto + Sheet de filtros + badges de filtros ativos removíveis + opções audidadas em tempo real de `profiles`), e `/explore` (`src/pages/explore/Explore.tsx` — aba "Talentos" com `searchService`, chips e paginação).
**Usa dados reais?** Sim.
**Está funcional?** Sim.
**Pode ser reutilizada?** MUITO — é o padrão de busca que a Central deve copiar (busca por palavra-chave + chips + bottom sheet). Para a Central, o alvo da busca muda (oportunidades em vez de perfis), mas o contrato de filtros, debouce e paginação é reutilizável como referência direta.
**O que complementar:** um serviço análogo `opportunityService.searchOpportunities` espelhando `searchService`.

## 4. PERFIS DE CLUBES E TÉCNICOS

**O que existe:** `account_type_enum` com valores `athlete/club/coach` (coluna `profiles.account_type`). Páginas `src/pages/profile/ClubView.tsx` e `CoachView.tsx` para visualização.
**Dados reais:** 1 clube + 1 técnico, **ambos `is_demo=true` e sem nenhuma coluna esportiva preenchida** (sport/city/state/categories = NULL). Zero clube/técnico real.
**Pode ser reutilizada?** O tipo de conta sim; como *fonte de oportunidades* não — hoje nenhum clube real existe para publicar vagas. Consequência para a Central: na Fase 1, quem publica deve ser o admin (verificação administrativa exigida pelo usuário) e organizadores validados (`organizer_profiles.validation_state='validado'`, Fase 1 da 3.9) — não clubes auto-declarados.
**O que complementar:** fluxo de publicação por clube/técnico real fica para fase posterior; hoje o pipeline de validação de organizadores é o único "publicador" confiável.

## 5. EVENTOS E PENEIRAS

**O que existe (comprovado):**
- Tabela `public.events` (colunas reais): `creator_id, title, description, type (text, default 'event'), sport, category, event_date, event_time, city, state, location_name, address, banner_url, requirements, instructions, registration_deadline, max_participants, price, status ('draft'|'open'|'closed'|'canceled')`.
- Tabela `public.event_registrations`: `event_id, user_id, status, notes, attendance, athlete_status, status_updated_at`. Estados de inscrição (`src/services/events.ts`): `pending | approved | rejected | confirmed | canceled | waitlist`; avaliação do atleta: `inscrito | compareceu | aprovado | convocado | nao_selecionado` + tabela `event_evaluations` (rating, strengths, improvements, internalNotes, visibleToAthlete).
- Serviço `src/services/events.ts` (`eventsService`: getEvents com filtro por type, registerForEvent, cancelRegistration, getEventRegistrations). Páginas: `/events`, `/events/:id`, `/explore/events` (`EventsList.tsx` com filtro de tipo "Peneira Oficial").
- **Dados reais:** 3 eventos (2 do tipo `tryout` — "Peneira Oficial 2025 Sub-17/Sub-20" Campinas/SP e "Peneira do Timão" SP — 1 `championship`), 5 inscrições (2 pendentes), 0 avaliações.
- **FLUXO DE PENEIRA JÁ EXISTE E NÃO DEVE SER DUPLICADO:** tipo `tryout` + inscrições + presença + avaliação/convocação do atleta.
**Pode ser reutilizada?** Sim — a Central deve LINKAR com peneiras existentes (tipo de oportunidade "peneira" → `events` com `type='tryout'`), e usar `event_registrations` quando a oportunidade tiver inscrição própria. Criar uma segunda tabela de inscrições seria duplicação.
**O que complementar:** a Central adiciona tipos que `events` não cobre (clube procurando atleta, bolsa, projeto social) e o estado de candidatura com verificação administrativa.

## 6. NOTIFICAÇÕES

**O que existe:**
- Tabela `public.notifications`: `user_id, actor_id, type (text), title, message, link, read, source_id, reason` — 88 registros reais, tipos em uso: comment (41), like (16), referral_reward (13), follow (7), message (6), event_registration (2), mention, pro_contact_request, registration_received.
- Push Web: tabela `public.push_subscriptions` (5 registros) + edge function `send-push` (`src/services/push-notifications.ts`).
- **Padrão de disparo comprovado em código:** insert direto em `notifications` + push não-bloqueante via `pushNotificationService` — ex. `src/services/chat.ts` (linhas ~473–530) e `src/services/connections.ts` (linhas ~93–124). Realtime habilitado (migration `20261018073500`).
**Pode ser reutilizada?** Sim, integralmente: novos tipos `"new_opportunity_match"` (nova oportunidade compatível com o perfil do atleta) e `"application_status_changed"` (mudança de situação de candidatura) são apenas novos valores de `type` — nenhum schema novo. O `link` já aceita rota interna (ex.: `/oportunidades/:id`).
**O que complementar:** nada estrutural; apenas os novos `type` + lógica de matching na Fase 4.

## 7. CHAT

**O que existe (somente mapeamento, conforme pedido):**
- Tabelas `public.conversations` (`participant1_id, participant2_id, last_message_text, last_message_at`) e `public.direct_messages` (`conversation_id, sender_id, content, message_type, media_url, file_name, metadata jsonb, read_at, story_id`). RPC `get_or_create_conversation`. Dados reais: 2 conversas, 6 mensagens.
- Serviço `src/services/chat.ts`; páginas `/messages`, `/messages/:id`, `/messages/new`.
**Pode ser reutilizada?** Sim para contato futuro atleta↔organização: a oportunidade/candidatura pode carregar `profile_id` do publicador e reusar `get_or_create_conversation`. Nada a criar.

## 8. PAINEL ADMINISTRATIVO

**O que existe:**
- `/admin` → `src/pages/admin/AdminDashboard.tsx` com abas: metrics, reports, emails, rewards, referral-tests, store, **arena** (→ `AdminArenaManager`), users.
- `src/components/admin/AdminArenaManager.tsx` (1467 linhas) tem 5 abas internas (`TabsList grid-cols-5`): `articles`, `sources`, `ingestion`, `competitions` (→ `AdminArenaCompetitions`), `organizers` (→ `OrganizerAdminTab`, Fase 1 da 3.9).
- `OrganizerAdminTab.tsx` é o modelo exato de aba de moderação: stats por estado, lista, dialog de detalhe, ações via RPC com justificativa, histórico.
**Onde a aba "Oportunidades" se encaixa:** dentro de `AdminArenaManager` como 6ª aba (`value="opportunities"`, `grid-cols-6`, componente `src/components/admin/AdminOpportunitiesTab.tsx` seguindo o padrão de `OrganizerAdminTab`), OU como aba nova no `AdminDashboard` — recomendado DENTRO do AdminArenaManager se a Central ficar sob /arena (mesma família de moderação de conteúdo esportivo), replicando o par stats+lista+dialog de decisão.
**Usa dados reais?** Sim (tudo Supabase/RLS).

## 9. PERMISSÕES E RLS

**O que existe (comprovado em pg_proc e migrations):**
- `is_current_user_admin()` — SECURITY DEFINER, 1 ocorrência em pg_proc; tabela `public.admin_users` (1 registro real); campo `profiles.is_admin` (1 perfil).
- Padrão da Fase 1 da 3.9 (migration `20261204130000_arena_go_39_phase1_organizer_profiles.sql`), a ser replicado:
  - enum de estado (`organizer_validation_state`: iniciado/aguardando_validacao/validado/rejeitado/suspenso);
  - RLS: dono gerencia a própria linha só em estados editáveis; admin decide tudo via policies com `is_current_user_admin()`;
  - histórico append-only (`organizer_validation_history`) SEM policy de UPDATE/DELETE (imutável pelo dono);
  - **RPCs SECURITY DEFINER** `organizer_submit_for_validation()` e `organizer_admin_decide(p_organizer_id, p_action, p_justification)` retornando `jsonb_build_object('ok', ...)` — validação de regras NO SERVIDOR, nunca confiar na UI;
  - índice único parcial (um registro ativo por usuário);
  - trigger `goplay_touch_updated_at()` para updated_at;
  - convenção: **reemitir GRANTs de service_role após toda migration** (news_*/app_configs etc.) — migrations dedicadas como `20261202000100_regrant_service_role_news_ingestion.sql`.

## 10. ESTRUTURA DE PARCEIROS

**Verificação:** NÃO EXISTE estrutura de parceiros/patrocínio real. Comprovado por to_regclass: `public.sponsors` = NULL, `public.partners` = NULL. O que existe é mock: `/explore/sponsorship` (`src/pages/sponsors/SponsorshipMatch.tsx`) renderiza `mockTalents` de `src/lib/data.ts` (dados fictícios, sem backend), e `/explore/scholarships` (`Scholarships.tsx`, `ScholarshipDetails.tsx`, `ScholarshipApplication.tsx`) usa `mockScholarships` de `src/lib/data.ts`. **Conclusão: "bolsas esportivas" na Central será o PRIMEIRO uso real desse domínio — as telas mock atuais são referência de UI apenas e devem ser substituídas, não integradas.**

## 11. COMPARTILHAMENTO

**O que existe:** padrão `navigator.share` com fallback `navigator.clipboard.writeText` no Passaporte (`SportsPassport.tsx`, método `handleShare`, linhas ~116–145): monta `${origin}/passport/${id}`, trackeia com `analyticsService.trackProfileShare`, toast de confirmação. Rotas curtas `/p/:id` já são compartilháveis.
**Pode ser reutilizada?** Sim — copiar o mesmo utilitário/padrão para compartilhar `/oportunidades/:id` (e candidaturas). Zero criação estrutural; vale extrair helper compartilhado na Fase 2.

## 12. BANCO / MIGRATIONS

**Estado (75 arquivos em `supabase/migrations/`):** base em `20261018003000_create_profiles_and_auth_trigger.sql`; recentes relevantes: `20261130164800_arena_competitions.sql` (13 registros reais, claim_status/claimed_by — 0 claimed), `20261204000000_arena_go_39_summary_repair.sql`, `20261204000010_arena_go_39_thumbs_and_grants.sql`, `20261204130000_arena_go_39_phase1_organizer_profiles.sql`, `20261205000000_arena_go_391_numeric_entities_fix.sql`, `20261205180000_upgrade_tiny_news_thumbnails.sql`, `20261205193000_arena_go_cron_schedule_and_sport_images.sql`, `20261205200000_arena_purge_logo_images.sql`.
**Convenções a seguir na Central:**
1. Migration única nomeada `2026MMDD000000_central_oportunidades_fase1.sql` (nunca reusar versão de list_migrations);
2. RLS em TODA tabela nova;
3. GRANTs de service_role reemitidos ao final da migration (e/ou migration separada `_grants.sql`, padrão `20261127232300`);
4. RPC SECURITY DEFINER para toda decisão de estado;
5. enum com CHECK ou ENUM type próprio;
6. `goplay_touch_updated_at()` trigger;
7. tipos TS: interfaces nomeadas multilinha (formatter-proof) — tipos inline de 1 linha são re-achatados pelo formatter e quebram o build (memória 0.0.1349 / organizers.ts).

## 13. ROTAS E NAVEGAÇÃO

**Como a Arena foi registrada (modelo a copiar):** em `src/App.tsx`, dentro do grupo autenticado (entre `/infinity-hub` linha ~520 e `/food-sport`): `<Route path="/arena" element={<ArenaGo />} />` (linha 524), `/arena/competicao/:id` e `/arena/organizador` (OrganizerSignupPage, linha ~530). Navegação principal: `src/lib/navigation.ts` — `ALL_GOPLAY_NAV_ITEMS` canônico (Home, MOVE, Explorar, Loja, Nexus, Painel Clube, Perfil, Food, Arena Go, Copa 26 flag) compartilhado por `BottomNav` (mobile) e `DesktopSidebar`; a Arena é acessada como item "Arena Go" da nav, e subáreas (organizador) por entrada contextual (`OrganizerEntryCard.tsx`).
**Onde a Central entra:** `<Route path="/oportunidades" element={<OpportunitiesHub />} />` + `/oportunidades/:id` logo após as rotas `/arena` (~linha 532). Duas opções de acesso: (a) item na lista de categorias do `/explore` (aba Amador/Pro — `amateurIds`/`proIds` em `Explore.tsx` linhas ~157–179, hoje scholarship/sponsorship são "Pro") e (b) entrada contextual dentro de `/arena` como a Arena faz com o organizador. Recomendado (b) + card no Explore, sem novo item de nav principal (nav já tem 9 itens no A54).

## 14. RESPONSIVIDADE / PWA

**Padrão atual:** mobile-first validado no Samsung A54 via PWA/Chrome. Padrões reutilizáveis comprovados: `min-h-dvh`/`pb-20` para bottom nav, `container max-w-* mx-auto p-4 pb-20 space-y-6` (Passaporte), sticky headers com `backdrop-blur` (`bg-background/95 backdrop-blur-xl border-b` — SponsorshipMatch/TalentsList), Sheets do shadcn para filtros no mobile, `animate-fade-in`. PWA: `src/lib/dynamic-pwa.ts`, `pwa-inject.ts`, `PWASettings.tsx`. Componentes de layout: `Layout.tsx`, `BottomNav.tsx`, `DesktopSidebar.tsx`, `TopBar.tsx`, `PageLoader.tsx`, `ErrorState.tsx`.
**Regra de ouro do projeto:** componentes full-height com `min-h-dvh` (nunca `h-screen`), imagens com dimensões/aspect fixos, `motion-reduce:` em animações.

## 15. PREVIEW

**Comprovado por fetch_url em 2026-12-06 (com cachebust):** `https://goplay-app-screens-11312--preview.goskip.app` está **NO AR e servindo v0.0.1493** (banner "Goplay v0.0.1493" no HTML). Ou seja: a Fase 1 da 3.9 (0.0.1495) ainda NÃO aparece no preview servido; a última versão publicada continua sendo a 0.0.1493 (3.12 — filtros compactos). Histórico crônico de timeouts do pods-manager persiste como risco para o próximo commit (0.0.1495/0.0.1496): se abortar, rebuild manual no Builder é o caminho comprovado.

## 16. FILTROS COMPACTOS (referência de UX)

**O que existe:** `src/pages/arena/ClassifiedFiltersPanel.tsx` (678 linhas) + `classified-filters-types.ts` (113) — entregue na 3.12: UMA barra compacta (~120px) com só Modalidade + Categoria visíveis + botão "Filtros"; os demais critérios (Região, Localização, Período, Área, avançados) abrem em **bottom sheet** (shadcn `Sheet`) com handle e backdrop; filtros ativos como chips removíveis (Badge + X), cores Roxo Serenity/Dourado Soft, `ArenaSportIcon` nos selects, busca interna em selects longos (`FilterSelect searchable`), `safeFacets` com defaults defensivos, contrato `ClassifiedFiltersState` + `onChange/onClear` isolado do consumidor (`ArenaGo.tsx` não mudou de contrato).
**Pode ser reutilizada?** Sim — é o padrão a clonar para os filtros da Central (Modalidade + Tipo de oportunidade visíveis; Categoria/Região/Localização/Verificado no bottom sheet). Contrato análogo: `OpportunityFiltersState` + `OpportunityFiltersPanel` em novo arquivo (não reutilizar o arquivo da Arena para não acoplar).

---

# (a) REUTILIZÁVEL SEM DUPLICAR

| Domínio | Reutilizar como está | Não duplicar |
|---|---|---|
| **Peneiras** | `events` com `type='tryout'` + `event_registrations` (estados pending→approved→confirmed, waitlist) + `event_evaluations` (aprovado/convocado) | NUNCA criar tabela de inscrição de peneira nova; oportunidade do tipo "peneira" LINKA para `events.id` |
| **Passaporte** | Link `/p/:id` como currículo anexado à candidatura; padrão de campo `verified` como referência de selo | NÃO criar currículo paralelo |
| **Notificações** | `notifications` (novos `type`: `new_opportunity_match`, `application_status_changed`, campo `link` aponta para a rota) + `push_subscriptions`/`send-push` | NÃO criar tabela de notificação própria |
| **Busca** | Padrão `searchService.searchProfiles` (paginação, ilike+`search_normalized`, chips, bottom sheet) | NÃO acoplar em ClassifiedFiltersPanel; clonar contrato |
| **Admin** | Aba nova dentro de `AdminArenaManager` (padrão `OrganizerAdminTab`); `is_current_user_admin()` + RPC SECURITY DEFINER + histórico append-only | NÃO criar segundo painel admin |
| **Publicador verificado** | `organizer_profiles.validation_state='validado'` já é a identidade verificada existente (0 registros hoje) | NÃO criar outra verificação de identidade |
| **Chat** | `conversations`/`direct_messages` + RPC `get_or_create_conversation` para contato atleta↔organização | NÃO criar mensageria própria |
| **Compartilhamento** | Padrão `navigator.share` + clipboard do Passaporte | — |
| **Estrutura base** | enum `account_type`, colunas esportivas de `profiles`, `goplay_touch_updated_at`, convenção de GRANTs | — |

# (b) O QUE A CENTRAL PRECISA CRIAR

**Prova de inexistência (to_regclass via db_query, executada nesta auditoria):** `sport_opportunities`, `opportunities`, `opportunity_applications`, `applications`, `candidaturas`, `oportunidades`, `trials`, `peneiras`, `tryouts`, `clubs`, `teams`, `scholarships`, `sponsors`, `partners` — **todos NULL (não existem)**. Existem apenas: `event_evaluations`, `organizer_profiles`, `arena_competitions` (das tabelas testadas afins). Nenhuma tabela de oportunidades/candidaturas foi criada nesta auditoria.

A Central precisa CRIAR (Fase 1):
1. **`public.sport_opportunities`** — id, publisher_profile_id (FK profiles), publisher_type (admin|organizador_validado), kind (peneira_linkada|clube_procura_atleta|bolsa|projeto_social), title, description, sport, category, city, state, modality_online bool, link_event_id (FK events, quando peneira), link_url, deadline, validation_state (reusar os 5 estados da 3.9: iniciado/aguardando_validacao/validado/rejeitado/suspenso), rejection_reason, published_at, created/updated.
2. **`public.opportunity_applications`** — opportunity_id, athlete_profile_id, status (enviada/em_analise/aprovada/rejeitada/encerrada), passport_link, message, reviewed_by/reviewed_at, created/updated; índice único parcial (uma candidatura ativa por atleta por oportunidade).
3. **`public.opportunity_validation_history`** — append-only espelhando `organizer_validation_history` (action, previous_state, new_state, performed_by, justification).
4. RPCs SECURITY DEFINER: `opportunity_submit_for_validation()`, `opportunity_admin_decide(...)`, `opportunity_apply(...)`, `opportunity_decide_application(...)`.
5. RLS: publicação só de `validado`; leitura pública só de publicadas; histórico sem UPDATE/DELETE.
6. Front: `OpportunitiesHub` (+ rota `/oportunidades`), `OpportunityFiltersPanel` (clone do padrão 3.12), service `src/services/opportunities.ts` (formatter-proof), aba `AdminOpportunitiesTab` no AdminArenaManager.
7. Notificações: novos `type` na tabela existente.

# (c) RISCOS E DEPENDÊNCIAS

1. **Preview/build:** timeouts crônicos do pods-manager (14+ abortes, 0.0.1481–0.0.1490). Preview atual no ar com v0.0.1493, mas cada commit pode abortar; rebuild manual no Builder é o caminho comprovado. Validar visual no A54 só depois do preview subir.
2. **Volume de dados real mínimo:** 4 perfis não-demo, 0 organizadores validados, 0 clubes reais, 3 eventos. A Central nasce quase vazia — empty states profissionais obrigatórios (padrão TalentsList: "Nenhum talento encontrado" sem mocks) e plano de povoamento real (organizações reais submetidas à validação).
3. **Duplicação com eventos/peneiras:** maior risco de produto — a regra é: peneira SEMPRE via `events` (type tryout), Central agrega/linka. Precisa ficar explícito no design para o usuário leigo não publicar a mesma coisa duas vezes.
4. **Mock a substituir:** `/explore/scholarships` e `/explore/sponsorship` são 100% mock (`lib/data.ts`) — a Central de Bolsas pode confundir o usuário se os dois coexistirem; plano de redirecionamento/substituição necessário.
5. **Formatter da plataforma:** tipos inline TSX/TS de 1 linha são re-achatados e quebram o build — usar interfaces nomeadas multilinha desde o primeiro arquivo.
6. **GRANTs pós-migration:** reemitir service_role ao final de cada migration (convenção news_*).
7. **Fase 1 da 3.9 ainda não no preview** (serve v0.0.1493): testes do fluxo organizador no A54 seguem pendentes e compartilham o mesmo gargalo de build da Central.

# (d) PLANO EM FASES RECOMENDADO

- **Fase 1 — Estrutura + verificação admin + publicação:** migration única (tabelas + RLS + RPCs + GRANTs), service + tipos formatter-proof, rota `/oportunidades` com lista pública (só validadas), página de submissão para organizadores validados, aba `AdminOpportunitiesTab` (aprovar/rejeitar/suspender + histórico), compartilhamento. Critério de aceite: publicar → validar → aparecer na lista, tudo com usuário real via A54.
- **Fase 2 — Descoberta/filtros:** `OpportunityFiltersPanel` (padrão compacto 3.12: Modalidade + Tipo visíveis, resto em bottom sheet, chips ativos), busca por palavra-chave com `search_normalized`, paginação, card no Explore (substituindo/absorvendo scholarships mock).
- **Fase 3 — Candidaturas:** `opportunity_apply` + minha área de candidaturas (estados), contato via chat existente, notificação `application_status_changed`, painel do publicador para gerir candidatos (padrão RegistrationsTab).
- **Fase 4 — Recomendações/notificações/parceiros:** matching inicial (sport+position+city contra o perfil, padrão searchService), notificação `new_opportunity_match` (tabela existente + push), peneiras linkadas a `events` com inscrição nativa, e abertura do domínio de parceiros (tabela própria só quando houver parceiro real — hoje INEXISTENTE).

---

## Resumo de comprovações desta auditoria (queries reais executadas)
- `profiles`: 12 totais / 10 atletas / 1 clube (demo) / 1 técnico (demo) / 9 com sport / 5 com position / 8 demo / 4 reais.
- `events`: 3 (2 tryout, 1 championship) · `event_registrations`: 5 (2 pending) · `event_evaluations`: 0.
- `passport_competitions`: 2 · `passport_certifications`: 1 · `passport_goals`: 0 · `athlete_stats`: 2.
- `notifications`: 88 (9 types em uso) · `push_subscriptions`: 5 · `conversations`: 2 · `direct_messages`: 6.
- `organizer_profiles`: 0 · `organizer_validation_history`: 0 · `arena_competitions`: 13 (0 claimed) · `news_articles`: 1062 · `arena_sport_images`: 21.
- `admin_users`: 1 · `is_current_user_admin()`: existe · RPCs 3.9 (`organizer_admin_decide`, `organizer_submit_for_validation`): existem · `get_public_athlete_stats`: existe.
- to_regclass: NENHUMA tabela de oportunidades/candidaturas/parceiros/bolsas existe.
- Preview: NO AR servindo **v0.0.1493** (fetch_url com cachebust, 2026-12-06).
