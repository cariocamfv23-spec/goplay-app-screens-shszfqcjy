# Roteiro de Testes Manuais — Goplay (Etapa 2.5 Fase 2)

Este documento contém o passo a passo detalhado, sem jargão técnico, para o usuário validar manualmente os fluxos que dependem de dispositivos físicos e de entrega de e-mail externo.

---

## TESTE C: Validação de Push Cross-Device (Android Samsung / iOS)

O objetivo deste teste é comprovar que o envio de notificação pelo servidor alcança os aparelhos reais dos usuários com o layout oficial do GoPlay (foto do remetente no ícone circular, sem banner distorcido, texto claro).

### Pré-requisitos
1. Acesse o GoPlay no aparelho físico (preferencialmente Samsung Galaxy com Chrome ou instalado como PWA via menu ⋮ → "Instalar aplicativo").
2. No aparelho, faça login com uma conta real de usuário (ex: Atleta).
3. Vá em **Configurações → Notificações** e certifique-se de que a permissão de notificações do navegador/aplicativo está **Permitida**.
4. Em outro dispositivo (computador ou outro celular), faça login com a conta de Administrador (`cariocamfv23@gmail.com`).

### Passo a Passo de Execução
1. **Acessar a Central de Testes Administrativa**:
   - No dispositivo do Administrador, acesse a rota `/admin` e abra o card **"Central de Testes de Notificação de Indicação"** (`AdminReferralTestCenter`).
2. **Selecionar o Destinatário**:
   - Escolha o usuário logado no aparelho físico como o atleta indicado.
3. **Disparar Notificação de Teste**:
   - Na aba de teste de envio, clique no botão para disparar notificação de push de teste (`[TESTE ADMIN]`).
4. **Observação no Aparelho Físico**:
   - **Envio no Servidor × Entrega no Aparelho**:
     - *No painel do Administrador*: O painel exibirá imediatamente o status da chamada da Edge Function (`send-push`) como sucesso de despacho.
     - *No aparelho do usuário*: Em poucos segundos, uma notificação do sistema Android/iOS aparecerá no topo da tela ou na gaveta de notificações.
   - **Verificação Visual do Padrão GoPlay**:
     - O ícone da notificação deve ser circular (192×192) exibindo a foto de quem gerou a ação ou o ícone oficial do GoPlay.
     - Não deve haver imagem/banner retangular esticado (formato já padronizado para o Samsung).
     - Ao tocar na notificação, o GoPlay deve abrir diretamente na tela relevante (ex: `/my-points` ou `/notifications`).
   - **Central Interna**:
     - Abra o sininho de notificações no GoPlay do aparelho; a notificação estará listada lá e sincronizada em tempo real.

---

## TESTE D: Recuperação de Senha por E-mail Real

O objetivo deste teste é validar todo o ciclo de recuperação de conta de ponta a ponta: solicitação, recebimento do e-mail oficial, abertura do link seguro, gravação da nova senha e login confirmado.

### Ambientes para Teste
- **Ambiente de Preview**: URL que termina em `preview.goskip.app` (reflete a versão atual mais recente).
- **Ambiente de Produção**: URL oficial sem `--preview` (atualiza com publicação pelo painel).

### Passo a Passo de Execução
1. **Acessar a Tela de Esqueci Minha Senha**:
   - Abra a página de login (`/login`) e clique em **"Esqueceu sua senha?"** ou acesse diretamente `/forgot-password`.
2. **Solicitar Link de Redefinição**:
   - Digite seu endereço de e-mail real cadastrado na plataforma (ex: seu e-mail do Gmail ou Yahoo).
   - Clique em **"Enviar instruções de recuperação"**.
   - Observe a confirmação em tela ("Instruções enviadas com sucesso!").
3. **Conferir a Caixa de Entrada**:
   - Abra seu aplicativo de e-mail (Gmail, Yahoo, Outlook, etc.).
   - Localize o e-mail enviado pelo Supabase Auth/GoPlay com o assunto de recuperação de senha.
   - *Dica*: caso não veja na Caixa de Entrada em até 2 minutos, verifique as pastas "Spam" ou "Lixo Eletrônico".
4. **Abrir o Link Seguro**:
   - Clique no botão ou link de redefinição fornecido no e-mail.
   - O navegador abrirá a tela do GoPlay na rota `/reset-password` contendo o token de segurança temporário na URL.
   - A tela exibirá brevemente "Validando link de recuperação..." e em seguida liberará os campos para nova senha.
5. **Cadastrar e Salvar Nova Senha**:
   - Digite a **Nova Senha** (mínimo de 6 caracteres).
   - Digite a **Confirmação da Nova Senha**.
   - Você pode clicar no ícone de "olho" para conferir se os caracteres digitados coincidem.
   - Clique em **"Salvar Nova Senha"**.
   - Observe o aviso de sucesso na tela: "Senha alterada com sucesso!".
6. **Efetuar Novo Login**:
   - Clique em **"Ir para o Login"** (ou acesse `/login`).
   - Digite seu e-mail e a **nova senha recém-criada**.
   - Clique em **"Entrar"**.
   - **Resultado Esperado**: O login é concluído normalmente, direcionando você para a tela principal (Feed ou Onboarding) com sua sessão autenticada.
