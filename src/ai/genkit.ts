
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: "AIzaSyAP0dKfSuPi8YI_zLrajENFZuNl_6BMNjk",
    }),
  ],
  model: 'gemini-1.5-flash',
});
