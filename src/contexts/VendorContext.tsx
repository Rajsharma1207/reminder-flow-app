
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Vendor } from '@/lib/types';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


type NewVendorData = Omit<Vendor, 'id' | 'avatarUrl' | 'lastContacted' | 'consent' | 'timezone' | 'status' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle' | 'ownerUid'>;

interface VendorContextType {
  vendors: Vendor[];
  addVendor: (vendorData: NewVendorData) => Promise<string | null>;
  deleteVendor: (vendorId: string) => Promise<void>;
  loading: boolean;
}

const VendorContext = createContext<VendorContextType | undefined>(undefined);

export function VendorProvider({ children }: { children: ReactNode }) {
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);

  const addVendor = async (vendorData: NewVendorData): Promise<string | null> => {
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
        const docRef = await addDoc(vendorsRef, newVendorData);
        return docRef.id;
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
  
  const deleteVendor = async (vendorId: string) => {
    if (!user) {
        throw new Error('User must be logged in to delete a vendor.');
    }
    const vendorRef = doc(firestore, 'users', user.uid, 'vendors', vendorId);
    try {
        await deleteDoc(vendorRef);
    } catch(serverError) {
        const permissionError = new FirestorePermissionError({
            path: vendorRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError;
    }
  };

  const loading = userLoading || vendorsLoading;

  return (
    <VendorContext.Provider value={{ vendors, addVendor, deleteVendor, loading }}>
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
