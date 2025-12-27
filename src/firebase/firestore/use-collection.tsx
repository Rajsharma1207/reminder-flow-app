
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
 * @param uid - Optional user ID. The hook will wait until this is not undefined.
 * @param q - An optional Firestore Query object. If not provided, a default query for the entire collection is used.
 */
export function useCollection<T = DocumentData>(
  firestore: Firestore,
  path?: string, 
  uid?: string | null,
  q?: Query<DocumentData> | null,
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);
  
  const isReadyToFetch = useMemo(() => {
    // If a uid is provided, we must wait for it to be a valid string.
    if (uid !== undefined && !uid) return false;
    // Path must be a valid string and not contain 'undefined'.
    if (typeof path !== 'string' || path.includes('undefined')) {
        return false;
    }
    return true;
  }, [path, uid]);


  useEffect(() => {
    // If we're not ready to fetch, ensure we are in a loading state and do nothing.
    if (!isReadyToFetch || !path) {
      setLoading(true);
      setData(null);
      return;
    }

    const finalQuery = q || firestoreQuery(collection(firestore, path));

    setLoading(true);
    const unsubscribe = onSnapshot(
      finalQuery,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
      },
      (err: FirestoreError) => {
        console.error(`Error fetching collection at ${path}:`, err);
        
        const permissionError = new FirestorePermissionError({
          path: path,
          operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);

        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore, path, q, isReadyToFetch]);

  return { data, loading, error };
}
