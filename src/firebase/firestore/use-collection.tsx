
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
 * @param path - The path to the collection. If undefined or invalid, the hook will wait.
 * @param q - An optional Firestore Query object. If not provided, a default query for the entire collection is used.
 */
export function useCollection<T = DocumentData>(
  firestore: Firestore,
  path?: string, 
  q?: Query<DocumentData> | null,
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  const memoizedQuery = useMemo(() => {
    // If the path is not a valid string (e.g., undefined or contains 'undefined'), we cannot create a query.
    if (typeof path !== 'string' || path.includes('undefined')) {
      return null;
    }
    // If a custom query `q` is provided, use it. Otherwise, create a default one.
    if (q) return q;
    return firestoreQuery(collection(firestore, path));
  }, [firestore, path, q]);


  useEffect(() => {
    // If the query couldn't be created (because the path is invalid),
    // we set loading to true and wait. The component will show a loading state.
    if (!memoizedQuery) {
      setLoading(true);
      setData(null);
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
        console.error(`Error fetching collection at ${path}:`, err);
        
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
  }, [memoizedQuery, path]);

  return { data, loading, error };
}
