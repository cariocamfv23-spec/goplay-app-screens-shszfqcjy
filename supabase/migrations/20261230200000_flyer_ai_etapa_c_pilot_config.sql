-- GOPLAY FLYER AI — ETAPA C: PREPARAÇÃO da geração real de fundos artísticos
-- por IA (Gemini). NADA é ativado aqui: NENHUMA chamada paga, NENHUMA geração.
--
-- A infraestrutura de controle de uso da Etapa B (tabela flyer_ai_requests +
-- chaves flyer_ai_enabled / flyer_ai_daily_limit_* em app_configs) permanece
-- INTACTA — nenhuma coluna nova de uso, nenhuma tabela nova. Esta migration
-- apenas ADICIONA chaves de configuração do piloto em app_configs:
--
--   flyer_ai_provider          — provedor do caminho de fundo IA (documentado)
--   flyer_ai_model             — modelo de geração de imagens confirmado na
--                                documentação atual do Google (Nano Banana)
--   flyer_ai_image_ratio       — proporção da arte (o flyer é 2:3 — a API
--                                aceita "2:3"; o canvas final 1080×1440 é
--                                composto pelo renderizador Goplay)
--   flyer_ai_image_size        — resolução de saída pedida ao provedor (1K =
--                                ~1MP; o renderizador escala para 1080×1440)
--   flyer_ai_pilot_max_images  — teto TOTAL de gerações do piloto (controle
--                                financeiro global; 0 = piloto fechado)
--
-- Ativação (decisão EXCLUSIVA da usuária, em outra rodada):
--   1) cadastrar GEMINI_API_KEY nos segredos das edge functions (Supabase);
--   2) update public.app_configs set value_int = 1 where key = 'flyer_ai_enabled';
--   3) definir flyer_ai_daily_limit_generate > 0 e flyer_ai_pilot_max_images > 0.
-- Enquanto flyer_ai_enabled = 0, o gateway responde GENERATION_DISABLED e o
-- chat não oferece nem simula geração.

insert into public.app_configs (key, value_int, value_text, description)
values
  ('flyer_ai_provider',
   null,
   'gemini',
   'Flyer AI Etapa C: provedor do caminho de geração de fundos artísticos (documentação atual do Google confirmada — https://ai.google.dev/gemini-api/docs/image-generation)'),
  ('flyer_ai_model',
   null,
   'gemini-nano-banana-2.1',
   'Flyer AI Etapa C: modelo de geração de imagens (família Nano Banana; US$ 0,0336/imagem 1K no tier pago standard, fonte: https://ai.google.dev/gemini-api/docs/pricing)'),
  ('flyer_ai_image_ratio',
   null,
   '2:3',
   'Flyer AI Etapa C: proporção pedida ao provedor (flyer 2:3; canvas final 1080x1440 composto pelo renderizador)'),
  ('flyer_ai_image_size',
   1,
   null,
   'Flyer AI Etapa C: resolução de saída do provedor (1 = ~1MP/1K; 2 = ~4MP/2K; 4 = ~16MP/4K) — 1K é a resolução do piloto (US$ 0,0336/imagem)'),
 ('flyer_ai_pilot_max_images',
  0,
  null,
  'Flyer AI Etapa C: teto TOTAL de gerações do piloto (controle financeiro global; 0 = piloto fechado até decisão da usuária)')
on conflict (key) do nothing;
