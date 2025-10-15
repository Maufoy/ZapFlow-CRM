
# Resumo Técnico do Projeto: ZapFlow CRM

## 1. Visão Geral

O ZapFlow é uma aplicação web CRM (Customer Relationship Management) multi-tenant, desenhada para centralizar e gerir conversas de múltiplos canais de mensagens, com um foco principal na integração com o WhatsApp. A aplicação permite que equipas de vendas e suporte interajam com leads, organizem conversas num pipeline de vendas visual (Kanban) e analisem o desempenho através de dashboards e relatórios.

## 2. Stack Tecnológica Principal

- **Frontend:** Next.js 15 (com App Router), React 18, TypeScript.
- **UI/Estilo:** ShadCN UI para componentes, Tailwind CSS para estilização, e `lucide-react` para ícones.
- **Backend & Base de Dados:** Firebase (Authentication para utilizadores, Firestore como base de dados NoSQL).
- **Integrações & Automação:**
    - **n8n:** Utilizado como middleware para orquestrar fluxos de automação.
    - **Evolution API:** A API que efetivamente se conecta ao WhatsApp Business. O n8n comunica com a Evolution API.
- **Funcionalidades de IA:** Genkit para a criação e gestão de fluxos de IA (atualmente usado para chamar os webhooks do n8n).

## 3. Arquitetura e Funcionalidades Chave

### 3.1. Autenticação e Multi-Tenant

- **Autenticação:** Gerida pelo **Firebase Authentication** (email/password). O sistema inclui fluxos completos de registo, login, logout e atualização de perfil/senha.
- **Multi-Tenant:** A arquitetura é centrada no utilizador. Cada utilizador (tenant) tem os seus dados isolados no Firestore sob o seu `userId`. A estrutura principal de dados é `users/{userId}/conversations/...`.
- **Gestão de Equipa:** A funcionalidade de convidar e gerir membros da equipa ainda está em desenvolvimento. O plano é permitir que um administrador de uma "empresa" convide novos utilizadores, que seriam associados à mesma organização para partilhar dados como leads e conversas.

### 3.2. Estrutura da Base de Dados (Firestore)

A base de dados foi desenhada para ser escalável e segura, com uma forte ênfase no isolamento de dados por utilizador.

- `/users/{userId}`: Perfil do utilizador.
- `/users/{userId}/conversations/{conversationId}`: Armazena as conversas. Contém um objeto `contact` embutido e uma referência `owner` (o responsável).
- `/users/{userId}/conversations/{conversationId}/messages/{messageId}`: Sub-coleção com as mensagens de cada conversa.
- `/users/{userId}/whatsappInstances/{instanceName}`: Armazena as configurações da instância do WhatsApp para um utilizador específico.
- `/pipelineStages/{stageId}`: Coleção global que define as etapas do funil de vendas (ex: 'Novo', 'Qualificação').
- `/tags/{tagId}`: Coleção global para as tags que podem ser aplicadas a conversas.
- `/templates/{templateId}`: Coleção global para templates de mensagens rápidas.

### 3.3. Integração WhatsApp (Evolution API + n8n)

Esta é a espinha dorsal da funcionalidade de mensagens.

1.  **Frontend (CRM):** Para conectar uma conta WhatsApp, o utilizador insere um nome para a instância. O frontend chama um fluxo Genkit (`getWhatsappConnectionQrCode`).
2.  **Genkit (Backend do CRM):** O fluxo Genkit chama um **webhook do n8n**.
3.  **n8n (Middleware):**
    - Recebe o pedido do Genkit.
    - Chama a **Evolution API** para criar uma nova instância e gerar um QR Code.
    - Retorna o QR Code para o frontend do CRM.
4.  **Recebimento de Mensagens (Webhook):**
    - A **Evolution API** envia um webhook para o **n8n** sempre que uma nova mensagem é recebida.
    - O **n8n** formata os dados e envia-os para um endpoint de webhook no nosso CRM (`/api/webhook`).
5.  **Servidor do CRM (`/api/webhook`):**
    - Recebe os dados da mensagem do n8n.
    - Usa o `instanceName` para procurar no Firestore qual `userId` é o dono daquela instância.
    - Publica a mensagem num canal de eventos em tempo real (Server-Sent Events - SSE) específico para aquele `userId`.
6.  **Frontend (CRM - Inbox):**
    - O cliente (browser) está subscrito ao seu canal SSE específico.
    - Ao receber o evento, a nova mensagem é adicionada à conversa correta no Firestore e a UI é atualizada em tempo real.

### 3.4. Fluxos de Utilizador Principais

- **Dashboard:** Visualização de KPIs (novos leads, tempo de resposta, etc.).
- **Inbox:** Interface de chat para conversas ativas. Permite enviar/receber mensagens, atualizar o responsável, a etapa do funil e as tags.
- **Leads & Pipeline:** Visualização dos leads em formato de tabela (`/leads`) e num quadro Kanban (`/pipeline`). Os leads são derivados das conversas.
- **Configurações:**
    - **Integrações:** Onde o utilizador conecta a sua instância do WhatsApp.
    - **Tags e Etapas:** Permite personalizar as tags e as etapas do funil de vendas, que são depois usadas em todo o sistema.

## 4. Próximos Passos e Desafios

- **Sistema de Convites e Equipas:** Implementar a lógica para que um utilizador "admin" possa convidar outros para a sua equipa. Isto implica:
    - Criar uma coleção "empresas" ou "organizações".
    - Associar utilizadores a uma empresa.
    - Modificar as regras de segurança e as consultas do Firestore para permitir que membros da mesma equipa vejam as mesmas conversas e leads.
- **Refinar a Integração com n8n:** Melhorar a gestão de erros e o fluxo de desconexão de instâncias do WhatsApp.
- **Expandir Permissões:** Criar um sistema de permissões mais granular (ex: gestor vs. vendedor).
