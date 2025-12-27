
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  onSnapshot,
  collection,
  query as firestoreQuery,
  orderBy,
  where,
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
 * @param path - The path to the collection. If undefined, the hook will wait.
 * @param uid - Optional. If provided, the hook will wait for it before fetching if it's null.
 * @param q - An optional Firestore Query object. If not provided, a default query for the entire collection is used.
 * @param hookId - A unique ID for this hook instance to manage listeners.
 * @returns An object containing the collection data, loading state, and any errors.
 */
export function useCollection<T = DocumentData>(
  firestore: Firestore,
  path?: string, // Allow path to be undefined
  uid?: string | null,
  q?: Query<DocumentData> | null,
  hookId?: string // Unique identifier for the hook instance
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  const isReadyToFetch = useMemo(() => {
    // 1. The path must be defined.
    if (!path) {
        return false;
    }
    // 2. If a uid is explicitly passed as a dependency, wait for it to be non-null.
    if (uid !== undefined && uid === null) {
        return false;
    }
    // 3. The path string itself cannot contain 'undefined', which indicates it's still being constructed.
    if (path.includes('undefined')) {
        return false;
    }
    
    return true;
  }, [path, uid]);

  // Memoize the query to prevent re-renders unless the path or query itself changes.
  const memoizedQuery = useMemo(() => {
    if (!isReadyToFetch || !path) return null;
    if (q) return q;
    return firestoreQuery(collection(firestore, path));
  }, [firestore, path, q, isReadyToFetch]);


  useEffect(() => {
    if (!memoizedQuery) {
      // If we aren't ready to fetch, ensure loading state is true and wait.
      setLoading(true);
      return;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      memoizedQuery,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
      },
      (err: FirestoreError) => {
        console.error(`Error fetching collection at ${path} (Hook ID: ${hookId}):`, err);
        
        const permissionError = new FirestorePermissionError({
          path: (memoizedQuery as any)._path?.toString() ?? path,
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);

        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [memoizedQuery, path, hookId]);

  return { data, loading: !isReadyToFetch || loading, error };
}
