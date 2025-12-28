
'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Payment, Receivable, Vendor } from '@/lib/types';
import { useUser, useFirebase } from '@/firebase';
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
  onSnapshot,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


type NewVendorData = Omit<Vendor, 'id' | 'lastContacted' | 'consent' | 'timezone' | 'status' | 'responseTimes' | 'preferredChannel' | 'workingHours' | 'language' | 'paymentCycle' | 'ownerUid'>;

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
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    // If user is still loading, we are also in a loading state.
    if (userLoading) {
      setVendorsLoading(true);
      return;
    }

    // If user is done loading but there is no user, or no firestore,
    // we stop loading and there's no data.
    if (!user || !firestore) {
      setVendors([]);
      setVendorsLoading(false);
      return;
    }

    const vendorsPath = `users/${user.uid}/vendors`;
    const q = query(collection(firestore, vendorsPath));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const vendorDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vendor));
        setVendors(vendorDocs);
        setVendorsLoading(false); // This is crucial. Always update loading state.
      },
      (err) => {
        console.error(`Error fetching vendors at ${vendorsPath}:`, err);
        const permissionError = new FirestorePermissionError({ path: vendorsPath, operation: 'list' });
        errorEmitter.emit('permission-error', permissionError);
        setVendors([]);
        setVendorsLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [user, userLoading, firestore]);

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
        throw serverError; // Re-throw to be caught by the calling UI
    }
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
                const paymentsQuery = query(collection(firestore, 'payments'), where('receivableId', 'in', chunk));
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
        });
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
