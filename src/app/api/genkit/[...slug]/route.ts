'use server';

import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { startFlowsServer } from '@genkit-ai/next/server';
import '@/ai/flows/evolution-api'; // Import your flows

genkit({
  plugins: [googleAI()],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});

export const { POST } = startFlowsServer();
