
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: "AIzaSyCKPMEapgxgndeP7JVm_ikess8kk7cnbfg",
    }),
  ],
});
