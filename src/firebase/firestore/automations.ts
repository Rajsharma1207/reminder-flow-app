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
  status: 'Active' | 'Paused' | 'Error';
  vendors?: string[];
  receivableData?: Omit<Receivable, 'id' | 'ownerUid' | 'createdAt' | 'status'>;
};

/**
 * Creates a new automation document in Firestore.
 * If the trigger is 'future-receivable', it also creates a receivable document in a batch.
 * @param firestore - The Firestore instance.
 * @param userId - The ID of the user creating the automation.
 * @param automationData - The data for the new automation.
 */
export function createAutomation(
  firestore: Firestore,
  userId: string,
  automationData: AutomationData
) {
    const { receivableData, ...restOfAutomationData } = automationData;

    const baseDataToSave = {
        ...restOfAutomationData,
        ownerUid: userId,
        createdAt: serverTimestamp(),
        status: 'Active',
    };

    if (automationData.triggerType === 'future-receivable' && receivableData) {
        const batch = writeBatch(firestore);

        // 1. Create a new receivable document
        const receivableRef = doc(collection(firestore, 'users', userId, 'receivables'));
        const newReceivable = {
            ...receivableData,
            ownerUid: userId,
            status: 'Pending',
            createdAt: serverTimestamp(),
        };
        batch.set(receivableRef, newReceivable);

        // 2. Create the automation and link it to the receivable
        const automationRef = doc(collection(firestore, 'users', userId, 'automations'));
        const automationWithReceivable = {
            ...baseDataToSave,
            receivableId: receivableRef.id,
        };
        batch.set(automationRef, automationWithReceivable);

        batch.commit().catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: `batch write to receivables and automations`,
                operation: 'create',
                requestResourceData: { automation: automationWithReceivable, receivable: newReceivable },
            });
            errorEmitter.emit('permission-error', permissionError);
            throw serverError;
        });

    } else {
        // Handle standard automations (for vendors)
        const automationsRef = collection(firestore, 'users', userId, 'automations');
        addDoc(automationsRef, baseDataToSave).catch(async (serverError) => {
            const permissionError = new FirestorePermissionError({
                path: automationsRef.path,
                operation: 'create',
                requestResourceData: baseDataToSave,
            });
            errorEmitter.emit('permission-error', permissionError);
            throw serverError;
        });
    }
}


/**
 * Updates the status of an automation document.
 * @param firestore - The Firestore instance.
 * @param userId - The ID of the user who owns the automation.
 * @param automationId - The ID of the automation to update.
 * @param status - The new status.
 */
export function updateAutomationStatus(
  firestore: Firestore,
  userId: string,
  automationId: string,
  status: 'Active' | 'Paused' | 'Error'
) {
  const automationRef = doc(firestore, 'users', userId, 'automations', automationId);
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
 * @param userId - The ID of the user who owns the automation.
 * @param automationId - The ID of the automation to delete.
 */
export function deleteAutomation(
  firestore: Firestore,
  userId: string,
  automationId: string
) {
  const automationRef = doc(firestore, 'users', userId, 'automations', automationId);

  deleteDoc(automationRef).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: automationRef.path,
      operation: 'delete',
    });
    errorEmitter.emit('permission-error', permissionError);
    throw serverError;
  });
}
