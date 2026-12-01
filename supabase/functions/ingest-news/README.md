# ingest-news — como disparar a ingestão

A edge function `ingest-news` é idempotente e roda em DOIS modos:

## Modo ingestão (default)
Chamada com `Authorization: Bearer <SERVICE_ROLE_KEY>` **ou sem header de
Authorization** (modo cron, exigido pelo deploy agendado da plataforma):

```
curl -sS -X POST \
  "https://<PROJECT_REF>.supabase.co/functions/v1/ingest-news" \
  -H "Content-Type: application/json" \
  -d '{"limit":1}'
```

- `limit` = número máximo de FONTES processadas na chamada (não de itens).
- A ordenação das fontes considera `last_fetched_at` nulo primeiro e depois o
  mais antigo, dentro da frequência (`update_frequency_hours`) da fonte.
- Cada fonte respeita sua `max_age_days` (profissionais 7d, CBDE 90, LINFA 180,
  LUF Amador 180).
- Duplicatas são cortadas por `dedupe_hash` (índice único em `news_articles`).

## Modo stats (sem tocar nos dados)
```
curl -sS -X POST ".../functions/v1/ingest-news" -H "Content-Type: application/json" -d '{"mode":"stats"}'
```

## Comprovação no banco (fonte LUF Amador - Uberlândia)
```
select * from public.news_source_runs where source_name like 'LUF%' order by fetched_at desc;
select id, title, area, level, region, state, city, published_at, status
from public.news_articles where source_id = 'cc655469-53f4-4197-9f6f-a01091612cb5';
```

Histórico (Arena Go 3.7, fechamento): fonte LUF ingerida com sucesso
(items_found=10, imported=1 na janela de 180 dias, 0 duplicatas); o artigo
caiu em `World` porque cita "Flamengo" (clube amador local homônimo) —
corrigido na 0.0.1452: frases amadoras fortes agora prevalecem sobre
`CLUB_HINTS` no classificador editorial, e a linha foi reparada no banco
para `area='Amateur'`.
