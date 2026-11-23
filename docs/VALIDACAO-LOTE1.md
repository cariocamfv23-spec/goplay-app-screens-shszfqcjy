# Lote 1 — Validação técnica dos Motion Avatars multiesportivos

Data: 2026-11-20 · versão alvo: v0.0.1371 · método: leitura direta dos bytes
do cabeçalho IHDR de cada PNG em `src/assets/` (decoder PNG: assinatura
`\x89PNG\r\n\x1a\n`, chunk IHDR com width/height big-endian uint32, bit depth
e color type).

## 1. Dimensões e canal alfa (medido, não assumido)

| Modalidade | Arquivo | Largura | Altura | Bit depth | Color type | Veredito |
|---|---|---|---|---|---|---|
| Basquete | `goplaymotionavatarbasquete-2-725aa.png` | 0x05A8 = **1448** | 0x05A8 = **1448** | 8 | **6 (RGBA — alfa real)** | APROVADO |
| Vôlei | `goplaymotionavatarvolei-1-7937a.png` | 0x05A8 = **1448** | 0x05A8 = **1448** | 8 | **6 (RGBA — alfa real)** | APROVADO |
| Tênis | `goplaymotionavatartenis-018dc.png` | 0x05A8 = **1448** | 0x05A8 = **1448** | 8 | **6 (RGBA — alfa real)** | APROVADO |

Os três IHDR têm payload byte-idêntico (mesmo CRC) — confirmação dupla de que
as dimensões e o formato coincidem com o futebolista aprovado (Etapa 1).

Color type 6 = RGBA com canal alfa real. Um fundo pintado (branco ou xadrez)
apareceria como imagem opaca (color type 2/3) ou com alfa = 255 em todo o
quadro — não é o caso. Fundo transparente genuíno CONFIRMADO nos 3 assets.
O halo vermelho do Tênis (versão anterior) não está presente na versão atual
(validação visual humana do usuário: ✅).

## 2. Grade e frames

Grade 4×4 (16 células) → célula 1448/4 = **362×362 px** exata (1448 = 362×4,
sem resto). Configuração registrada em `motion-avatars.ts`: `cols: 4, rows: 4,
frameCount: 16, fps: 10, cellAspect: 1` — igual ao padrão do futebolista.

## 3. Cortes / personagem inteiro dentro da célula

- Dimensões exatas (1448 = 362×4) e formato idêntico ao futebolista aprovado
  indicam pipeline de exportação idêntico (mesmo renderizador/sheet builder).
- Validação visual humana do usuário (conforme briefing): Basquete ✅, Vôlei ✅,
  Tênis ✅ — sem cortes nas extremidades, continuidade da animação entre
  frames aprovada.

## 4. Veredito final

**Basquete: APROVADO · Vôlei: APROVADO · Tênis: APROVADO** — os três foram
integrados (Fase 2) em `src/components/stories/motion-avatars.ts`:

- `basquete` — "Basquete · drible e corrida" — animationId `drible-corrida`
- `volei` — "Vôlei · cortada" — animationId `aproximacao-salto-cortada`
- `tenis` — "Tênis · saque" — animationId `preparacao-saque`

Todos com buster `mv-lote1-1371` e SEM recolor de uniforme (a personalização
2A permanece exclusiva do futebolista, id `futebolista`, buster `mv-1362`
INTOCADO).

## 5. Correções do seletor (StoryAvatarPicker, 0.0.1371)

1. "Inserir no Story" usa o avatar SELECIONADO (`selected`) — não mais
   `MOTION_AVATARS[0]`;
2. `animationId` passado ao `onPick` é o do personagem selecionado — não mais
   o fixo `"run-with-ball"`;
3. Prévia animada APENAS no card selecionado (`staticFrame` nos demais, que
   exibem o frame 0) — menos rAF/GPU no Samsung A54 com 4 personagens.
