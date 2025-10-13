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

// A saída agora é o objeto JSON que esperamos do n8n
const GetWhatsappQrOutputSchema = z.object({
  instance: z.string().optional(),
  hash: z.object({
    instance: z.string(),
  }).optional(),
  qrcode: z.object({
    base64: z.string(),
  }).optional(),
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
      // Os parâmetros são enviados no corpo da requisição POST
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
        console.error(`n8n (QR) workflow error: ${errorText}`);
        return { error: `O workflow de QR Code do n8n respondeu com um erro: ${errorText}` };
      }

      // Espera-se que a resposta seja o JSON diretamente da Evolution API
      const jsonResponse = await response.json();
      
      // Se a resposta tiver um campo de erro, propaga ele
      if (jsonResponse.error) {
        return { error: jsonResponse.error.message || 'Erro desconhecido da API.' };
      }
      
      return jsonResponse;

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
     // O Polling está desativado por enquanto.
     return { state: 'closed' };
  }
);


// --- Funções de invólucro que o frontend chamará ---
export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  // O Polling de status está desativado para focar na correção do QR Code.
  // Pode ser reativado depois.
  return await getStatusFlow({ instanceName });
}
