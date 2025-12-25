
export type Organization = {
  id: string;
  name: string;
  users: User[];
  vendors: Vendor[];
  automations: Automation[];
};

export type User = {
  id: string;
  name:string;
  email: string;
  role: 'Admin' | 'Member';
};

export type Vendor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  lastContacted: string;
  // New compliance fields
  consent: 'Granted' | 'Revoked';
  timezone: string; // e.g., "America/New_York"
  // Existing fields
  status: 'Paid' | 'Pending' | 'Overdue';
  responseTimes: number[]; // in hours
  preferredChannel: 'WhatsApp' | 'SMS' | 'Email';
  workingHours: string; // e.g., "09:00-17:00"
  language: string; // e.g., "en"
  paymentCycle: 'Weekly' | 'Monthly';
  ownerUid?: string;
};

export type Receivable = {
    id: string;
    ownerUid: string;
    vendorId: string;
    amount: number;
    dueDate: string; // ISO string
    incomeType: 'Salary' | 'Client Payment' | 'Commission' | 'Rent' | 'Loan Recovery' | 'Other';
    status: 'Pending' | 'Received' | 'Overdue';
    createdAt: any; // serverTimestamp
};

export type Automation = {
  id: string;
  name: string;
  ownerUid: string;
  triggerType: string;
  triggerConfig?: { [key: string]: any };
  channel: string;
  message: string;
  status: 'Active' | 'Paused' | 'Error';
  receivableId?: string; // For receivable-based triggers
  vendorIds?: string[]; // For vendor-based triggers
  timezone?: string;
  lastExecutionAt?: string;
  nextExecutionAt?: string;
  createdAt?: any;
};

export type MessageTask = {
  id: string;
  automationId: string;
  vendorId: string;
  status: 'Scheduled' | 'Pending' | 'Sent' | 'Failed' | 'Skipped';
  scheduledTime: string;
  executionTime?: string;
  channel: 'SMS' | 'WhatsApp' | 'Email';
  content: string;
  retries: number;
};

export type MessageLog = {
  id: string;
  taskId: string;
  vendor: Pick<Vendor, 'id' | 'name' | 'avatarUrl'>;
  status: 'Delivered' | 'Read' | 'Failed' | 'Sent' | 'Scheduled';
  message: string;
  channel: 'SMS' | 'WhatsApp' | 'Email';
  timestamp: string;
  sentAt?: string;
  amount?: number;
  error?: string;
};

export type SummaryCard = {
  label: string;
  value: string;
  icon: React.ElementType;
  change?: string;
};
