
# Guia de Integração: ZapFlow CRM <> n8n <> Evolution API

Este documento serve como um guia técnico para o ChatGPT ou outro programador para construir os workflows necessários no n8n que servem como middleware entre a aplicação ZapFlow CRM e a Evolution API (para WhatsApp).

## 1. Visão Geral da Arquitetura

A integração opera em três fluxos principais:

1.  **Conexão da Instância (QR Code):** O ZapFlow pede ao n8n para criar uma instância na Evolution API e retornar um QR Code.
2.  **Envio de Mensagens:** O ZapFlow pede ao n8n para enviar uma mensagem para um contacto através de uma instância específica.
3.  **Recebimento de Mensagens:** A Evolution API notifica o n8n sobre uma nova mensagem. O n8n formata e encaminha essa notificação para o webhook do ZapFlow.

**Atores:**
- **ZapFlow CRM:** A nossa aplicação frontend e backend.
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
  - **JSON de Entrada (exemplo enviado pelo ZapFlow):**
    ```json
    {
      "instanceName": "minha_empresa_1"
    }
    ```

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
    *(Nota: `{{ $json.body.instanceName }}` é uma expressão do n8n para extrair o valor do webhook).*

- **Resposta (Response):**
  - O nó do Webhook deve ser configurado para **responder ao pedido**.
  - A resposta deve ser o **output do nó HTTP Request**. O ZapFlow está preparado para receber o JSON completo da Evolution API.

---

## 3. Fluxo 2: Envio de Mensagens

**Objetivo:** Permitir que o ZapFlow envie uma mensagem de texto para um contacto.

**Como funciona:**
1.  O utilizador no ZapFlow envia uma mensagem.
2.  O ZapFlow chama o **Webhook do n8n para Envio de Mensagem**.
3.  O n8n recebe os dados, monta e envia o pedido para a Evolution API.
4.  O n8n retorna uma confirmação de sucesso para o ZapFlow.

### Detalhes Técnicos para o n8n

- **Gatilho (Trigger):**
  - **Tipo:** Webhook.
  - **Método HTTP:** `POST`.
  - **URL do Webhook:** (Definida no ZapFlow pela variável `N8N_SEND_MESSAGE_WEBHOOK_URL`).
  - **JSON de Entrada (exemplo enviado pelo ZapFlow):**
    ```json
    {
      "instanceName": "minha_empresa_1",
      "number": "5511999998888",
      "text": "Olá, esta é uma mensagem de teste."
    }
    ```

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

---

## 4. Fluxo 3: Recebimento de Mensagens

**Objetivo:** Receber uma notificação de nova mensagem da Evolution API e encaminhá-la para o ZapFlow CRM. **Este é o fluxo mais crítico.**

**Como funciona:**
1.  A Evolution API é configurada para enviar um evento (`messages.upsert`) para um **Webhook do n8n para Recebimento**.
2.  O n8n recebe o payload completo da Evolution API.
3.  O n8n **DEVE** fazer um pedido `POST` para o webhook do ZapFlow CRM, encaminhando os dados relevantes.

### Detalhes Técnicos para o n8n

- **Gatilho (Trigger):**
  - **Tipo:** Webhook.
  - **Método HTTP:** `POST`.
  - **URL do Webhook:** Esta URL deve ser configurada na Evolution API como o destino dos webhooks para o evento `messages.upsert`.
  - **JSON de Entrada (recebido da Evolution API - exemplo simplificado):**
    ```json
    {
      "instance": "minha_empresa_1",
      "data": {
        "key": {
          "remoteJid": "5511988887777@s.whatsapp.net",
          "fromMe": false,
          "id": "MSG_ID_123"
        },
        "pushName": "Nome do Contato",
        "message": {
          "conversation": "Olá, gostaria de mais informações."
        },
        "messageTimestamp": 1678886400
      },
      // ...outros campos da Evolution API
    }
    ```

- **Ação (Action):**
  - **Tipo:** HTTP Request.
  - **Método HTTP:** `POST`.
  - **URL do Pedido:** `https://URL_DO_SEU_APP_ZAPFLOW/api/webhook` (Esta é a URL do nosso servidor).
  - **Body (JSON):** O n8n **DEVE** enviar o JSON **exatamente** como o recebeu da Evolution API, sem modificações. O corpo do pedido para o nosso webhook deve ser o mesmo corpo recebido no gatilho.
    - **Corpo a ser enviado:** `{{ JSON.stringify($json.body) }}`
  
- **Resposta (Response):**
  - Este workflow **não precisa** de responder ao gatilho inicial. O seu único trabalho é encaminhar o pedido para o ZapFlow CRM.

Com este guia, o ChatGPT ou qualquer programador terá as informações exatas para configurar os três workflows essenciais no n8n para a correta operação do ZapFlow.
