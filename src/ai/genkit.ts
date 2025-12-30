
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: "AIzaSyBaR53rjjaNDJ3Q2ry1SKIaPQK91RHEfAg",
    }),
  ],
  model: 'googleai/gemini-1.5-flash-latest',
});
