'use server';
/**
 * @fileOverview Fluxo para interagir com a Evolution API para conexão do WhatsApp.
 *
 * - getWhatsappConnectionQrCode - Busca o QR code para conectar uma instância.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { defineFlow, runFlow } from 'genkit/flow';

// Carrega as variáveis de ambiente
import 'dotenv/config';

// Defina os esquemas de entrada e saída
const GetWhatsappQrInputSchema = z.object({});
const GetWhatsappQrOutputSchema = z.object({
  base64: z.string().optional(),
  error: z.string().optional(),
});

// Exporte os tipos
export type GetWhatsappQrInput = z.infer<typeof GetWhatsappQrInputSchema>;
export type GetWhatsappQrOutput = z.infer<typeof GetWhatsappQrOutputSchema>;

// Crie a função de invólucro que o frontend chamará
export async function getWhatsappConnectionQrCode(input: GetWhatsappQrInput): Promise<GetWhatsappQrOutput> {
  return await runFlow(getWhatsappQrFlow, input);
}

// Defina o fluxo Genkit
const getWhatsappQrFlow = ai.defineFlow(
  {
    name: 'getWhatsappQrFlow',
    inputSchema: GetWhatsappQrInputSchema,
    outputSchema: GetWhatsappQrOutputSchema,
  },
  async (input) => {
    const apiUrl = process.env.EVOLUTION_API_URL;
    const apiKey = process.env.EVOLUTION_API_KEY;
    const instanceName = 'default'; // Ou o nome da sua instância

    if (!apiUrl) {
      throw new Error('A variável de ambiente EVOLUTION_API_URL não está definida.');
    }
    
    // O endpoint para conectar e obter o QR code
    const connectUrl = `${apiUrl}/instance/connect/${instanceName}`;

    try {
      const response = await fetch(connectUrl, {
        method: 'GET',
        headers: {
          'apikey': apiKey || '',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Erro da API Evolution:', errorData);
        return { error: `Erro da API: ${errorData.message || response.statusText}` };
      }

      const data = await response.json();

      // A API da Evolution retorna o QR code no campo "base64"
      if (data.base64) {
        return { base64: data.base64 };
      } else {
        // Isso pode acontecer se a instância já estiver conectada
        return { error: 'Não foi possível obter o QR code. A instância já pode estar conectada.' };
      }
    } catch (error: any) {
      console.error('Erro ao conectar-se à API Evolution:', error);
      return { error: error.message || 'Erro desconhecido ao conectar-se à API.' };
    }
  }
);
