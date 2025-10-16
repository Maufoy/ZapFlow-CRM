'use server';

import { createNextApiHandler } from '@genkit-ai/next';
import '@/ai/dev'; // Import your flows for their side effects

export const POST = createNextApiHandler();
