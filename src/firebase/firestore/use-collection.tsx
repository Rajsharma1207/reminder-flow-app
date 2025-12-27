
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

  const memoizedQuery = useMemo(() => {
    // A path must be a valid string to proceed.
    if (typeof path !== 'string' || path.includes('undefined')) {
      return null;
    }
    if (q) return q;
    return firestoreQuery(collection(firestore, path));
  }, [firestore, path, q]);


  useEffect(() => {
    // If the query isn't ready (because the path is invalid),
    // we keep loading and do nothing.
    if (!memoizedQuery) {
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
          path: (memoizedQuery as any)._path?.toString() ?? path ?? 'unknown path',
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);

        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [memoizedQuery, path, hookId, uid]); // Added uid to dependency array

  return { data, loading, error };
}
