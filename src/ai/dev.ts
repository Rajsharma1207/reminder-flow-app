'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/suggest-optimal-reminder-time.ts';
import '@/ai/flows/forecast-revenue.ts';
import '@/ai/flows/generate-reminder-message.ts';
