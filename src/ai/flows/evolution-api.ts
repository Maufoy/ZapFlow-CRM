'use server';
/**
 * @fileOverview Fluxo para interagir com o webhook do n8n para a Evolution API.
 *
 * - getWhatsappConnectionQrCode: Busca o QR code para conectar uma instância ou verifica se já está conectada.
 * - getWhatsappInstanceStatus: Busca o status de uma instância.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const InstanceInputSchema = z.object({
  instanceName: z.string(),
});

// A saída agora é o objeto JSON que esperamos do n8n
const GetWhatsappQrOutputSchema = z.object({
  instance: z.object({
      instanceName: z.string(),
      instanceId: z.string(),
      owner: z.string().optional(),
      status: z.string().optional(), // Adicionando status para verificar se já está 'open'
    }).optional(),
  hash: z.string().optional(),
  qrcode: z.object({
    base64: z.string(),
    pairingCode: z.string().nullable().optional(),
  }).optional(),
  error: z.string().optional(),
});

export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

const GetWhatsappStatusOutputSchema = z.object({
  instance: z.object({
      instanceName: z.string(),
      state: z.string(),
  }).optional(),
  error: z.string().optional(),
});
export type GetWhatsappStatusOutput = z.infer<typeof GetWhatsappStatusOutputSchema>;


// --- FLUXO PARA OBTER O QR CODE ---
const getQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_QR_WEBHOOK_URL;
    
    if (!webhookUrl) {
      const errorMessage = `A variável de ambiente N8N_GET_QR_WEBHOOK_URL não foi definida. Verifique seu arquivo .env.`;
      console.error(errorMessage);
      return { error: errorMessage };
    }
    
    try {
      const url = new URL(webhookUrl);
      const body = { instanceName };

      const response = await fetch(url.toString(), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-cache',
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`n8n (QR) workflow error: HTTP ${response.status}`, errorText);
        // Se a resposta estiver vazia (ex: instância já conectada), não é um erro JSON
        if (errorText.trim() === '') {
           return { error: `O workflow de QR Code do n8n retornou uma resposta vazia. Isso pode acontecer se a instância já estiver conectada, mas o n8n não retornou o status.` };
        }
        try {
          // Tenta interpretar como JSON caso o erro venha nesse formato
           const errorJson = JSON.parse(errorText);
           const errorMessage = errorJson.message || errorJson.error || 'Erro desconhecido do n8n.';
           return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${errorMessage}` };
        } catch(e) {
            // Se não for JSON, retorna o texto do erro
            return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${errorText}` };
        }
      }
      
      const textResponse = await response.text();
      if (!textResponse) {
        return { error: "O webhook do n8n retornou uma resposta vazia. Isso pode ocorrer se a instância já estiver conectada. Verifique o workflow." };
      }

      const jsonResponse = JSON.parse(textResponse);
      
      // O n8n pode retornar uma mensagem de erro estruturada
      if (jsonResponse.message === "Workflow did not return any data") {
        console.error('n8n workflow did not return data. Check the "Respond to Webhook" node configuration.');
        return { error: 'O workflow do n8n não retornou dados. Verifique o nó "Respond to Webhook".' };
      }

      if (jsonResponse.error || jsonResponse.errorMessage) {
         const errorMessage = jsonResponse.error?.message || jsonResponse.errorMessage || 'Erro desconhecido da API.';
         console.error('API Error:', errorMessage, 'Full Response:', jsonResponse);
         return { error: errorMessage };
      }
      
      return jsonResponse;

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
      if (error.message.includes('Unexpected end of JSON input')) {
        return { error: "O webhook do n8n retornou uma resposta vazia. Isso pode acontecer se a instância já estiver conectada. Verifique o workflow do n8n para garantir que ele retorna o status da instância." };
      }
      return { error: `Falha na conexão com o webhook de QR Code do n8n. Detalhe: ${error.message}` };
    }
  }
);

// --- FLUXO PARA OBTER O STATUS ---
const getStatusFlow = ai.defineFlow(
  {
    name: 'getWhatsappStatusFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappStatusOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_STATUS_WEBHOOK_URL;
    if (!webhookUrl) {
        console.warn('Polling de status desativado: N8N_GET_STATUS_WEBHOOK_URL não definida.');
        return { error: 'URL de status não configurada.' };
    }
    try {
        const response = await fetch(`${webhookUrl}?instanceName=${instanceName}`, {
            method: 'GET',
            cache: 'no-cache',
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`n8n (Status) workflow error: ${errorText}`);
            return { error: `O workflow de Status do n8n respondeu com um erro: ${errorText}` };
        }
        
        return await response.json();

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (Status): ${error.message}`);
      return { error: `Falha na conexão com o webhook de Status do n8n. Detalhe: ${error.message}` };
    }
  }
);


// --- Funções de invólucro que o frontend chamará ---
export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  return await getStatusFlow({ instanceName });
}
