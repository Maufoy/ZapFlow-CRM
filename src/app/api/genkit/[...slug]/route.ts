'use server';

import { defineFlow } from '@genkit-ai/next';
import '@/ai/dev'; // Importa os fluxos para que sejam registados

export const POST = defineFlow();
