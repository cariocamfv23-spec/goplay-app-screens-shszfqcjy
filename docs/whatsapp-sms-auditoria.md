# Auditoria de Viabilidade Técnica: WhatsApp Business Platform & SMS no Goplay
**Projeto:** Goplay (PWA React + Vite + TypeScript + Tailwind / Supabase)  
**Versão de Referência:** 0.0.1216 (Etapa 2.3)  
**Natureza do Estudo:** Auditoria estritamente técnica e parecer de arquitetura (sem contratação ativa, sem envio de mensagens e sem credenciais no cliente).

---

## 1. Contexto e Objetivo

O Goplay já opera com notificações em dois canais essenciais:
1. **Notificações In-App:** Central de notificações do aplicativo (ícone de sininho, tabela `public.notifications`, persistida no Supabase).
2. **Web Push PWA (FCM / RFC 8030):** Disparo nativo para aparelhos Android (Samsung Galaxy, etc.) e navegadores compatíveis via Deno Edge Function `send-push` e Service Worker v14/v17.

A presente auditoria avalia a viabilidade de complementar ou expandir essa infraestrutura com **WhatsApp Business Platform (Cloud API da Meta)** e **Gateways de SMS Transacional (Brasil)**, especificamente para eventos de alto engajamento, como:
- Notificação de indicação aceita e pontos creditados (*referral reward*);
- Convites de jogos, peneiras e eventos;
- Alertas de segurança ou recuperação de conta.

---

## 2. WhatsApp Business Platform / Cloud API da Meta

### 2.1 Visão Geral e Funcionamento
A WhatsApp Cloud API oficial é hospedada diretamente nos servidores da Meta e permite integração via HTTP REST. Ao contrário de soluções legadas não-oficiais (web scraping/puppeteer), a Cloud API é estável, homologada e não expõe o número da empresa a bloqueios arbitrários.

### 2.2 Requisitos Obrigatórios
1. **Meta Business Account (WABA):** Conta corporativa verificada no Meta Business Suite.
2. **Número de Telefone Dedicado:** Não pode estar registrado em um aplicativo WhatsApp normal ou WhatsApp Business móvel.
3. **Templates Pré-Aprovados (Message Templates):**
   - Para mensagens iniciadas pela empresa (*business-initiated*), o envio exige templates previamente submetidos e aprovados pela Meta.
   - Exemplo para Goplay Indicação:
     > *"Olá {{1}}, seu amigo {{2}} acabou de se cadastrar no Goplay com seu convite! Você recebeu +{{3}} MyPoints na sua conta. Acesse {{4}} para conferir seu saldo."*
   - Categoria recomendada: **UTILITY** (mais barata e aprovação mais rápida do que MARKETING).
4. **Janela de Atendimento de 24 Horas:**
   - Mensagens livres (*session messages*) só podem ser enviadas se o usuário iniciou uma conversa com a empresa nas últimas 24 horas. Para notificações de indicação, a empresa sempre inicia a conversa, tornando o **Template Pré-Aprovado obrigatório**.

### 2.3 Regras de Opt-In e Consentimento (LGPD)
- **Regra inegociável:** O simples cadastro do número de telefone no perfil do Goplay **NÃO constitui consentimento automático** para mensagens via WhatsApp.
- É mandatório coletar um opt-in explícito e granular na interface do Goplay (ex.: *"Aceito receber notificações de convites e pontos via WhatsApp"*).
- Deve existir facilidade de descadastramento (*opt-out*) instantâneo a qualquer momento nas configurações de privacidade (`/settings/privacy`).

### 2.4 Custos e Faturamento (Brasil - 2026)
- O modelo de cobrança da Meta é baseado em **Conversas de 24 horas**:
  - **Categoria Utility:** ~US$ 0,03 a US$ 0,04 por conversa iniciada no Brasil.
  - **Categoria Marketing:** ~US$ 0,06 a US$ 0,07 por conversa iniciada no Brasil.
- A primeira mensagem aprovada abre uma janela de 24 horas onde mensagens adicionais do mesmo contexto não geram custos extras.

### 2.5 Webhooks de Status e Falhas
A Cloud API envia callbacks via Webhook para reportar o ciclo de vida da mensagem:
- `sent` (enviada pelo servidor da Meta);
- `delivered` (entregue no aparelho do usuário);
- `read` (lida, se o usuário mantiver confirmação de leitura ativa);
- `failed` (falha na entrega: número inválido, sem WhatsApp ou opt-out do destinatário).

---

## 3. SMS Transacional no Brasil

### 3.1 Provedores de Mercado
- **Zenvia / Twilio / AWS SNS / Sinch:**
  - Provedores consolidados para terminação de SMS no Brasil (Vivo, Claro, TIM).

### 3.2 Requisitos e Características Técnicas
1. **Limitação de Caracteres:**
   - Codificação GSM-7: até 160 caracteres por mensagem.
   - Codificação Unicode (com acentos ou emojis): cai para **70 caracteres**. Exceder esse limite divide o SMS em múltiplas mensagens tarifadas separadamente.
2. **Shortcodes vs. Longcodes:**
   - A Anatel e as operadoras brasileiras filtram rigorosamente mensagens corporativas enviadas por números longos padrão (longcode / DDI + DDD + 9 dígitos), classificando-os como SPAM e bloqueando links.
   - O uso de **Shortcodes homologados (5 dígitos)** é recomendável para tráfego transacional, mas envolve custo fixo mensal do canal.
3. **Confirmação de Entrega (DLR - Delivery Receipt):**
   - O provedor devolve status de entrega das operadoras (`DELIVRD`, `UNDELIV`, `EXPIRED`).

### 3.3 Custos Aproximados
- Brasil: entre **R$ 0,08 e R$ 0,16 por segmento de SMS enviado**, cobrado independentemente de o usuário abrir ou ler a mensagem.

---

## 4. Arquitetura Proposta para o Goplay (Expansão Futura)

Caso a integração venha a ser ativada em fases futuras, a arquitetura deve seguir o mesmo padrão rigoroso de isolamento adotado na Etapa 2.3:

```
[ Frontend PWA ] 
       │ (Nunca possui chaves de API da Meta ou Twilio)
       ▼
[ RPC Postgres / Trigger / Edge Function ]
       │
       ├─ Valida opt-in em 'user_notification_preferences'
       ▼
[ Supabase Edge Function: 'send-whatsapp' / 'send-sms' ]
       │ (Lê secrets server-side: Deno.env.get("WHATSAPP_TOKEN"), etc.)
       ▼
[ Meta Cloud API / SMS Gateway ]
       │
       ▼
[ Webhook Edge Function: 'whatsapp-status-webhook' ]
       │
       ▼
[ Tabela de Log: 'message_delivery_logs' ]
```

### 4.1 Armazenamento Seguro de Segredos
- **Proibição absoluta de chaves no frontend:** Nem `WHATSAPP_TOKEN`, nem `PHONE_NUMBER_ID`, nem `TWILIO_AUTH_TOKEN` podem constar em arquivos `.env`, código cliente ou repositório.
- Devem residir exclusivamente nas variáveis de ambiente do servidor Supabase (gerenciadas via `set_env`).

### 4.2 Tabela Proposta para Consentimento Granular
```sql
CREATE TABLE public.user_notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  allow_in_app boolean DEFAULT true,
  allow_web_push boolean DEFAULT true,
  allow_whatsapp boolean DEFAULT false,
  allow_sms boolean DEFAULT false,
  whatsapp_opted_in_at timestamp with time zone,
  sms_opted_in_at timestamp with time zone,
  updated_at timestamp with time zone DEFAULT now()
);
```

---

## 5. Matriz Comparativa e Recomendação

| Critério | Web Push FCM (Atual no Goplay) | WhatsApp Cloud API (Meta) | SMS Transacional |
| :--- | :--- | :--- | :--- |
| **Custo Unitário** | **R$ 0,00 (Gratuito)** | ~R$ 0,18 a R$ 0,35 por conversa | ~R$ 0,10 a R$ 0,16 por envio |
| **Rich Media / Ações** | Sim (ícone oficial, título, botões, rota direta) | Sim (botões de resposta rápida, links formatados) | Não (texto plano de 160 chars, sem botões) |
| **Taxa de Abertura** | Alta no PWA instalado | Altíssima (~90%+) | Média (muitos usuários ignoram SMS como spam) |
| **Fricção de Consentimento** | Prompt padrão do navegador | Opt-in explícito obrigatório (LGPD) | Opt-in explícito obrigatório |
| **Dependência de PWA** | Requer permissão no navegador/PWA | Não (chega direto no WhatsApp do usuário) | Não (chega em qualquer celular GSM) |
| **Risco de Bloqueio** | Zero (infraestrutura direta W3C/FCM) | Baixo se cumprir templates e opt-in | Alto para links curtos em operadoras |

### Recomendação Final
1. **Canal Principal Atual:** Manter o **Web Push PWA** como o canal primário oficial do Goplay para premiações de indicação (*Etapa 2.3*), pois já está implementado, homologado no Samsung Galaxy, possui custo zero e suporte a ícones oficiais e rotas ricas.
2. **Próxima Expansão:** Caso a diretoria decida investir em canais externos pagos, o **WhatsApp Cloud API** é amplamente superior ao SMS em taxa de conversão e experiência visual. Deve ser ativado como serviço complementar atrelado a opt-in voluntário do atleta, sem jamais substituir a central interna e o push do PWA.
