
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import type { Vendor } from '@/lib/types';
import { vendors as initialVendors } from '@/lib/placeholder-data';

interface VendorContextType {
  vendors: Vendor[];
  addVendor: (vendorData: Omit<Vendor, 'id' | 'avatarUrl' | 'lastContacted' | 'consent' | 'timezone' | 'status' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle'>) => void;
}

const VendorContext = createContext<VendorContextType | undefined>(undefined);

export function VendorProvider({ children }: { children: ReactNode }) {
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);

  const addVendor = (vendorData: Omit<Vendor, 'id' | 'avatarUrl' | 'lastContacted' | 'consent' | 'timezone' | 'status' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle'>) => {
    const newVendor: Vendor = {
      ...vendorData,
      id: `vendor-${Date.now()}`,
      avatarUrl: `https://i.pravatar.cc/150?u=${Date.now()}`,
      lastContacted: 'Never',
      consent: 'Granted',
      timezone: 'UTC',
      status: 'Pending',
      responseTimes: [],
      preferredChannel: 'Email',
      workingHours: '09:00-17:00',
      language: 'en',
      paymentCycle: 'Monthly'
    };
    setVendors(prevVendors => [newVendor, ...prevVendors]);
  };

  return (
    <VendorContext.Provider value={{ vendors, addVendor }}>
      {children}
    </VendorContext.Provider>
  );
}

export function useVendor() {
  const context = useContext(VendorContext);
  if (context === undefined) {
    throw new Error('useVendor must be used within a VendorProvider');
  }
  return context;
}
