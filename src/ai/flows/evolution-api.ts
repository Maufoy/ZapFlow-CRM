'use server';
/**
 * @fileOverview Fluxo para interagir com o webhook do n8n para a Evolution API.
 *
 * - getWhatsappConnectionQrCode: Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus: Busca o status de uma instância (atualmente desativado).
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const InstanceInputSchema = z.object({
  instanceName: z.string(),
});

const GetWhatsappQrOutputSchema = z.object({
  base64: z.string().optional(),
  error: z.string().optional(),
});
export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

const GetWhatsappStatusOutputSchema = z.object({
  state: z.string().optional(),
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
      url.searchParams.append('instanceName', instanceName);

      const response = await fetch(url.toString(), {
        method: 'GET',
        cache: 'no-cache',
      });

      const responseData = await response.json();

      if (!response.ok) {
        const errorText = JSON.stringify(responseData.message || responseData);
        console.error(`n8n (QR) workflow error: ${errorText}`);
        return { error: `O workflow de QR Code do n8n respondeu com um erro: ${errorText}` };
      }

      // O n8n agora retorna o JSON da Evolution API diretamente
      // A string base64 pode estar em qrcode.base64 ou diretamente em base64
      const base64 = responseData.qrcode?.base64 || responseData.base64;

      if (base64) {
        // Retornamos a string base64 pura, sem o prefixo.
        return { base64: base64.replace(/^data:image\/png;base64,/, '') };
      }

      return { error: 'Resposta inesperada do webhook. Não foi possível encontrar a string base64 do QR code.' };

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
      return { error: `Falha na conexão com o webhook de QR Code do n8n. Detalhe: ${error.message}` };
    }
  }
);

// --- FLUXO PARA OBTER O STATUS (DESATIVADO TEMPORARIAMENTE) ---
const getStatusFlow = ai.defineFlow(
  {
    name: 'getWhatsappStatusFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappStatusOutputSchema,
  },
  async ({ instanceName }) => {
     const webhookUrl = process.env.N8N_GET_STATUS_WEBHOOK_URL;

    if (!webhookUrl) {
      const errorMessage = `A variável de ambiente N8N_GET_STATUS_WEBHOOK_URL não foi definida.`;
      console.error(errorMessage);
      return { error: errorMessage };
    }
    
    try {
       const url = new URL(webhookUrl);
       url.searchParams.append('instanceName', instanceName);
       const response = await fetch(url.toString(), {  method: 'GET', cache: 'no-cache' });
       
       if (!response.ok) {
         const errorText = await response.text();
         return { error: `O workflow de Status do n8n respondeu com um erro: ${errorText}` };
       }

       const responseData = await response.json();
       let state = 'error';

       if (Array.isArray(responseData) && responseData.length > 0) {
           const firstItem = responseData[0].json || responseData[0];
           state = firstItem.instance?.state || firstItem.state || 'error';
       } else {
           const data = responseData.json || responseData;
           state = data.instance?.state || data.state || 'error';
       }

       return { state };
    } catch (error: any) {
       return { error: `Falha na conexão com o webhook de Status do n8n. Detalhe: ${error.message}` };
    }
  }
);


// --- Funções de invólucro que o frontend chamará ---
export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  // O Polling de status está desativado para focar na correção do QR Code.
  // Pode ser reativado depois.
  // return await getStatusFlow({ instanceName });
  return { state: 'closed' }; // Retorna um status padrão para não quebrar a UI
}
