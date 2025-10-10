'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API para conexão do WhatsApp.
 *
 * - getWhatsappConnectionQrCode - Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus - Busca o status de uma instância.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Carrega as variáveis de ambiente
import 'dotenv/config';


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


const rawInstanceName = process.env.EVOLUTION_INSTANCE_NAME || 'default';
// Decodifica o nome da instância caso ele venha com caracteres de URL (ex: %20 para espaço)
const instanceName = decodeURIComponent(rawInstanceName);
const apiUrl = process.env.EVOLUTION_API_URL;
const apiKey = process.env.EVOLUTION_API_KEY;

// Fluxo para obter o QR Code
const getWhatsappQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: GetWhatsappQrInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async (input) => {
    if (!apiUrl) throw new Error('A variável de ambiente EVOLUTION_API_URL não está definida.');
    
    const connectUrl = `${apiUrl}/instance/connect/${instanceName}`;

    try {
      const response = await fetch(connectUrl, {
        method: 'GET',
        headers: { 'apikey': apiKey || '' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Erro da API Evolution (QR Code):', errorData);
        return { error: `Erro da API: ${errorData.message || response.statusText}` };
      }

      const data = await response.json();

      if (data.base64) {
        return { base64: data.base64 };
      } else {
        const status = await getWhatsappInstanceStatus({});
        if (status.state === 'open') {
             return { error: 'A instância já está conectada.' };
        }
        return { error: 'Não foi possível obter o QR code. Verifique o status da instância.' };
      }
    } catch (error: any) {
      console.error('Erro ao conectar-se à API Evolution (QR Code):', error);
      return { error: error.message || 'Erro desconhecido ao obter QR Code.' };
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
    if (!apiUrl) throw new Error('A variável de ambiente EVOLUTION_API_URL não está definida.');

    const statusUrl = `${apiUrl}/instance/fetchInstances/${instanceName}`;

    try {
      const response = await fetch(statusUrl, {
        method: 'GET',
        headers: { 'apikey': apiKey || '' },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Erro da API Evolution (Status):', errorData);
        return { error: `Erro da API: ${errorData.message || response.statusText}` };
      }

      const data = await response.json();
      
      // A API retorna o status da instância no campo instance.state
      if (data && data.instance && data.instance.state) {
        return { state: data.instance.state };
      } else {
        return { error: 'Resposta de status inesperada da API.' };
      }
    } catch (error: any) {
      console.error('Erro ao conectar-se à API Evolution (Status):', error);
      return { error: error.message || 'Erro desconhecido ao buscar status.' };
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
