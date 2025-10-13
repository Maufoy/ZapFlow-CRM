'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API via webhooks n8n dedicados.
 *
 * - getWhatsappConnectionQrCode: Busca o QR code para conectar uma instância através de um webhook específico.
 * - getWhatsappInstanceStatus: Busca o status de uma instância através de um webhook específico.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Esquema de entrada para buscar o QR Code
const GetQrInputSchema = z.object({
  instanceName: z.string(),
});

// Esquema de entrada para buscar o Status
const GetStatusInputSchema = z.object({
  instanceName: z.string(),
});

// Esquema de saída para o QR Code (espera a imagem em base64)
const GetWhatsappQrOutputSchema = z.object({
  base64: z.string().optional(),
  error: z.string().optional(),
});
export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

// Esquema de saída para o Status
const GetWhatsappStatusOutputSchema = z.object({
  state: z.string().optional(), // ex: "open", "connecting", "close"
  error: z.string().optional(),
});
export type GetWhatsappStatusOutput = z.infer<typeof GetWhatsappStatusOutputSchema>;


// --- FLUXO PARA OBTER O QR CODE ---
const getQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: GetQrInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_QR_WEBHOOK_URL;
    if (!webhookUrl || webhookUrl.includes("COLE_A_URL_DO_SEU_WEBHOOK")) {
        return { error: 'A variável de ambiente N8N_GET_QR_WEBHOOK_URL não está definida corretamente no servidor.' };
    }

    try {
      const urlWithParams = new URL(webhookUrl);
      urlWithParams.searchParams.append('instanceName', instanceName);

      const response = await fetch(urlWithParams.toString(), {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { error: `O workflow do n8n (QR) respondeu com um erro: ${errorText}` };
      }

      // O n8n deve retornar a imagem diretamente
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return { base64: base64 };
      }

      // Fallback se retornar JSON por engano
      const responseData = await response.json();
      if (responseData.qrcode?.base64) {
        return { base64: responseData.qrcode.base64 };
      }
      if (responseData.base64) {
        return { base64: responseData.base64 };
      }

      return { error: 'Resposta inesperada do webhook de QR Code. Esperava uma imagem.' };

    } catch (error: any) {
        return { error: `Falha na conexão com o webhook de QR Code do n8n. Detalhe: ${error.message}` };
    }
  }
);


// --- FLUXO PARA OBTER O STATUS ---
const getStatusFlow = ai.defineFlow(
  {
    name: 'getWhatsappStatusFlow',
    inputSchema: GetStatusInputSchema,
    outputSchema: GetWhatsappStatusOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_GET_STATUS_WEBHOOK_URL;
    if (!webhookUrl || webhookUrl.includes("COLE_A_URL_DO_SEU_WEBHOOK")) {
        return { error: 'A variável de ambiente N8N_GET_STATUS_WEBHOOK_URL não está definida corretamente no servidor.' };
    }

    try {
      const urlWithParams = new URL(webhookUrl);
      urlWithParams.searchParams.append('instanceName', instanceName);

      const response = await fetch(urlWithParams.toString(), {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { error: `O workflow do n8n (Status) respondeu com um erro: ${errorText}` };
      }

      const responseData = await response.json();
      
      // Tenta encontrar o status na resposta do n8n
      const state = responseData.instance?.state || (Array.isArray(responseData) && responseData[0]?.json?.instance?.state);
      
      if (state) {
          return { state: state };
      }

      return { error: 'Resposta de status inesperada do workflow do n8n.' };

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
  return await getStatusFlow({ instanceName });
}
