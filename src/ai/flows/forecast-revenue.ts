'use server';
/**
 * @fileOverview AI agent to forecast revenue based on historical payment data.
 *
 * - forecastRevenue - A function that predicts today's revenue.
 * - ForecastRevenueInput - The input type for the forecastRevenue function.
 * - ForecastRevenueOutput - The return type for the forecastRevenue function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

const PaymentHistorySchema = z.object({
  date: z.string().describe('The ISO date string of the payment.'),
  amount: z.number().describe('The amount of the payment.'),
});

const ForecastRevenueInputSchema = z.object({
  historicalPayments: z
    .array(PaymentHistorySchema)
    .describe('An array of historical payment objects.'),
});
export type ForecastRevenueInput = z.infer<typeof ForecastRevenueInputSchema>;

const ForecastRevenueOutputSchema = z.object({
  amount: z
    .number()
    .describe('The forecasted revenue amount for today.'),
  reasoning: z
    .string()
    .describe('The reasoning behind the forecast, mentioning trends or patterns.'),
});
export type ForecastRevenueOutput = z.infer<typeof ForecastRevenueOutputSchema>;

export async function forecastRevenue(
  input: ForecastRevenueInput
): Promise<ForecastRevenueOutput> {
  return forecastRevenueFlow(input);
}

const prompt = ai.definePrompt({
  name: 'forecastRevenuePrompt',
  input: {schema: ForecastRevenueInputSchema},
  output: {schema: ForecastRevenueOutputSchema},
  model: googleAI.model('gemini-1.5-flash-latest'),
  prompt: `You are a financial analyst AI. Your task is to forecast today's revenue based on historical payment data.

Analyze the provided historical payments data for trends, seasonality, and recent performance.

Historical Payments:
{{#each historicalPayments}}
- Date: {{date}}, Amount: {{amount}}
{{/each}}

Based on your analysis, provide a single float value for the forecasted revenue for today and a brief, one-sentence reasoning for your prediction. For example, mention if the forecast is based on a recent uptick, a weekly pattern, or an overall average. If there is not enough data (less than 3 payments), state that as the reasoning and forecast 0.`,
});

const forecastRevenueFlow = ai.defineFlow(
  {
    name: 'forecastRevenueFlow',
    inputSchema: ForecastRevenueInputSchema,
    outputSchema: ForecastRevenueOutputSchema,
  },
  async (input: ForecastRevenueInput) => {
    // If there's very little data, don't even call the AI.
    if (input.historicalPayments.length < 3) {
      return {
        amount: 0,
        reasoning: 'Insufficient historical data to generate a forecast.',
      };
    }

    const {output} = await prompt(input);
    return output!;
  }
);
