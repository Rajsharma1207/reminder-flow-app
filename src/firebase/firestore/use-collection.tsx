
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
 * @param path - The path to the collection.
 * @param uid - The user's UID to ensure data is fetched only for the logged-in user. If not provided, the hook will not fetch data.
 * @param q - An optional Firestore Query object. If not provided, a default query for the entire collection is used.
 * @param hookId - A unique ID for this hook instance to manage listeners.
 * @returns An object containing the collection data, loading state, and any errors.
 */
export function useCollection<T = DocumentData>(
  firestore: Firestore,
  path: string,
  uid?: string | null,
  q?: Query<DocumentData> | null,
  hookId?: string // Unique identifier for the hook instance
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  // Memoize the query to prevent re-renders unless the path or query itself changes.
  const memoizedQuery = useMemo(() => {
    if (!uid || !path) return null;
    // If a custom query is passed, use it.
    if (q) return q;
    // Otherwise, create a default query for the given path.
    return firestoreQuery(collection(firestore, path));
  }, [firestore, path, uid, q]);


  useEffect(() => {
    // If the query is not ready (e.g., waiting for user), don't do anything.
    if (!memoizedQuery) {
      // It's crucial to set loading to false when the query isn't ready.
      // This prevents the UI from showing a loading state indefinitely
      // while authentication is still in progress.
      setLoading(false);
      return;
    }

    setLoading(true); // Start loading when query is valid.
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
  }, [memoizedQuery, path, hookId]); // dependency array includes memoized query

  return { data, loading, error };
}
