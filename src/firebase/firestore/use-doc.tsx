
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  onSnapshot,
  doc,
  type Firestore,
  type DocumentData,
  type DocumentReference,
  type FirestoreError,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';


export function useDoc<T = DocumentData>(
  ref: DocumentReference | null
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);
  
  // The path string of the reference is stable across renders, unlike the object itself.
  const path = ref?.path;

  useEffect(() => {
    // Do not proceed if the path is not yet available.
    if (!ref || !path) {
      setLoading(true); // Keep loading if the ref is not ready
      setData(null);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(
      ref,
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
        console.error(`Error fetching document at ${ref.path}:`, err);
        setError(err); // Keep the original FirestoreError
        
        // Emit a specific error for permission issues that can be caught for debugging.
        if (err.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: ref.path,
                operation: 'get',
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
        
        setData(null);
        setLoading(false);
      }
    );

    // The cleanup function will run when the component unmounts or when the path changes.
    return () => unsubscribe();
  }, [path]); // Only re-run the effect if the document path changes.

  return { data, loading, error };
}
