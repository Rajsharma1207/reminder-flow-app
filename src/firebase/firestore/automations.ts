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

// This corresponds to the Automation entity in docs/backend.json
type AutomationData = {
  name: string;
  trigger: string;
  channel: string;
  message: string;
  status: 'Active' | 'Paused' | 'Error';
  ownerUid: string;
  vendors?: string[];
};

/**
 * Creates a new automation document in Firestore.
 * @param firestore - The Firestore instance.
 * @param userId - The ID of the user creating the automation.
 * @param automationData - The data for the new automation.
 */
export function createAutomation(
  firestore: Firestore,
  userId: string,
  automationData: Omit<AutomationData, 'ownerUid'> & { vendors?: string[] }
) {
  const automationsRef = collection(firestore, 'users', userId, 'automations');
  const dataToSave = {
    ...automationData,
    ownerUid: userId,
    createdAt: serverTimestamp(),
  };

  addDoc(automationsRef, dataToSave).catch(async (serverError) => {
    const permissionError = new FirestorePermissionError({
      path: automationsRef.path,
      operation: 'create',
      requestResourceData: dataToSave,
    });
    errorEmitter.emit('permission-error', permissionError);
    // Also re-throw the original error if you want to handle it further up the chain
    throw serverError;
  });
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
