'use client';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Receivable } from '@/lib/types';


// This corresponds to the Automation entity in docs/backend.json
type AutomationData = {
  name: string;
  triggerType: string;
  triggerConfig: { [key: string]: any };
  channel: string;
  message: string;
  // This data is for the new receivable to be created
  receivableData?: Omit<Receivable, 'id' | 'ownerUid' | 'createdAt' | 'status' | 'vendorId'>;
  // This is the specific vendor for the receivable
  vendorId?: string;
  // These are the vendors for non-receivable automations
  vendorIds?: string[];
};

/**
 * Creates a new automation document in Firestore.
 * If the trigger is 'future-receivable', it also creates a receivable document in a batch.
 * @param firestore - The Firestore instance.
 * @param userId - The ID of the user creating the automation.
 * @param automationData - The data for the new automation.
 */
export async function createAutomation(
  firestore: Firestore,
  userId: string,
  automationData: AutomationData
) {
    const { receivableData, vendorId, vendorIds, ...restOfAutomationData } = automationData;

    const baseDataToSave = {
        ...restOfAutomationData,
        ownerUid: userId,
        createdAt: serverTimestamp(),
        status: 'Active',
    };

    if (automationData.triggerType === 'future-receivable' && receivableData && vendorId) {
        const batch = writeBatch(firestore);

        // 1. Create a new receivable document in the root /receivables collection
        const receivableRef = doc(collection(firestore, 'receivables'));
        const newReceivable = {
            ...receivableData,
            ownerUid: userId,
            vendorId: vendorId, // Link to the selected vendor
            status: 'Pending',
            createdAt: serverTimestamp(),
        };
        batch.set(receivableRef, newReceivable);

        // 2. Create the automation in the root /automations collection and link it to the receivable
        const automationRef = doc(collection(firestore, 'automations'));
        const automationWithReceivable = {
            ...baseDataToSave,
            receivableId: receivableRef.id,
        };
        batch.set(automationRef, automationWithReceivable);

        try {
            await batch.commit()
        } catch (serverError) {
             const permissionError = new FirestorePermissionError({
                path: `batch write to /receivables and /automations`,
                operation: 'create',
                requestResourceData: { automation: automationWithReceivable, receivable: newReceivable },
            });
            errorEmitter.emit('permission-error', permissionError);
            throw serverError; // Re-throw to be caught by the calling UI
        }

    } else {
        // Handle standard, vendor-based automations
        const automationRef = collection(firestore, 'automations');
        const dataToSave = { ...baseDataToSave, vendorIds: vendorIds };
        
        try {
            await addDoc(automationRef, dataToSave)
        } catch(serverError) {
            const permissionError = new FirestorePermissionError({
                path: automationRef.path,
                operation: 'create',
                requestResourceData: dataToSave,
            });
            errorEmitter.emit('permission-error', permissionError);
            throw serverError; // Re-throw to be caught by the calling UI
        }
    }
}


/**
 * Updates the status of an automation document.
 * @param firestore - The Firestore instance.
 * @param automationId - The ID of the automation to update.
 * @param status - The new status.
 */
export function updateAutomationStatus(
  firestore: Firestore,
  automationId: string,
  status: 'Active' | 'Paused' | 'Error'
) {
  const automationRef = doc(firestore, 'automations', automationId);
  const dataToUpdate = { status, updatedAt: serverTimestamp() };

  updateDoc(automationRef, dataToUpdate).catch(
    async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: automationRef.path,
        operation: 'update',
        requestResourceData: dataToUpdate,
      });
      errorEmitter.emit('permission-error', permissionError);
      throw serverError;
    }
  );
}

/**
 * Deletes an automation document.
 * @param firestore - The Firestore instance.
 * @param automationId - The ID of the automation to delete.
 */
export function deleteAutomation(
  firestore: Firestore,
  automationId: string
) {
  const automationRef = doc(firestore, 'automations', automationId);

  deleteDoc(automationRef).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: automationRef.path,
      operation: 'delete',
    });
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  });
}
