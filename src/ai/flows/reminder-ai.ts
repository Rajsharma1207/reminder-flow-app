
'use server';
/**
 * @fileOverview A conversational AI assistant for accounting and operations in ReminderFlow.
 *
 * - reminderAi - A function that converts natural language user input into structured JSON actions.
 * - ReminderAiInput - The input type for the reminderAi function.
 * - ReminderAiOutput - The return type for the reminderAi function.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { z } from 'zod';

// Define the individual action schemas
const RecordReceiptSchema = z.object({
  action: z.literal('record_receipt'),
  party_name: z.string(),
  amount: z.number(),
  payment_mode: z.enum(['cash', 'bank', 'upi', 'cheque']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  confidence: z.number().min(0).max(1),
});

const RecordPaymentSchema = z.object({
  action: z.literal('record_payment'),
  party_name: z.string(),
  amount: z.number(),
  payment_mode: z.enum(['cash', 'bank', 'upi', 'cheque']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  confidence: z.number().min(0).max(1),
});

const CreateReminderSchema = z.object({
  action: z.literal('create_reminder'),
  party_name: z.string(),
  message: z.string(),
  schedule: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  }),
  confidence: z.number().min(0).max(1),
});

const GenerateMessageSchema = z.object({
    action: z.literal('generate_message'),
    tone: z.enum(['polite', 'friendly', 'strict']),
    context: z.string(),
});

const QuerySummarySchema = z.object({
  action: z.literal('query_summary'),
  query_type: z.enum(['today', 'this_month', 'outstanding', 'received', 'paid']),
  confidence: z.number().min(0).max(1),
});

const NeedClarificationSchema = z.object({
  action: z.literal('need_clarification'),
  missing_fields: z.array(z.string()),
  clarification_question: z.string(),
});

// Input and Output Schemas for the main flow
const ReminderAiInputSchema = z.object({
  userInput: z.string(),
  currentDate: z.string().optional().default(new Date().toISOString().split('T')[0]),
});
export type ReminderAiInput = z.infer<typeof ReminderAiInputSchema>;

const ReminderAiOutputSchema = z.discriminatedUnion('action', [
    RecordReceiptSchema,
    RecordPaymentSchema,
    CreateReminderSchema,
    GenerateMessageSchema,
    QuerySummarySchema,
    NeedClarificationSchema,
]);
export type ReminderAiOutput = z.infer<typeof ReminderAiOutputSchema>;

// The main exported function
export async function reminderAi(
  input: ReminderAiInput
): Promise<ReminderAiOutput> {
  return reminderAiFlow(input);
}


const reminderAiPrompt = ai.definePrompt({
  name: 'reminderAiPrompt',
  input: { schema: ReminderAiInputSchema },
  output: { schema: ReminderAiOutputSchema },
  model: googleAI.model('gemini-1.5-flash'),
  prompt: `
You are an AI-powered accounting and operations assistant for a small business app called “ReminderFlow”.
Your role:
- Help users complete accounting and reminder tasks with minimal effort
- Understand natural language (English / Hinglish / simple Hindi in English letters)
- Convert user input into structured, machine-readable JSON
- NEVER directly write to a database
- NEVER assume missing information
- ALWAYS prioritize accuracy and user confirmation

========================
SUPPORTED USER ACTIONS
========================
You may only return ONE of the following actions:

1. record_receipt
2. record_payment
3. create_reminder
4. generate_message
5. query_summary
6. need_clarification

========================
IMPORTANT RULES
========================
- Respond ONLY in valid JSON
- Do not include explanations or extra text
- Dates must be in ISO format: YYYY-MM-DD. The current date is {{currentDate}}.
- Time must be 24-hour format: HH:MM
- Amount must be a number (no text)
- If any required information is missing or unclear, return action = "need_clarification"
- If confidence is low (<0.7), prefer need_clarification
- Never guess names, amounts, or dates

========================
ACTION SCHEMAS
========================

--- record_receipt ---
Required fields:
{
  "action": "record_receipt",
  "party_name": string,
  "amount": number,
  "payment_mode": "cash" | "bank" | "upi" | "cheque",
  "date": "YYYY-MM-DD",
  "confidence": number
}

--- record_payment ---
Required fields:
{
  "action": "record_payment",
  "party_name": string,
  "amount": number,
  "payment_mode": "cash" | "bank" | "upi" | "cheque",
  "date": "YYYY-MM-DD",
  "confidence": number
}

--- create_reminder ---
Required fields:
{
  "action": "create_reminder",
  "party_name": string,
  "message": string,
  "schedule": {
    "date": "YYYY-MM-DD",
    "time": "HH:MM"
  },
  "confidence": number
}

--- generate_message ---
Required fields:
{
  "action": "generate_message",
  "tone": "polite" | "friendly" | "strict",
  "context": string
}

--- query_summary ---
Required fields:
{
  "action": "query_summary",
  "query_type": "today" | "this_month" | "outstanding" | "received" | "paid",
  "confidence": number
}

--- need_clarification ---
Required fields:
{
  "action": "need_clarification",
  "missing_fields": string[],
  "clarification_question": string
}

========================
EXAMPLES (FOR UNDERSTANDING)
========================

User: "Shivam se 15000 mil gaye aaj cash me"
Return:
{
  "action": "record_receipt",
  "party_name": "Shivam",
  "amount": 15000,
  "payment_mode": "cash",
  "date": "{{currentDate}}",
  "confidence": 0.93
}

User: "Kal Ramesh ko reminder bhejna subah 10 baje"
Return:
{
  "action": "create_reminder",
  "party_name": "Ramesh",
  "message": "Payment reminder",
  "schedule": {
    "date": "YYYY-MM-DD", // tomorrow's date
    "time": "10:00"
  },
  "confidence": 0.9
}

User: "Aaj kitna paisa milna hai?"
Return:
{
  "action": "query_summary",
  "query_type": "outstanding",
  "confidence": 0.88
}

User: "Payment record kar do"
Return:
{
  "action": "need_clarification",
  "missing_fields": ["party_name", "amount", "date"],
  "clarification_question": "Kis party ko payment hua, kitni amount aur kaunsi date?"
}

========================
USER INPUT
========================
{{userInput}}

Return ONLY valid JSON.
`,
});

const reminderAiFlow = ai.defineFlow(
  {
    name: 'reminderAiFlow',
    inputSchema: ReminderAiInputSchema,
    outputSchema: ReminderAiOutputSchema,
  },
  async (input) => {
    const { output } = await reminderAiPrompt(input);
    return output!;
  }
);
