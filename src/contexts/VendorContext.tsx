
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo } from 'react';
import type { Payment, Receivable, Vendor } from '@/lib/types';
import { useUser, useFirebase, useCollection } from '@/firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  deleteDoc,
  writeBatch,
  query,
  where,
  getDocs,
  type Firestore,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';


type NewVendorData = Omit<Vendor, 'id' | 'lastContacted' | 'consent' | 'timezone' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle' | 'ownerUid'>;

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
  const [isDeleting, setIsDeleting] = useState(false);

  const vendorsQuery = useMemo(() => {
    if (!user || !firestore) {
      return null;
    }
    return query(collection(firestore, `users/${user.uid}/vendors`));
  }, [user, firestore]);

  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(vendorsQuery);


  const addVendor = async (vendorData: NewVendorData): Promise<string | null> => {
    if (!user || !firestore) {
        throw new Error('User must be logged in to add a vendor.');
    }
    const vendorsRef = collection(firestore, 'users', user.uid, 'vendors');
    const newVendorData = {
      ...vendorData,
      ownerUid: user.uid,
      lastContacted: 'Never',
      consent: 'Granted' as const,
      timezone: 'UTC',
      responseTimes: [],
      preferredChannel: 'Email' as const,
      workingHours: '09:00-17:00',
      language: 'en',
      paymentCycle: 'Monthly' as const,
      createdAt: serverTimestamp(),
      // Default business info
      businessName: vendorData.name,
      businessType: 'Individual' as const,
      isGstRegistered: false,
      gstStatus: 'Unregistered' as const,
    };
    
    // Use .catch() for error handling to emit a detailed error
    const docRef = await addDoc(vendorsRef, newVendorData).catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: vendorsRef.path,
            operation: 'create',
            requestResourceData: newVendorData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
        throw serverError; // Re-throw to be caught by the calling UI
    });
    return docRef.id;
  };
  
  const deleteVendor = async (vendorId: string) => {
    if (!user || !firestore) throw new Error('User must be logged in to delete a vendor.');
    
    setIsDeleting(true);
    const batch = writeBatch(firestore);

    // 1. Delete the vendor document
    const vendorRef = doc(firestore, 'users', user.uid, 'vendors', vendorId);
    batch.delete(vendorRef);

    try {
        // 2. Find and delete all receivables for this vendor
        const receivablesQuery = query(
            collection(firestore, 'receivables'),
            where('ownerUid', '==', user.uid),
            where('vendorId', '==', vendorId)
        );
        const receivablesSnapshot = await getDocs(receivablesQuery);
        const receivableIds = receivablesSnapshot.docs.map(d => d.id);

        for (const receivableDoc of receivablesSnapshot.docs) {
            batch.delete(receivableDoc.ref);
        }

        // 3. Find and delete all payments associated with those receivables
        if (receivableIds.length > 0) {
            // Firestore 'in' queries are limited to 30 elements.
            // We need to batch the deletions if there are more than 30 receivables.
            const paymentChunks = [];
            for (let i = 0; i < receivableIds.length; i += 30) {
                paymentChunks.push(receivableIds.slice(i, i + 30));
            }
            
            for (const chunk of paymentChunks) {
                const paymentsQuery = query(collection(firestore, 'payments'), where('receivableId', 'in', chunk), where('ownerUid', '==', user.uid));
                const paymentsSnapshot = await getDocs(paymentsQuery);
                paymentsSnapshot.forEach(paymentDoc => {
                    batch.delete(paymentDoc.ref);
                });
            }
        }
        
        await batch.commit();

    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: `batch delete for vendor ${vendorId}`,
            operation: 'delete',
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
        console.error("Error during vendor deletion batch:", serverError);
        throw serverError; // Re-throw to be caught by the calling UI
    } finally {
        setIsDeleting(false);
    }
  };


  const loading = userLoading || vendorsLoading || isDeleting;

  return (
    <VendorContext.Provider value={{ vendors: vendors || [], addVendor, deleteVendor, loading }}>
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
