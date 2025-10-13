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

const GetWhatsappQrOutputSchema = z.object({
  instance: z
    .object({
      instanceName: z.string(),
      instanceId: z.string().optional(),
      owner: z.string().optional(),
      status: z.string().optional(), // from QR flow
      state: z.string().optional(), // from Status flow
    })
    .optional(),
  hash: z.string().optional(),
  qrcode: z
    .object({
      base64: z.string(),
      pairingCode: z.string().nullable().optional(),
    })
    .optional(),
  error: z.string().optional(),
  errorMessage: z.string().optional(), // To catch errors from n8n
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
      
      if (!responseText) {
        return { error: "O webhook do n8n retornou uma resposta vazia. Verifique a configuração do seu workflow, especialmente se a opção 'Continue on Fail' está ativa no nó HTTP Request." };
      }

      // Check for n8n's specific error structure when "Continue on Fail" is active.
      if (responseText.includes("is already in use") || (responseText.includes("Forbidden") && response.status === 403)) {
        console.log(`Instância "${instanceName}" já existe ou ocorreu um erro 403. Verificando status...`);
        // If the instance already exists, call the status flow to see if it's connected.
        return await getStatusFlow({ instanceName });
      }

      // If the response is not OK, but it's not the "already in use" case, treat it as a generic error.
      if (!response.ok) {
        console.error(`n8n (QR) workflow error: HTTP ${response.status}`, responseText);
        try {
           const errorJson = JSON.parse(responseText);
           const errorMessage = errorJson.message || errorJson.error || 'Erro desconhecido do n8n.';
           return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${errorMessage}` };
        } catch(e) {
            // If the responseText is not a valid JSON
            return { error: `O workflow de QR Code do n8n respondeu com um erro (HTTP ${response.status}): ${responseText}` };
        }
      }
      
      const jsonResponse = JSON.parse(responseText);
      
      if (jsonResponse.message === "Workflow did not return any data") {
        console.error('n8n workflow did not return data. Check the "Respond to Webhook" node configuration.');
        return { error: 'O workflow do n8n não retornou dados. Verifique o nó "Respond to Webhook" e se a expressão está correta (ex: {{ $node["NOME_DO_NO_HTTP"].json }}).' };
      }
      
      if (jsonResponse.error || jsonResponse.errorMessage) {
         const errorMessage = jsonResponse.error?.message || jsonResponse.errorMessage || 'Erro desconhecido retornado pela API ou n8n.';
         console.error('API/n8n Error:', errorMessage, 'Full Response:', jsonResponse);
         return { error: errorMessage };
      }
      
      return jsonResponse;

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
      if (error.message.includes('Unexpected end of JSON input')) {
        return { error: "O webhook do n8n retornou uma resposta vazia. Verifique o workflow do n8n para garantir que ele retorna os dados corretamente." };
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
