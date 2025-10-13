'use server';
/**
 * @fileOverview Fluxo para interagir com o webhook do n8n para a Evolution API.
 *
 * - getWhatsappConnectionQrCode: Orquestra a obtenção do QR code ou a verificação de status se a instância já existir.
 * - getWhatsappInstanceStatus: Busca o status de uma instância.
 * - sendWhatsappMessage: Envia uma mensagem de texto para um número via Evolution API.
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
        console.log("Resposta do QR Flow vazia. Verificando o status como fallback.");
        return await getStatusFlow({ instanceName });
      }
      
      const jsonResponse = JSON.parse(responseText);

      // A resposta do n8n pode vir como um array
      const responseData = Array.isArray(jsonResponse) ? jsonResponse[0] : jsonResponse;

      // Se temos o QR code, retornamos imediatamente.
      if (responseData?.qrcode?.base64) {
        return responseData;
      }
      
      // Se não recebemos um QR code (por qualquer motivo, incluindo "instância em uso" ou outro erro),
      // tratamos como um gatilho para verificar o status da instância.
      console.log(`QR code não encontrado na resposta para "${instanceName}". Verificando o status da conexão...`);
      return await getStatusFlow({ instanceName });

    } catch (error: any) {
      console.error(`Falha na conexão com o n8n (QR): ${error.message}`);
      // Se a chamada principal falhar, ainda tentamos verificar o status como um último recurso.
      console.log(`Chamada de QR falhou. Tentando verificar o status para "${instanceName}" como fallback.`);
      return await getStatusFlow({ instanceName });
    }
  }
);

// --- FLUXO PARA ENVIAR MENSAGEM ---
const SendMessageInputSchema = z.object({
    instanceName: z.string(),
    number: z.string(),
    text: z.string(),
});

const SendMessageOutputSchema = z.object({
    success: z.boolean(),
    error: z.string().optional(),
});

const sendMessageFlow = ai.defineFlow(
    {
        name: 'sendWhatsappMessageFlow',
        inputSchema: SendMessageInputSchema,
        outputSchema: SendMessageOutputSchema,
    },
    async ({ instanceName, number, text }) => {
        const webhookUrl = process.env.N8N_SEND_MESSAGE_WEBHOOK_URL;
        const globalApiKey = 'ioWVkD4tJR0lKVdmLtKOBJIuQzyWRpZa'; // Chave de API global e fixa

        if (!webhookUrl) {
            const errorMessage = 'A variável de ambiente N8N_SEND_MESSAGE_WEBHOOK_URL não está definida.';
            console.error(errorMessage);
            return { success: false, error: errorMessage };
        }

        try {
            const body = {
                instanceName,
                message: { text },
                options: { number },
                apikey: globalApiKey, // Usando a chave global
            };

            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
                cache: 'no-cache',
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`n8n (Send Message) workflow error: ${response.status} ${errorText}`);
                return { success: false, error: `O workflow de envio de mensagem do n8n respondeu com um erro: ${errorText}` };
            }
            
            // Assumindo que uma resposta 2xx significa sucesso.
            return { success: true };

        } catch (error: any) {
            console.error(`Falha na conexão com o n8n (Send Message): ${error.message}`);
            return { success: false, error: `Falha na conexão com o webhook de envio de mensagem do n8n: ${error.message}` };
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

export async function sendWhatsappMessage(input: z.infer<typeof SendMessageInputSchema>): Promise<z.infer<typeof SendMessageOutputSchema>> {
  return await sendMessageFlow(input);
}
