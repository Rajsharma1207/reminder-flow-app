
import type { Vendor } from '@/lib/types';
import {
  CheckCircle,
  XCircle,
  FileText,
  type LucideIcon,
} from 'lucide-react';

export type VendorStatus = 'Complete' | 'Incomplete' | 'Unregistered';

export type VendorWithStatus = {
  name: VendorStatus;
  missingFields: string[];
};

export const statusStyles: Record<VendorStatus, string> = {
  Complete:
    'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300 rounded-full px-2.5 py-0.5 text-xs font-semibold',
  Incomplete:
    'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300 rounded-full px-2.5 py-0.5 text-xs font-semibold',
  Unregistered:
    'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300 rounded-full px-2.5 py-0.5 text-xs font-semibold',
};

export const statusIcons: Record<VendorStatus, LucideIcon> = {
  Complete: CheckCircle,
  Incomplete: XCircle,
  Unregistered: FileText,
};

export function calculateVendorStatus(vendor: Vendor): VendorWithStatus {
  const missingFields: string[] = [];

  // Rule for Unregistered
  if (vendor.businessType === 'Individual' && !vendor.gstNumber) {
    return { name: 'Unregistered', missingFields: [] };
  }

  // Check for Incomplete fields
  if (!vendor.businessType) {
    missingFields.push('Business Type not selected');
  }
  if (!vendor.billingAddress) {
    missingFields.push('Billing address missing');
  }
  if (
    (vendor.businessType === 'Regular' ||
      vendor.businessType === 'Composition') &&
    !vendor.gstNumber
  ) {
    missingFields.push('GST number not added');
  }
  if (!vendor.name) {
      missingFields.push('Vendor Name is missing');
  }
  if (!vendor.email && !vendor.phone) {
      missingFields.push('A phone number or email is required');
  }


  if (missingFields.length > 0) {
    return { name: 'Incomplete', missingFields };
  }

  // If no rules for Incomplete or Unregistered match, it's Complete
  return { name: 'Complete', missingFields: [] };
}

    