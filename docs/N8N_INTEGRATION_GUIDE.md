# Guia de Integração: ZapFlow CRM <> n8n <> Evolution API

Este documento serve como um guia técnico para o ChatGPT ou outro programador para construir os workflows necessários no n8n que servem como middleware entre a aplicação ZapFlow CRM e a Evolution API (para WhatsApp).

## 1. Visão Geral da Arquitetura

A integração opera em três fluxos principais:

1.  **Conexão da Instância (QR Code):** O ZapFlow pede ao n8n para criar uma instância na Evolution API e retornar um QR Code.
2.  **Recebimento de Mensagens (Webhook):** A Evolution API notifica o n8n sobre uma nova mensagem. O n8n formata e encaminha essa notificação para um **fluxo Genkit seguro** no ZapFlow.
3.  **Envio de Mensagens:** O ZapFlow chama um webhook do n8n para enviar uma mensagem. O n8n, por sua vez, chama a Evolution API para efetuar o envio.

**Atores:**
- **ZapFlow CRM:** A nossa aplicação frontend e backend (incluindo Genkit).
- **n8n:** O nosso middleware de automação.
- **Evolution API:** A API que se conecta diretamente ao WhatsApp.

---

## 2. Fluxo 1: Conexão da Instância (Obter QR Code)

**Objetivo:** Permitir que um utilizador do ZapFlow conecte a sua conta de WhatsApp.

**Como funciona:**
1.  O utilizador no ZapFlow fornece um `instanceName`.
2.  O ZapFlow chama o **Webhook do n8n para QR Code**.
3.  O n8n recebe o `instanceName` e chama a Evolution API para criar a instância.
4.  O n8n retorna o resultado da Evolution API diretamente para o ZapFlow.

### Detalhes Técnicos para o n8n

- **Gatilho (Trigger):**
  - **Tipo:** Webhook.
  - **Método HTTP:** `POST`.
  - **URL do Webhook:** (Definida no ZapFlow pela variável de ambiente `N8N_GET_QR_WEBHOOK_URL`).

- **Parâmetros da Requisição (Recebidos pelo n8n):**
  - O ZapFlow envia um JSON. Se estiver a configurar o n8n usando campos de corpo (Body Content Type = JSON), o parâmetro que você vai receber é:
    - **Nome do Campo:** `instanceName`
    - **Valor (Exemplo):** `"minha_empresa_1"`

- **Ação (Action):**
  - **Tipo:** HTTP Request.
  - **Método HTTP:** `POST`.
  - **URL do Pedido:** `https://SUA_URL_EVOLUTION/instance/create`
  - **Headers:**
    - `apikey`: `SUA_API_KEY_EVOLUTION`
  - **Body (JSON):**
    ```json
    {
      "instanceName": "{{ $json.body.instanceName }}",
      "qrcode": true
    }
    ```
    *(Nota: `{{ $json.body.instanceName }}` é a expressão do n8n para extrair o valor do webhook).*

- **Resposta (Response):**
  - O nó do Webhook deve ser configurado para **responder ao pedido**.
  - A resposta deve ser o **output do nó HTTP Request**. O ZapFlow está preparado para receber o JSON completo da Evolution API.

---

## 3. Fluxo 2: Recebimento de Mensagens (Webhook)

**Objetivo:** Receber uma notificação de nova mensagem da Evolution API e encaminhá-la para o fluxo Genkit do ZapFlow CRM de forma segura. **Este é o fluxo mais crítico.**

**Como funciona:**
1.  A Evolution API é configurada para enviar um evento (`messages.upsert`) para um **Webhook do n8n para Recebimento**.
2.  O n8n recebe o payload completo da Evolution API.
3.  O n8n faz um pedido `POST` para a **URL do fluxo Genkit** (`processWebhookFlow`), encaminhando o corpo original.

### Detalhes Técnicos para o n8n

- **Gatilho (Trigger):**
  - **Tipo:** Webhook.
  - **Método HTTP:** `POST`.
  - **URL do Webhook:** Esta URL deve ser configurada na Evolution API como o destino dos webhooks para o evento `messages.upsert`.

- **Ação (Action):**
  - **Tipo:** HTTP Request.
  - **Método HTTP:** `POST`.
  - **URL do Pedido:** `https://SUA_URL_DO_APP_ZAPFLOW/api/genkit/flows/processWebhookFlow`
    *(**Importante:** A URL deve terminar com `/api/genkit/flows/NOME_DO_FLUXO`)*
  - **Headers:**
    - `Content-Type`: `application/json`
    - **(Opcional, mas recomendado)** Adicione um header de autorização, como `Authorization: Bearer SEU_TOKEN_SECRETO`, para proteger o seu fluxo Genkit.
  - **Body (Corpo da Requisição):**
    - **Importante:** Você precisa de enviar o corpo **inteiro** que o n8n recebeu da Evolution API.
    - Ative a opção "JSON/Raw Parameters".
    - No campo do corpo, use a seguinte **expressão**: `{{ JSON.stringify($json.body) }}`
    - Esta expressão garante que todo o objeto JSON recebido pelo gatilho seja retransmitido para o ZapFlow.

- **Resposta (Response):**
  - Este workflow **não precisa** de responder ao gatilho inicial. O seu único trabalho é encaminhar o pedido para o ZapFlow CRM.

---

## 4. Fluxo 3: Envio de Mensagens

**Objetivo:** Permitir que o ZapFlow (via uma Ação de Servidor segura) envie uma mensagem.

**Como funciona:**
1.  A Ação de Servidor do ZapFlow chama o **Webhook do n8n para Envio de Mensagem**.
2.  O n8n recebe os dados, monta e envia o pedido para a Evolution API.
3.  O n8n retorna uma confirmação de sucesso.

### Detalhes Técnicos para o n8n

- **Gatilho (Trigger):**
  - **Tipo:** Webhook.
  - **Método HTTP:** `POST`.
  - **URL do Webhook:** (Definida no ZapFlow pela variável `N8N_SEND_MESSAGE_WEBHOOK_URL`).

- **Parâmetros da Requisição (Recebidos pelo n8n):**
  - Se estiver a configurar usando campos de corpo (Body Content Type = JSON), estes são os parâmetros que você vai receber:
    - **Nome do Campo 1:** `instanceName`
    - **Valor (Exemplo):** `"minha_empresa_1"`
    - **Nome do Campo 2:** `number`
    - **Valor (Exemplo):** `"5511999998888"`
    - **Nome do Campo 3:** `text`
    - **Valor (Exemplo):** `"Olá, esta é uma mensagem de teste."`

- **Ação (Action):**
  - **Tipo:** HTTP Request.
  - **Método HTTP:** `POST`.
  - **URL do Pedido:** `https://SUA_URL_EVOLUTION/message/sendText/{{ $json.body.instanceName }}`
  - **Headers:**
    - `apikey`: `SUA_API_KEY_EVOLUTION`
  - **Body (JSON):**
    ```json
    {
      "number": "{{ $json.body.number }}",
      "options": {
        "delay": 1200
      },
      "textMessage": {
        "text": "{{ $json.body.text }}"
      }
    }
    ```

- **Resposta (Response):**
  - O nó do Webhook deve retornar uma resposta simples de sucesso se o pedido à Evolution API for bem-sucedido (status 2xx).
  - **JSON de Saída (exemplo):**
    ```json
    {
      "success": true
    }
    ```

Com este guia atualizado, o ChatGPT terá as informações exatas para o ajudar a configurar os três workflows essenciais no n8n para a correta e segura operação do ZapFlow.
