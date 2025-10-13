'use server';
/**
 * @fileOverview Fluxos para interagir com os webhooks do n8n para a Evolution API.
 *
 * - getWhatsappConnectionQrCode: Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus: Busca o status de uma instância.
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

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`n8n (QR) workflow error: ${errorText}`);
        return { error: `O workflow de QR Code do n8n respondeu com um erro: ${errorText}` };
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return { base64 };
      }

      const responseData = await response.json();
      if (responseData.qrcode?.base64) {
        return { base64: responseData.qrcode.base64 };
      }
       if (responseData.base64) {
        return { base64: responseData.base64 };
      }

      return { error: 'Resposta inesperada do webhook de QR code.' };

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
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
      const errorMessage = `A variável de ambiente N8N_GET_STATUS_WEBHOOK_URL não foi definida. Verifique seu arquivo .env.`;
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

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`n8n (Status) workflow error: ${errorText}`);
        return { error: `O workflow de Status do n8n respondeu com um erro: ${errorText}` };
      }

      const responseData = await response.json();
      
      // Lógica para extrair o status da resposta do n8n
      // Isso pode precisar de ajuste dependendo do JSON que seu workflow retorna
      let state = 'error';
      if (Array.isArray(responseData) && responseData.length > 0) {
          const instanceData = responseData[0];
          if (instanceData.instance && instanceData.instance.state) {
              state = instanceData.instance.state;
          }
      } else if (responseData.instance && responseData.instance.state) {
          state = responseData.instance.state;
      } else if (responseData.state) {
          state = responseData.state;
      }

      return { state };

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
