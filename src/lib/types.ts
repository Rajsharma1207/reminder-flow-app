

export type Organization = {
  id: string;
  name: string;
  users: User[];
  vendors: Vendor[];
  automations: Automation[];
};

export type UserProfile = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  language?: 'en' | 'es' | 'fr' | 'hi';
  workingHoursStart?: string; // "HH:mm"
  workingHoursEnd?: string; // "HH"
  allowWeekendReminders?: boolean;
  lastInvoiceNumber?: number;
  onboardingCompleted?: boolean;
  
  // New Onboarding fields
  accountType?: 'INDIVIDUAL' | 'BUSINESS';
  dateOfBirth?: string; // ISO String
  businessName?: string;
  hasGst?: boolean;
  gstNumber?: string;
}

export type Vendor = {
  id: string;
  name: string;
  email: string;
  phone: string;
  lastContacted: string;
  consent: 'Granted' | 'Revoked';
  timezone: string; // e.g., "America/New_York"
  status: 'Paid' | 'Pending' | 'Overdue';
  responseTimes: number[]; // in hours
  preferredChannel: 'WhatsApp' | 'SMS' | 'Email';
  workingHours: string; // e.g., "09:00-17:00"
  language: string; // e.g., "en"
  paymentCycle: 'Weekly' | 'Monthly';
  ownerUid?: string;

  // Business Info
  businessName?: string;
  businessType?: 'Individual' | 'Proprietorship' | 'Partnership' | 'LLP' | 'Pvt Ltd';
  isGstRegistered?: boolean;
  gstNumber?: string;
  gstStatus?: 'Verified' | 'Invalid' | 'Unregistered';
  gstRegistrationDate?: string;
  state?: string;
  billingAddress?: string;
};

export type Payment = {
    id: string;
    receivableId: string;
    ownerUid: string;
    amount: number;
    paymentDate: string; // ISO string
    notes?: string;
    createdAt: any; // serverTimestamp
};

export type Receivable = {
    id: string;
    ownerUid: string;
    vendorId: string;
    invoiceId: string;
    amount: number;
    receivedAmount: number;
    remainingAmount: number;
    dueDate: string; // ISO string
    incomeType: 'Salary' | 'Client Payment' | 'Commission' | 'Rent' | 'Loan Recovery' | 'Other' | 'Software' | 'Marketing' | 'Office Supplies' | 'Contractor';
    status: 'Pending' | 'Partially Received' | 'Received' | 'Overdue' | 'Paid';
    notes?: string;
    createdAt: any; // serverTimestamp
    type: 'RECEIVABLE' | 'PAYABLE';
};

export type Schedule = {
    startDate: Date | string;
    time: string;
    repeat: 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
    days: ('SUN' | 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT')[];
    monthOption: 'specific_date' | 'last_day';
    monthDay: number;
};

export type Automation = {
  id: string;
  name: string;
  ownerUid: string;
  triggerType: 'SCHEDULED';
  schedule: Partial<Schedule>;
  channels: ('WhatsApp' | 'SMS' | 'Email')[];
  message: string;
  status: 'Active' | 'Archived';
  createdAt?: any;
  vendors?: string[];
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
  ownerUid: string;
  receivableId: string;
  automationId: string;
  vendorId: string;
  vendor?: Pick<Vendor, 'id' | 'name'>; // Denormalized for easy display
  status: 'Delivered' | 'Read' | 'Failed' | 'Sent' | 'Scheduled';
  content: string; // The final rendered message content
  channel: 'SMS' | 'WhatsApp' | 'Email';
  timestamp: string; // ISO string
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
