
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: "AIzaSyAle5XehjRLwjSqgkzJQEGvp020sJDfo1g",
    }),
  ],
  model: 'gemini-pro',
});
