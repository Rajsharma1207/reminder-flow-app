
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
  Calendar,
  Mail,
  MessageCircle,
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
    { 
      id: 'due-date', 
      name: 'Due Date Reminder', 
      icon: Calendar, 
      description: 'A reminder relative to a receivable\'s due date.' 
    },
];

export const flowBuilderChannels = [
    { id: 'sms', name: 'SMS', icon: MessageCircle },
    { id: 'whatsapp', name: 'WhatsApp', icon: MessageCircle },
    { id: 'email', name: 'Email', icon: Mail },
];
