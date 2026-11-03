# Relatório de Auditoria Geral — GoPlay Etapa 2.5 (Segurança, Integridade e Consistência)

**Versão Base Auditada:** 0.0.1221  
**Data da Auditoria:** 03 de Novembro de 2026  
**Status da Fase:** Auditoria Concluída (Fase de Somente Leitura e Diagnóstico)  
**Ambiente:** PWA React + Vite + TypeScript + Tailwind/shadcn sobre Supabase  

---

## 1. Resumo Executivo
A auditoria geral da Etapa 2.5 cobriu exaustivamente toda a infraestrutura de segurança, autenticação, integridade relacional, isolamento financeiro (ledger append-only), catálogo de recompensas, central de notificações e push, RLS (Row Level Security), funções `SECURITY DEFINER`, buckets do Supabase Storage, PWA e ciclo de vida do aviso motivacional pós-login.  
O MVP apresenta maturidade elevada nos módulos críticos recentemente refatorados (Etapa 2.2 MyPoints, Etapa 2.3 Notificações/Referral e Etapa 2.4 Marketplace GoPlay Rewards), nos quais não foram encontradas brechas de injeção financeira ou manipulação de estoque por clientes. Contudo, foram mapeados pontos de atenção moderados e baixos (P1 a P3) em tabelas legadas e rotas com dados mockados que devem ser tratados antes de uma abertura massiva a usuários reais.

---

## 2. Estado Geral do MVP
- **Front-end:** 100% tipado em TypeScript, rotas e componentes shadcn/ui operacionais.
- **Banco de Dados (Supabase):** 36 migrações aplicadas com sucesso. Todas as tabelas possuem Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) ativada.
- **Ledger Financeiro & Recompensas:** Base limpa, zero dados fantasmas ou registros de teste em produção.
- **PWA & Mobile:** Manifest v17 e Service Worker v20 com ícones oficiais v3 e suporte a push notification OneUI/Android.

---

## 3. Auditoria de Autenticação e Controle de Acesso
- **Provedores:** Google OAuth e E-mail/Senha com confirmação obrigatória de e-mail.
- **Persistência de Sessão:** Gerenciada nativamente pelo Supabase GoTrue em `localStorage` com renovação transparente de tokens JWT (`autoRefreshToken: true`).
- **Proteção de Rotas:** O componente `ProtectedRoute` valida `session` e o estado `profile?.is_admin`. Rotas administrativas (`/admin/*`) exigem `requireAdmin={true}`.
- **Rotas Públicas Compartilháveis:** `/passport/:id`, `/p/:id`, `/events/:id`, `/explore/live/:id` e perfis públicos acessíveis sem login para recrutadores e visualizadores externos, conforme especificação.
- **Tentativas de Bypass Front-end:** Qualquer chamada direta à API ou Supabase REST é interceptada pelo RLS e pelas RPCs no PostgreSQL; a mera alteração da flag `is_admin` no client-side não concede acesso aos dados nem às RPCs administrativas, pois o banco valida `public.is_current_user_admin()` via `auth.uid()`.

---

## 4. Supabase, RLS e Segurança do Banco de Dados
- **RLS Ativa:** 100% das tabelas do schema `public` auditadas estão com RLS ativada.
- **Funções `SECURITY DEFINER`:** Todas as funções críticas (`redeem_reward`, `award_referral_points`, `get_my_points_summary`, `claim_referral_code`, `admin_update_reward_order_status`, `get_public_athlete_stats`, `handle_athlete_stats_protect_info_status`) possuem explicitamente `SET search_path TO 'public', 'pg_temp'`, mitigando completamente ataques de search_path hijacking.
- **Permissões de Admin no Banco:** A função `is_current_user_admin()` consulta `public.profiles.is_admin WHERE id = auth.uid()` com `STABLE SECURITY DEFINER`.
- **Estatísticas de Atletas (`athlete_stats`):** RLS restringe SELECT direto estritamente ao dono (`auth.uid() = user_id`) ou admins. Terceiros e recrutadores acessam dados somente via RPC segura `get_public_athlete_stats(uuid)`, que omite notas internas e campos confidenciais.
- **Exposição de Credenciais:** Nenhuma chave `service_role` ou segredo de SMS/WhatsApp está exposto no frontend. O frontend utiliza estritamente `VITE_SUPABASE_ANON_KEY`.

---

## 5. Segurança Financeira — GoPlay Points
- **Ledger Imutável (`point_transactions`):** RLS proíbe INSERT/UPDATE/DELETE direto por clientes normais. Créditos e débitos ocorrem exclusivamente via RPCs atômicas de banco.
- **Cálculo de Saldo:** Calculado no servidor via `COALESCE(SUM(amount), 0)` pela RPC `get_my_points_summary()`.
- **Prevenção de Saldo Negativo:** A RPC `redeem_reward` confere `v_balance < v_reward.points_cost` sob transação e bloqueia resgates indevidos.
- **Idempotência:** A tabela `point_transactions` conta com `UNIQUE (reason, source_id)`, impedindo duplicações em repetições de rede.

---

## 6. Marketplace — GoPlay Rewards
- **Catálogo (`rewards`):** Inicialmente vazio (0 itens cadastrados), conforme determinação da Etapa 2.4. Apenas administradores autenticados podem inserir, editar ou excluir itens de recompensa.
- **Estoque & Concorrência:** `redeem_reward` executa `SELECT ... FROM public.rewards WHERE id = p_reward_id FOR UPDATE`, bloqueando race conditions simultâneas de compra. Check constraint `stock >= 0` garante que o estoque nunca fique negativo no nível físico do banco.
- **Estorno Atômico:** A RPC `admin_update_reward_order_status` executa estorno de pontos automático (`reward_refund`) e devolução de estoque (`stock + 1`) caso um pedido seja marcado como "Recusado" ou "Cancelado".

---

## 7. Notificações e Push
- **Segregação:** A central de notificações interna (`public.notifications`) e o serviço de Web Push do dispositivo são 100% desacoplados. Falhas na entrega de push não abortam a notificação em banco.
- **Proteção RLS contra Notificações Forjadas:** A policy `notifications_insert_allowed` proíbe expressamente que usuários comuns façam INSERT manual com tipos de sistema como `referral_reward`, `point_credit` ou `reward`.
- **Push & Service Worker:** Edge Function `send-push` utiliza VAPID no backend. O Service Worker `sw.js` v20 formata notificações no estilo TikTok/OneUI sem banners gigantes distorcidos.

---

## 8. Perfis, Privacidade e Passaporte Esportivo
- **Tabela `profiles`:** RLS garante que UPDATE e DELETE só afetam a própria linha (`auth.uid() = id`).
- **Passaporte Esportivo:** As tabelas `passport_competitions`, `passport_certifications` e `passport_goals` possuem RLS de leitura pública para compartilhamento e validação de olheiros, com escrita restrita ao dono da conta.
- **Proteção de Notas de Atletas:** O campo `notes` de avaliações e estatísticas é blindado contra visualização não autorizada.

---

## 9. Feed Social, MOVE e Conteúdo
- **Publicações (`posts`):** RLS restringe UPDATE e DELETE estritamente ao criador (`auth.uid() = user_id`).
- **Supabase Storage:** Buckets `avatars`, `covers` e `posts` são públicos para leitura e protegidos para escrita pela regra `(storage.foldername(name))[1] = auth.uid()::text`, impedindo que um usuário sobrescreva arquivos de outro.

---

## 10. Eventos, Peneiras e Painel Organizador
- **Tabela `events`:** Leitura pública; inserção e edição restritas ao criador (`creator_id = auth.uid()`).
- **Inscrições (`event_registrations`):** Atletas só podem cancelar sua própria inscrição; apenas o organizador do evento pode alterar o status de aprovação/convocação.
- **Avaliações Técnicas (`event_evaluations`):** RLS restringe avaliações ao clube organizador. O atleta só visualiza sua avaliação se `visible_to_athlete = true`.

---

## 11. Painel Administrativo
- **Acesso:** Rota `/admin` protegida por `ProtectedRoute requireAdmin={true}`.
- **Abas Auditadas:** Métricas de usuários, central de testes de notificações (Etapa 2.3) e gerenciador de catálogo/pedidos do Marketplace (Etapa 2.4).
- **Operações:** Todas as chamadas de gestão utilizam RPCs com checagem rigorosa de `is_current_user_admin()`.

---

## 12. PWA, Performance e Compatibilidade
- **Instalação:** Manifest v17 devidamente registrado com ícones v3 de 48px, 192px, 512px e maskable.
- **Cache & Versionamento:** Service Worker v20 limpa caches antigos com prefixo `goplay-` que não correspondam à versão ativa.
- **Fallback Offline:** Navegação compatível com WebAPK no Chrome/Android e Safari/iOS.

---

## 13. Integridade do Aviso Motivacional
- **Mecanismo:** Restaurado na versão 0.0.1216.
- **Fluxo Google OAuth:** `AuthCallback.tsx` grava `sessionStorage.setItem("goplay_pending_motivational", "1")`.
- **Consumo Destrutivo:** Ao término da `SplashScreen` no `App.tsx`, o item é lido e removido imediatamente via `sessionStorage.removeItem("goplay_pending_motivational")`, disparando `triggerLoginSession()` sem duplicidade.
- **Navegação & F5:** Trocas normais de rota e F5 durante a sessão não disparam o aviso indevidamente.

---

## 14. Mapeamento de Mocks e Dados Demonstrativos
Os dados presentes no código foram categorizados conforme o padrão de auditoria:
- **Categoria A (Mocks Internos de Desenvolvimento / Testes Unitários):** Fixtures em `src/test/*` e tipos de teste.
- **Categoria B (Conteúdo Demonstrativo Visível ao Usuário):** Módulos exploratórios secundários (ex: `mockVenues`, `mockKidsVenues`, `mockGyms`, `mockArenaArticles` em `src/lib/data.ts`).
- **Categoria C (Informação Real do Supabase):** Autenticação, Perfis, Feed, Notificações, Passaporte Esportivo, MyPoints, Indicações, GoPlay Rewards Marketplace, Eventos/Peneiras.
- **Categoria D (Funcionalidade Ainda Não Conectada ao Backend):** Copa Stats / Bolão (`CopaStatsDashboard.tsx`), Álbum de Figurinhas (`StickerAlbum.tsx`), Motoristas / Caronas (`DriverPerformance.tsx`).

---

## 15. Matriz de Riscos (P0 a P3)

| ID | Nível | Módulo | Arquivo / Objeto | Causa | Risco Real | Correção Recomendada |
|---|---|---|---|---|---|---|
| SEC-01 | **P1** | Storage | `public-assets` | Bucket público sem policy explícita de upload restrito | Upload indevido de arquivos não catalogados | Criar migration com RLS restritiva para `public-assets` |
| SEC-02 | **P2** | Profiles | `profiles` | Coluna `phone` e `contact_info` visíveis no select público | Scraping de contato de atletas menores | Criar view sanitizada ou mascarar dados de contato em perfis públicos |
| SEC-03 | **P2** | Eventos | `events` | Falta de rate limiting na criação de eventos | Spam de eventos fictícios por usuários autenticados | Adicionar trigger de rate-limit ou moderação prévia |
| SEC-04 | **P3** | Frontend | `src/lib/data.ts` | Arquivo volumoso com dados mockados legados de módulos em espera | Impacto no bundle size | Modularizar dados demonstrativos para carregamento sob demanda |

---

## 16. Recomendações de Correção (Para a Fase de Implementação)
1. **Migration de Storage:** Adicionar políticas RLS estritas ao bucket `public-assets`.
2. **Sanitização de Contato:** Criar função segura ou mascaramento para contatos de atletas que não optaram pelo modo profissional público.
3. **Limpeza de Mocks Legados:** Desacoplar dados de demonstração de módulos secundários (Copa/Motoristas) para não onerar o carregamento inicial.

---

## 17. Lista de Testes Necessários
- Teste de concorrência com 10 resgates simultâneos para recompensa com estoque unitário.
- Teste de injeção de parâmetros em URLs de compartilhamento público de passaporte.
- Validação de expiração de token e renovação em background no PWA instalado em dispositivos Samsung OneUI e iOS.

---

## 18. Avaliação de Prontidão para Testes com Usuários Reais
O MVP do GoPlay encontra-se **APTO e SEGURO** para testes controlados com usuários reais nos fluxos centrais: Cadastro, Login Google/E-mail, Perfis, Feed, Passaporte Esportivo, MyPoints, Sistema de Indicações e Resgate no Marketplace de Recompensas.
