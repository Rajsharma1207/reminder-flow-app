
import type {
  Vendor,
  MessageLog,
  Automation,
  SummaryCard,
} from '@/lib/types';
import {
  Hourglass,
  Send,
  AlertTriangle,
  Users,
  Workflow,
  History,
  Settings,
  Repeat,
  Calendar,
  Mail,
  MessageCircle,
  Info,
  Wind,
  DollarSign,
} from 'lucide-react';

export const summaryCards: SummaryCard[] = [
  {
    label: 'Pending Tasks',
    value: '0',
    icon: Hourglass,
    change: '',
  },
  {
    label: 'Messages Sent Today',
    value: '0',
    icon: Send,
    change: '',
  },
  {
    label: 'Automations with Errors',
    value: '0',
    icon: AlertTriangle,
    change: '',
  },
];

export const vendors: Vendor[] = [];

export const activityLogs: MessageLog[] = [];

export const automations: Automation[] = [];

export const flowBuilderTriggers = [
    { id: 'future-receivable', name: 'Future Receivable', icon: DollarSign, description: 'Remind yourself about an upcoming payment.' },
    { id: 'due-date', name: 'Vendor Due Date', icon: Calendar, description: 'When a vendor invoice due date arrives.' },
    { id: 'after-invoice', name: 'X Days After Invoice', icon: Repeat, description: 'A set number of days after an invoice is sent.', config: { type: 'days' } },
    { id: 'no-response', name: 'Vendor No Response', icon: Info, description: 'If a vendor has not responded after a certain time.' },
    { id: 'recurring', name: 'Recurring Schedule', icon: Wind, description: 'On a repeating weekly or monthly basis.', config: { type: 'cron' } },
];

export const flowBuilderChannels = [
    { id: 'sms', name: 'SMS', icon: MessageCircle },
    { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle },
    { id: 'email', name: 'Email', icon: Mail },
];
