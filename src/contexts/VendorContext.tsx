'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vendor } from '@/lib/types';
import { useCollection, useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


type NewVendorData = Omit<Vendor, 'id' | 'avatarUrl' | 'lastContacted' | 'consent' | 'timezone' | 'status' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle' | 'ownerUid'>;

interface VendorContextType {
  vendors: Vendor[];
  addVendor: (vendorData: NewVendorData) => Promise<void>;
  loading: boolean;
}

const VendorContext = createContext<VendorContextType | undefined>(undefined);

export function VendorProvider({ children }: { children: ReactNode }) {
  const firestore = useFirestore();
  const { user, loading: userLoading } = useUser();
  
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, !userLoading && user?.uid);

  const addVendor = async (vendorData: NewVendorData) => {
    if (!user) {
        throw new Error('User must be logged in to add a vendor.');
    }
    const vendorsRef = collection(firestore, 'users', user.uid, 'vendors');
    const newVendorData = {
      ...vendorData,
      ownerUid: user.uid,
      avatarUrl: `https://i.pravatar.cc/150?u=${Date.now()}`,
      lastContacted: 'Never',
      consent: 'Granted' as const,
      timezone: 'UTC',
      status: 'Pending' as const,
      responseTimes: [],
      preferredChannel: 'Email' as const,
      workingHours: '09:00-17:00',
      language: 'en',
      paymentCycle: 'Monthly' as const,
      createdAt: serverTimestamp(),
    };
    
    try {
        await addDoc(vendorsRef, newVendorData);
    } catch(serverError) {
        const permissionError = new FirestorePermissionError({
            path: vendorsRef.path,
            operation: 'create',
            requestResourceData: newVendorData,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
    }
  };

  const loading = userLoading || vendorsLoading;

  return (
    <VendorContext.Provider value={{ vendors, addVendor, loading }}>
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
