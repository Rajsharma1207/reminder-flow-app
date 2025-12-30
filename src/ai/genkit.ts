import { genkit, configureGenkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

configureGenkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY,
      defaultModel: 'gemini-pro',
    }),
  ],
});

export const ai = genkit();
