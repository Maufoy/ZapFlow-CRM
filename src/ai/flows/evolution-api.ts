'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API para conexão do WhatsApp.
 *
 * - getWhatsappConnectionQrCode - Busca o QR code para conectar uma instância.
 * - getWhatsappInstanceStatus - Busca o status de uma instância.
 */

// As variáveis de ambiente agora são lidas diretamente pelo Next.js
const apiUrl = process.env.EVOLUTION_API_URL;
const apiKey = process.env.EVOLUTION_API_KEY;
const rawInstanceName = process.env.EVOLUTION_INSTANCE_NAME || 'default';
const instanceName = decodeURIComponent(rawInstanceName);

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
    if (!apiUrl || !apiKey) {
      const errorMessage = 'As variáveis de ambiente EVOLUTION_API_URL e EVOLUTION_API_KEY não estão definidas no servidor.';
      console.error(errorMessage);
      return { error: errorMessage };
    }
    
    const connectUrl = `${apiUrl}/instance/connect/${instanceName}`;

    try {
      const response = await fetch(connectUrl, {
        method: 'GET',
        headers: { 'apikey': apiKey },
      });

      const responseData = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error('Erro da API Evolution (QR Code) - Status:', response.status, 'Resposta:', responseData);
        if (responseData.error?.includes("Instance already connected") || responseData.message?.includes("already connected")) {
            return { error: 'A instância já está conectada.' };
        }
        return { error: `Erro da API: ${responseData.message || response.statusText}` };
      }

      if (responseData.base64) {
        return { base64: responseData.base64 };
      } else {
        const statusResult = await getWhatsappStatusFlow({});
        if (statusResult.state === 'open') {
             return { error: 'A instância já está conectada.' };
        }
        console.warn('Resposta da API sem QR code:', responseData);
        return { error: 'Não foi possível obter o QR code. Verifique o status da instância.' };
      }
    } catch (error: any) {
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
    if (!apiUrl || !apiKey) {
      const errorMessage = 'As variáveis de ambiente EVOLUTION_API_URL e EVOLUTION_API_KEY não estão definidas no servidor.';
      console.error(errorMessage);
      return { error: errorMessage };
    }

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
      
      if (data && data.instance && data.instance.state) {
        return { state: data.instance.state };
      } else {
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
