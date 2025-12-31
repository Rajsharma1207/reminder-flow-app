import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

function getGoogleAIPlugin() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn(
      'GEMINI_API_KEY is not set. AI features will be disabled. Please add it to your .env file.'
    );
    // Return a dummy plugin or handle this case as needed
    return null;
  }
  return googleAI({ apiKey });
}

const googleAIPlugin = getGoogleAIPlugin();

export const ai = genkit({
  plugins: googleAIPlugin ? [googleAIPlugin] : [],
});
