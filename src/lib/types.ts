export type Vendor = {
  id: string;
  name: string;
  phone: string;
  status: 'Paid' | 'Pending' | 'Overdue';
  lastContacted: string;
  email: string;
  responseTimes: number[]; // in hours
  avatarUrl: string;
  preferredChannel: 'WhatsApp' | 'SMS' | 'Email';
  workingHours: string; // e.g., "09:00-17:00"
  language: string; // e.g., "en"
  paymentCycle: 'Weekly' | 'Monthly';
};

export type ActivityLog = {
  id: string;
  vendor: Pick<Vendor, 'id' | 'name' | 'avatarUrl'>;
  status: 'Sent' | 'Failed' | 'Scheduled' | 'Delivered' | 'Read';
  message: string;
  channel: 'SMS' | 'WhatsApp' | 'Email';
  timestamp: string;
  amount?: number;
};

export type ReminderFlow = {
  id: string;
  name: string;
  vendorsCount: number;
  trigger: string;
  channel: ('SMS' | 'WhatsApp' | 'Email')[];
  lastRun: string;
  nextRun: string;
  isActive: boolean;
};

export type SummaryCard = {
  label: string;
  value: string;
  icon: React.ElementType;
  change?: string;
};
