'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API via um webhook n8n dedicado.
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
  state: z.string().optional(), // ex: "open", "connecting", "close"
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
    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl || webhookUrl.includes("COLE_A_URL_DO_SEU_WEBHOOK")) {
        return { error: 'A variável de ambiente N8N_WEBHOOK_URL não está definida no servidor. Por favor, adicione a URL do seu webhook do n8n.' };
    }

    try {
      const urlWithParams = new URL(webhookUrl);
      urlWithParams.searchParams.append('instanceName', instanceName);

      const response = await fetch(urlWithParams.toString(), {
        method: 'GET', // Alterado para GET
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { error: `O workflow do n8n respondeu com um erro: ${errorText}` };
      }

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return { base64: base64 };
      }

      const responseData = await response.json();
      if (responseData.qrcode?.base64) {
        return { base64: responseData.qrcode.base64 };
      }
      if (responseData.base64) {
        return { base64: responseData.base64 };
      }

      return { error: 'Resposta inesperada do webhook. Esperava uma imagem, mas recebi JSON sem QR code.' };

    } catch (error: any) {
        return { error: `Falha na conexão com o webhook do n8n. Detalhe: ${error.message}` };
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
     // Por enquanto, retorna um estado mockado para focar no fluxo de QR.
     // TODO: Re-implementar com um webhook dedicado para status.
    console.log(`Verificação de status para ${instanceName} chamada, mas temporariamente desativada.`);
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simula latência
    // Retorna um estado que não vai disparar a conexão para evitar loops
    return { state: 'connecting' };
  }
);


// --- Funções de invólucro que o frontend chamará ---

export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  return await getStatusFlow({ instanceName });
}
