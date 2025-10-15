'use server';

import { startFlowsServer } from '@genkit-ai/next/server';
import '@/ai/dev'; // Import your flows for side effects

export const { POST } = startFlowsServer();
