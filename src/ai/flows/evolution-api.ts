'use server';
/**
 * @fileOverview Fluxo para interagir com o webhook do n8n para a Evolution API.
 *
 * - getWhatsappConnectionQrCode: Orquestra a obtenção do QR code ou a verificação de status se a instância já existir.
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
      instanceId: z.string().optional(),
      owner: z.string().optional(),
      status: z.string().optional(), 
      state: z.string().optional(), // Adicionado para unificar com a resposta de status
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


// --- FLUXO PARA OBTER O QR CODE (OU STATUS SE JÁ EXISTIR) ---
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

      const responseText = await response.text();
      
      // Cenário de Erro do N8N que precisa ser tratado (ex: 403, "already in use")
      // Com "Continue on Fail" ativo no n8n, o erro 403 da API virá no corpo da resposta.
      if (responseText.includes("is already in use") || responseText.includes("Forbidden")) {
        console.log(`Instância "${instanceName}" já existe ou ocorreu um erro 403. Verificando status...`);
        // Se a instância já existe, chamamos o fluxo de status para ver se está conectada.
        return await getStatusFlow({ instanceName });
      }

      // Se a resposta não for OK, mas não for o caso de "already in use", tratamos como erro.
      if (!response.ok) {
        console.error(`n8n (QR) workflow error: HTTP ${response.status}`, responseText);
        try {
           const errorJson = JSON.parse(responseText);
           const errorMessage = errorJson.message || errorJson.error || 'Erro desconhecido do n8n.';
           return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${errorMessage}` };
        } catch(e) {
            // Se o responseText não for um JSON válido
            return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${responseText}` };
        }
      }
      
      // Cenário de Sucesso
      if (!responseText) {
        return { error: "O webhook do n8n retornou uma resposta vazia, o que não era esperado." };
      }

      const jsonResponse = JSON.parse(responseText);
      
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
        return { error: "O webhook do n8n retornou uma resposta vazia. Verifique o workflow do n8n para garantir que ele retorna o status da instância." };
      }
      return { error: `Falha na conexão com o webhook de QR Code do n8n. Detalhe: ${error.message}` };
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
