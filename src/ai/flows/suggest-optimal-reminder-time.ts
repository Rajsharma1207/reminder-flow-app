'use server';
/**
 * @fileOverview AI agent to suggest the optimal time to send reminders based on vendor response patterns.
 *
 * - suggestOptimalReminderTime - A function that suggests the optimal reminder time.
 * - SuggestOptimalReminderTimeInput - The input type for the suggestOptimalReminderTime function.
 * - SuggestOptimalReminderTimeOutput - The return type for the suggestOptimalReminderTime function.
 */

import {ai} from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import {z} from 'genkit';

const SuggestOptimalReminderTimeInputSchema = z.object({
  vendorId: z.string().describe('The ID of the vendor.'),
  pastResponseTimes: z
    .array(z.number())
    .describe(
      'An array of past response times from the vendor, in hours.  Empty array if the vendor is new.'
    ),
  invoiceDueDate: z.string().describe('The due date of the invoice (ISO format).'),
});
export type SuggestOptimalReminderTimeInput = z.infer<
  typeof SuggestOptimalReminderTimeInputSchema
>;

const SuggestOptimalReminderTimeOutputSchema = z.object({
  suggestedReminderTime: z
    .string()
    .describe('The suggested reminder time (ISO format).'),
  reasoning: z
    .string()
    .describe('The reasoning behind the suggested reminder time.'),
});
export type SuggestOptimalReminderTimeOutput = z.infer<
  typeof SuggestOptimalReminderTimeOutputSchema
>;

export async function suggestOptimalReminderTime(
  input: SuggestOptimalReminderTimeInput
): Promise<SuggestOptimalReminderTimeOutput> {
  return suggestOptimalReminderTimeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalReminderTimePrompt',
  input: {schema: SuggestOptimalReminderTimeInputSchema},
  output: {schema: SuggestOptimalReminderTimeOutputSchema},
  model: googleAI.model('gemini-1.5-flash-latest'),
  prompt: `You are an AI assistant that suggests the optimal time to send a reminder to a vendor, to increase the likelihood of a timely response.

You are provided with the vendor ID, a list of past response times (in hours), and the invoice due date.

If the list of past response times is empty, then the vendor is new, and you should suggest sending the reminder 24 hours before the due date.
Otherwise, analyze the past response times and suggest a reminder time that is likely to result in a response before the due date.

Vendor ID: {{vendorId}}
Past Response Times (hours): {{pastResponseTimes}}
Invoice Due Date: {{invoiceDueDate}}

Considerations:
* The goal is to maximize the likelihood of getting a response before the due date.
* You should provide the reminder time in ISO format.
* You should provide a brief explanation of your reasoning.

Output:
{{output}}
`,
});

const suggestOptimalReminderTimeFlow = ai.defineFlow(
  {
    name: 'suggestOptimalReminderTimeFlow',
    inputSchema: SuggestOptimalReminderTimeInputSchema,
    outputSchema: SuggestOptimalReminderTimeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
