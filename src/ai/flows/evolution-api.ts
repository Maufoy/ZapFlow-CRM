'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API via n8n para conexão do WhatsApp.
 *
 * - getWhatsappConnectionQrCode - Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus - Busca o status de uma instância.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Esquema de entrada para o fluxo genérico do n8n
const N8nWebhookInputSchema = z.object({
  webhookUrl: z.string().url(),
  action: z.enum(['get_qr', 'get_status']),
  instanceName: z.string(),
});

// Esquemas de saída permanecem os mesmos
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


// Fluxo genérico para chamar um webhook do n8n
const callN8nWebhookFlow = ai.defineFlow(
  {
    name: 'callN8nWebhookFlow',
    inputSchema: N8nWebhookInputSchema,
    // A saída é genérica porque o n8n pode retornar diferentes formatos
    outputSchema: z.any(),
  },
  async ({ webhookUrl, action, instanceName }) => {
    try {
      // Modificado para usar GET e passar parâmetros na URL
      const urlWithParams = new URL(webhookUrl);
      urlWithParams.searchParams.append('action', action);
      urlWithParams.searchParams.append('instanceName', instanceName);

      const response = await fetch(urlWithParams.toString(), {
        method: 'GET', // Alterado de POST para GET
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Erro na chamada do webhook n8n (${response.status}):`, errorText);
        // Tenta fazer o parse do erro, se for um JSON.
        try {
            const errorJson = JSON.parse(errorText);
            const friendlyMessage = `O workflow do n8n respondeu com um erro: ${errorJson.message || errorText}`;
            return { error: friendlyMessage };
        } catch (e) {
            return { error: `O workflow do n8n respondeu com um erro: ${errorText || response.statusText}` };
        }
      }

      // Se a resposta for uma imagem (QR Code), o n8n deve retornar o base64
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.startsWith('image/')) {
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return { base64: base64 };
      }

      const responseData = await response.json();
      return responseData;

    } catch (error: any) {
      console.error('Erro detalhado ao chamar o webhook do n8n:', error);
      const errorMessage = `Não foi possível conectar-se ao webhook do n8n. Verifique a URL (${webhookUrl}) e se o workflow está ativo. Detalhe: ${error.message}`;
      return { error: errorMessage };
    }
  }
);


// Função de invólucro que o frontend chamará
export async function getWhatsappConnectionQrCode({ instanceName }: { instanceName: string }): Promise<GetWhatsappQrOutput> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    return { error: 'A variável de ambiente N8N_WEBHOOK_URL não está definida no servidor. Por favor, adicione a URL do seu webhook do n8n.' };
  }

  const result = await callN8nWebhookFlow({ webhookUrl, action: 'get_qr', instanceName });

  // Valida e formata a resposta do n8n para o formato esperado
  if (result.error) {
    return { error: result.error };
  }
  // Se o fluxo já retorna o base64 diretamente
  if (result.base64) {
    return { base64: result.base64 };
  }
   // Se o n8n retorna o JSON da Evolution API, o qrcode pode estar aninhado
  if (result.qrcode?.base64) {
    return { base64: result.qrcode.base64 };
  }
  if (result.instance?.state === 'open' || (typeof result.error === 'string' && result.error.includes("already connected"))) {
    return { error: 'A instância já está conectada.' };
  }
  
  console.warn("Resposta inesperada do webhook n8n (QR Code):", result);
  return { error: 'Resposta inesperada do workflow do n8n. Verifique o retorno do seu workflow para a ação "get_qr".' };
}

export async function getWhatsappInstanceStatus({ instanceName }: { instanceName: string }): Promise<GetWhatsappStatusOutput> {
  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  
  if (!webhookUrl) {
    return { error: 'A variável de ambiente N8N_WEBHOOK_URL não está definida no servidor.' };
  }

  const result = await callN8nWebhookFlow({ webhookUrl, action: 'get_status', instanceName });

  // Valida e formata a resposta do n8n
  if (result.error) {
    return { error: result.error };
  }
  if (result.instance?.state) {
    return { state: result.instance.state };
  }
   // Adicionado para o caso de a resposta ser um array (comum no n8n)
  if (Array.isArray(result) && result.length > 0 && result[0]?.json?.instance?.state) {
    return { state: result[0].json.instance.state };
  }
  if (Array.isArray(result) && result.length === 0) {
      return { error: 'Instância não encontrada (retorno n8n).' };
  }
  
  console.warn("Resposta inesperada do webhook n8n (Status):", result);
  return { error: 'Resposta de status inesperada do workflow do n8n. Verifique o retorno para a ação "get_status".' };
}
