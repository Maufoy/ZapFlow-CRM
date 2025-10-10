'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API para conexão do WhatsApp.
 *
 * - getWhatsappConnectionQrCode - Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus - Busca o status de uma instância.
 */

// Carrega as variáveis de ambiente. Deve ser a primeira linha!
import 'dotenv/config';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';


// Esquemas para QR Code
const GetWhatsappQrInputSchema = z.object({});
const GetWhatsappQrOutputSchema = z.object({
  base64: z.string().optional(),
  error: z.string().optional(),
});
export type GetWhatsappQrInput = z.infer<typeof GetWhatsappQrInputSchema>;
export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

// Esquemas para Status da Instância
const GetWhatsappStatusInputSchema = z.object({});
const GetWhatsappStatusOutputSchema = z.object({
  state: z.string().optional(), // ex: "open", "connecting", "close"
  error: z.string().optional(),
});
export type GetWhatsappStatusInput = z.infer<typeof GetWhatsappStatusInputSchema>;
export type GetWhatsappStatusOutput = z.infer<typeof GetWhatsappStatusOutputSchema>;

// Fluxo para obter o QR Code
const getWhatsappQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: GetWhatsappQrInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async (input) => {
    const rawInstanceName = process.env.EVOLUTION_INSTANCE_NAME || 'default';
    const instanceName = decodeURIComponent(rawInstanceName);
    const apiUrl = process.env.EVOLUTION_API_URL;
    const apiKey = process.env.EVOLUTION_API_KEY;

    if (!apiUrl || !apiKey) throw new Error('As variáveis de ambiente EVOLUTION_API_URL e EVOLUTION_API_KEY não estão definidas.');
    
    const connectUrl = `${apiUrl}/instance/connect/${instanceName}`;

    try {
      const response = await fetch(connectUrl, {
        method: 'GET',
        headers: { 'apikey': apiKey },
      });

      // A resposta pode não ser JSON em todos os casos de erro, então tratamos isso
      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error('Erro da API Evolution (QR Code) - Status:', response.status, 'Resposta:', responseData);
        // Verifica se a instância já está conectada
        if (responseData.error?.includes("Instance already connected")) {
            return { error: 'A instância já está conectada.' };
        }
        return { error: `Erro da API: ${responseData.message || response.statusText}` };
      }

      if (responseData.base64) {
        return { base64: responseData.base64 };
      } else {
        // Se não houver QR code, verificar o status para dar uma mensagem mais clara
        const statusResult = await getWhatsappInstanceStatus({});
        if (statusResult.state === 'open') {
             return { error: 'A instância já está conectada.' };
        }
        console.warn('Resposta da API sem QR code:', responseData);
        return { error: 'Não foi possível obter o QR code. Verifique o status da instância.' };
      }
    } catch (error: any) {
        // Este log é CRUCIAL para diagnosticar o 'fetch failed'
        console.error('Erro detalhado ao conectar-se à API Evolution (QR Code):', error);
        if (error.cause) {
            console.error('Causa do erro:', error.cause);
        }
        const errorMessage = `Falha na conexão com a Evolution API. Verifique a URL (${apiUrl}), o acesso à rede, o certificado SSL e as configurações de CORS do servidor. Detalhe: ${error.message}`;
        return { error: errorMessage };
    }
  }
);


// Fluxo para verificar o Status
const getWhatsappStatusFlow = ai.defineFlow(
  {
    name: 'getWhatsappStatusFlow',
    inputSchema: GetWhatsappStatusInputSchema,
    outputSchema: GetWhatsappStatusOutputSchema,
  },
async () => {
    const rawInstanceName = process.env.EVOLUTION_INSTANCE_NAME || 'default';
    const instanceName = decodeURIComponent(rawInstanceName);
    const apiUrl = process.env.EVOLUTION_API_URL;
    const apiKey = process.env.EVOLUTION_API_KEY;

    if (!apiUrl || !apiKey) throw new Error('As variáveis de ambiente EVOLUTION_API_URL e EVOLUTION_API_KEY não estão definidas.');

    // A API para buscar uma instância específica é diferente
    const statusUrl = `${apiUrl}/instance/fetchInstances/${instanceName}`;

    try {
      const response = await fetch(statusUrl, {
        method: 'GET',
        headers: { 'apikey': apiKey },
      });

       const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error('Erro da API Evolution (Status):', data);
        return { error: `Erro da API: ${data.message || response.statusText}` };
      }
      
      // A API retorna o status da instância no campo instance.state
      if (data && data.instance && data.instance.state) {
        return { state: data.instance.state };
      } else {
        // Caso a instância não exista, a API retorna um array vazio ou um objeto de erro.
        if (Array.isArray(data) && data.length === 0) {
            return { error: 'Instância não encontrada.' };
        }
        console.warn('Resposta de status inesperada da API:', data);
        return { error: 'Resposta de status inesperada da API.' };
      }
    } catch (error: any) {
      console.error('Erro detalhado ao conectar-se à API Evolution (Status):', error);
      const errorMessage = `Falha na conexão com a Evolution API ao buscar status. Detalhe: ${error.message}`;
      return { error: errorMessage };
    }
  }
);


// Funções de invólucro que o frontend chamará
export async function getWhatsappConnectionQrCode(input: GetWhatsappQrInput): Promise<GetWhatsappQrOutput> {
  return await getWhatsappQrFlow(input);
}

export async function getWhatsappInstanceStatus(input: GetWhatsappStatusInput): Promise<GetWhatsappStatusOutput> {
    return await getWhatsappStatusFlow(input);
}
