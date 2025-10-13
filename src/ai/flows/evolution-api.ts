'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API via um webhook n8n dedicado.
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

// --- FLUXO PARA OBTER O QR CODE ---
const getQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: InstanceInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async ({ instanceName }) => {
    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    
    // Validação robusta da URL
    if (!webhookUrl || !webhookUrl.startsWith('http')) {
        const errorMessage = `A variável de ambiente N8N_WEBHOOK_URL está inválida ou não foi definida. Verifique seu arquivo .env. URL atual: "${webhookUrl || 'Não definida'}"`;
        console.error(errorMessage);
        return { error: errorMessage };
    }

    try {
      // Construção segura da URL
      const urlWithParams = new URL(webhookUrl);
      urlWithParams.searchParams.append('instanceName', instanceName);

      const response = await fetch(urlWithParams.toString(), {
        method: 'GET',
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`n8n workflow error: ${errorText}`);
        return { error: `O workflow do n8n respondeu com um erro: ${errorText}` };
      }

      // Lógica para processar a resposta
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return { base64: base64 };
      }

      // Fallback se a resposta for JSON
      const responseData = await response.json();
      if (responseData.qrcode?.base64) {
        return { base64: responseData.qrcode.base64 };
      }
      if (responseData.base64) {
        return { base64: responseData.base64 };
      }

      return { error: 'Resposta inesperada do webhook. Esperava uma imagem, mas recebi JSON sem QR code.' };

    } catch (error: any) {
        console.error(`Falha na conexão com o n8n: ${error.message}`);
        // Retorna o erro específico de "Invalid URL" se ocorrer
        return { error: `Falha na conexão com o webhook do n8n. Detalhe: ${error.message}` };
    }
  }
);


// --- Funções de invólucro que o frontend chamará ---

export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  return await getQrFlow({ instanceName });
}

// A função de status permanece desativada para manter o foco no fluxo do QR code.
export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<{ state?: string; error?: string }> {
  console.log(`Verificação de status para ${instanceName} chamada, mas temporariamente desativada.`);
  await new Promise(resolve => setTimeout(resolve, 5000));
  return { state: 'connecting' };
}
