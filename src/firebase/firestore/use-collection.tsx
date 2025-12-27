
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  onSnapshot,
  collection,
  query,
  type Firestore,
  type DocumentData,
  type Query,
  type FirestoreError,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * A hook to fetch a collection from Firestore with real-time updates.
 *
 * @param firestore - The Firestore instance.
 * @param path - The path to the collection as a string.
 * @param queryConstraints - Optional array of Firestore query constraints.
 */
export function useCollection<T = DocumentData>(
  firestore?: Firestore,
  path?: string | null,
  ...queryConstraints: any[]
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    // Do not proceed if firestore or path are not available or invalid.
    // This prevents crashes during initial render or when dependencies are not ready.
    if (!firestore || !path || path.includes('undefined')) {
      setLoading(true);
      setData(null);
      return;
    }

    setLoading(true);
    const collectionRef = collection(firestore, path);
    const q = query(collectionRef, ...queryConstraints.filter(Boolean));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
        setError(null);
      },
      (err: FirestoreError) => {
        console.error(`Error fetching collection at ${path}:`, err);
        
        const permissionError = new FirestorePermissionError({
          path: path,
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);

        setError(err);
        setData(null);
        setLoading(false);
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [firestore, path, ...queryConstraints]); // Re-run effect if firestore or path changes

  return { data, loading, error };
}
