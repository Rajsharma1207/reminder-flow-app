import type { Vendor, ActivityLog, ReminderFlow, SummaryCard } from '@/lib/types';
import { Hourglass, Send, AlertTriangle, Users, Workflow, History, Settings, Repeat, Calendar, Mail, MessageCircle, Info, Wind } from 'lucide-react';

export const summaryCards: SummaryCard[] = [
  { label: 'Pending Reminders', value: '14', icon: Hourglass, change: '+2 since yesterday' },
  { label: 'Messages Sent Today', value: '128', icon: Send, change: '-5 since yesterday' },
  { label: 'Overdue Vendors', value: '3', icon: AlertTriangle, change: '+1 since yesterday' },
];

export const vendors: Vendor[] = [
  { id: '1', name: 'Apex Innovations', phone: '+1-202-555-0174', status: 'Pending', lastContacted: '2 days ago', email: 'contact@apexinnovations.com', responseTimes: [2, 4, 3], avatarUrl: 'https://i.pravatar.cc/150?u=apex', preferredChannel: 'WhatsApp', workingHours: '09:00-17:00', language: 'en', paymentCycle: 'Monthly' },
  { id: '2', name: 'Quantum Solutions', phone: '+1-202-555-0162', status: 'Paid', lastContacted: '1 week ago', email: 'accounts@quantumsol.com', responseTimes: [24, 36], avatarUrl: 'https://i.pravatar.cc/150?u=quantum', preferredChannel: 'Email', workingHours: '10:00-18:00', language: 'en', paymentCycle: 'Weekly' },
  { id: '3', name: 'Stellar Corp', phone: '+1-202-555-0149', status: 'Overdue', lastContacted: '3 hours ago', email: 'billing@stellarcorp.net', responseTimes: [72, 96, 120], avatarUrl: 'https://i.pravatar.cc/150?u=stellar', preferredChannel: 'SMS', workingHours: '09:00-17:00', language: 'es', paymentCycle: 'Monthly' },
  { id: '4', name: 'Nebula Services', phone: '+1-202-555-0125', status: 'Pending', lastContacted: '5 days ago', email: 'support@nebulaserv.io', responseTimes: [8, 12], avatarUrl: 'https://i.pravatar.cc/150?u=nebula', preferredChannel: 'WhatsApp', workingHours: '08:30-16:30', language: 'hi', paymentCycle: 'Weekly' },
  { id: '5', name: 'Fusion Enterprises', phone: '+1-202-555-0188', status: 'Paid', lastContacted: '2 weeks ago', email: 'admin@fusionent.com', responseTimes: [48], avatarUrl: 'https://i.pravatar.cc/150?u=fusion', preferredChannel: 'Email', workingHours: '09:00-17:00', language: 'fr', paymentCycle: 'Monthly' },
];

export const activityLogs: ActivityLog[] = [
  { id: '1', vendor: { id: '3', name: 'Stellar Corp', avatarUrl: 'https://i.pravatar.cc/150?u=stellar' }, status: 'Sent', message: 'Reminder: Invoice #SC-001 is overdue. Please process...', channel: 'Email', timestamp: '2024-05-21T10:00:00Z', amount: 5000 },
  { id: '2', vendor: { id: '1', name: 'Apex Innovations', avatarUrl: 'https://i.pravatar.cc/150?u=apex' }, status: 'Scheduled', message: 'Friendly reminder: Your invoice is due in 3 days.', channel: 'WhatsApp', timestamp: '2024-05-22T09:00:00Z', amount: 2500 },
  { id: '3', vendor: { id: '4', name: 'Nebula Services', avatarUrl: 'https://i.pravatar.cc/150?u=nebula' }, status: 'Delivered', message: 'Invoice #NS-045 reminder.', channel: 'SMS', timestamp: '2024-05-20T14:30:00Z', amount: 1200 },
  { id: '4', vendor: { id: '2', name: 'Quantum Solutions', avatarUrl: 'https://i.pravatar.cc/150?u=quantum' }, status: 'Read', message: 'Thank you for your payment!', channel: 'Email', timestamp: '2024-04-19T11:00:00Z', amount: 15000 },
  { id: '5', vendor: { id: '3', name: 'Stellar Corp', avatarUrl: 'https://i.pravatar.cc/150?u=stellar' }, status: 'Failed', message: 'Escalation: Invoice #SC-001 is critically overdue.', channel: 'Email', timestamp: '2024-04-21T11:00:00Z', amount: 5000 },
  { id: '6', vendor: { id: '1', name: 'Apex Innovations', avatarUrl: 'https://i.pravatar.cc/150?u=apex' }, status: 'Sent', message: 'Reminder: Invoice #AI-002 is due next week.', channel: 'WhatsApp', timestamp: '2024-03-15T10:00:00Z', amount: 3000 },
  { id: '7', vendor: { id: '2', name: 'Quantum Solutions', avatarUrl: 'https://i.pravatar.cc/150?u=quantum' }, status: 'Sent', message: 'Invoice #QS-010 is attached.', channel: 'Email', timestamp: '2024-03-01T11:00:00Z', amount: 18000 },
  { id: '8', vendor: { id: '5', name: 'Fusion Enterprises', avatarUrl: 'https://i.pravatar.cc/150?u=fusion' }, status: 'Read', message: 'Payment confirmed for invoice #FE-102.', channel: 'Email', timestamp: '2023-12-20T16:00:00Z', amount: 7500 },
];

export const reminderFlows: ReminderFlow[] = [
    { id: '1', name: 'Standard Net 30 Reminder', vendorsCount: 12, trigger: 'Due Date', channel: ['Email', 'SMS'], lastRun: '2 hours ago', nextRun: 'In 22 hours', isActive: true },
    { id: '2', name: 'Overdue Escalation', vendorsCount: 3, trigger: 'No Response', channel: ['Email'], lastRun: '1 day ago', nextRun: 'In 6 days', isActive: true },
    { id: '3', name: 'Weekly Project Update', vendorsCount: 5, trigger: 'Recurring', channel: ['WhatsApp'], lastRun: '3 days ago', nextRun: 'In 4 days', isActive: true },
    { id: '4', name: 'New Client Onboarding', vendorsCount: 2, trigger: 'After Invoice', channel: ['Email'], lastRun: '5 days ago', nextRun: 'N/A', isActive: false },
];

export const flowBuilderTriggers = [
    { id: 'due-date', name: 'Due Date Reached', icon: Calendar, description: 'When an invoice due date arrives.' },
    { id: 'after-invoice', name: 'X Days After Invoice', icon: Repeat, description: 'A set number of days after an invoice is sent.' },
    { id: 'no-response', name: 'No Response', icon: Info, description: 'If a vendor has not responded after a certain time.' },
    { id: 'recurring', name: 'Recurring Schedule', icon: Wind, description: 'On a repeating weekly or monthly basis.' },
];

export const flowBuilderChannels = [
    { id: 'sms', name: 'SMS', icon: MessageCircle },
    { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle },
    { id: 'email', name: 'Email', icon: Mail },
];
