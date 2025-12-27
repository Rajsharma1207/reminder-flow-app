'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  onSnapshot,
  doc,
  type Firestore,
  type DocumentData,
  type DocumentReference,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


export function useDoc<T = DocumentData>(
  firestore: Firestore,
  path?: string,
  docId?: string
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  const docRef = useMemo(() => {
      // Critical Guard: Ensure all parts of the path are valid strings.
      if (!firestore || typeof path !== 'string' || typeof docId !== 'string' || path.includes('undefined')) {
        return null;
      }
      return doc(firestore, path, docId);
  }, [firestore, path, docId]);

  useEffect(() => {
    // Do not proceed if the docRef could not be constructed.
    if (!docRef) {
      setLoading(true);
      setData(null);
      return;
    }

    setLoading(true); // Start loading only when we have a valid ref
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() } as T);
        } else {
          // The document does not exist.
          setData(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching document at ${docRef.path}:`, err);
        const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'get',
        });
        errorEmitter.emit('permission-error', permissionError);
        setError(err);
        setData(null);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [docRef]);

  return { data, loading, error };
}
