
'use client';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Automation } from '@/lib/types';


type AutomationData = Omit<Automation, 'id' | 'ownerUid' | 'createdAt' | 'status'>;

/**
 * Creates a new automation template document in Firestore.
 * @param firestore - The Firestore instance.
 * @param userId - The ID of the user creating the automation.
 * @param automationData - The data for the new automation template.
 */
export function createAutomation(
  firestore: Firestore,
  userId: string,
  automationData: AutomationData
) {
    const automationRef = collection(firestore, 'automations');
    
    // Convert Date objects to ISO strings for Firestore
    const scheduleForDb = {
        ...automationData.schedule,
        startDate: automationData.schedule.startDate
            ? (automationData.schedule.startDate instanceof Date
                ? automationData.schedule.startDate.toISOString()
                : automationData.schedule.startDate)
            : new Date().toISOString(),
    };

    const dataToSave = {
        ...automationData,
        schedule: scheduleForDb,
        ownerUid: userId,
        createdAt: serverTimestamp(),
        status: 'Active',
    };
    
    addDoc(automationRef, dataToSave).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: automationRef.path,
            operation: 'create',
            requestResourceData: dataToSave,
        });
        errorEmitter.emit('permission-error', permissionError);
        throw serverError; // Re-throw to be caught by the calling UI
    });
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
  status: 'Active' | 'Archived'
) {
  const automationRef = doc(firestore, 'automations', automationId);
  const dataToUpdate = { status };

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
