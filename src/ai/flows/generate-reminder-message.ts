'use server';
/**
 * @fileOverview An AI agent for generating reminder message templates.
 *
 * - generateReminderMessage - A function that creates a reminder message based on an objective.
 * - GenerateReminderMessageInput - The input type for the generateReminderMessage function.
 * - GenerateReminderMessageOutput - The return type for the generateReminderMessage function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const GenerateReminderMessageInputSchema = z.object({
  objective: z
    .string()
    .describe(
      'The user-provided objective for the reminder message (e.g., "a gentle nudge", "a final warning").'
    ),
});
export type GenerateReminderMessageInput = z.infer<
  typeof GenerateReminderMessageInputSchema
>;

export const GenerateReminderMessageOutputSchema = z.object({
  message: z
    .string()
    .describe(
      'The generated reminder message template. It must include the variables {{vendor_name}}, {{amount}}, and {{due_date}}.'
    ),
});
export type GenerateReminderMessageOutput = z.infer<
  typeof GenerateReminderMessageOutputSchema
>;

export async function generateReminderMessage(
  input: GenerateReminderMessageInput
): Promise<GenerateReminderMessageOutput> {
  return generateReminderMessageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateReminderMessagePrompt',
  input: { schema: GenerateReminderMessageInputSchema },
  output: { schema: GenerateReminderMessageOutputSchema },
  prompt: `You are an expert in writing effective payment reminder messages.
A user wants to create a new reminder template. Their stated objective is: "{{objective}}".

Based on this objective, write a clear, professional, and effective reminder message.

CRITICAL: The generated message MUST include the following three template variables exactly as written:
1. {{vendor_name}} - for the recipient's name
2. {{amount}} - for the outstanding amount
3. {{due_date}} - for the payment due date

Do not use any other variables. The message should be easily understandable and ready to be used in an automated system.
Example for a "friendly reminder" objective: "Hi {{vendor_name}}, this is a friendly reminder that your payment of {{amount}} is due on {{due_date}}. Thank you!"
`,
});

const generateReminderMessageFlow = ai.defineFlow(
  {
    name: 'generateReminderMessageFlow',
    inputSchema: GenerateReminderMessageInputSchema,
    outputSchema: GenerateReminderMessageOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
