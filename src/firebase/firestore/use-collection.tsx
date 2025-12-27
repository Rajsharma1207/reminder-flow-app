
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
 * @param pathOrQuery - The path to the collection as a string, or a full Firestore Query object.
 */
export function useCollection<T = DocumentData>(
  firestore: Firestore,
  pathOrQuery?: string | Query<DocumentData> | null
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  const finalQuery = useMemo(() => {
    // Safety Check: Ensure firestore and a valid path exist before creating a query.
    if (!firestore || !pathOrQuery || (typeof pathOrQuery === 'string' && pathOrQuery.includes('undefined'))) {
      return null;
    }

    if (typeof pathOrQuery === 'string') {
      return query(collection(firestore, pathOrQuery));
    }
    return pathOrQuery;
  }, [firestore, pathOrQuery]);


  useEffect(() => {
    // Critical Guard: Do not proceed if the firestore instance is not ready
    // or if the query could not be constructed.
    if (!firestore || !finalQuery) {
      setLoading(true);
      setData(null);
      return;
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      finalQuery,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
        setError(null);
      },
      (err: FirestoreError) => {
        const path = (finalQuery as any)._query?.path?.segments.join('/') || 'unknown path';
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

    return () => unsubscribe();
  }, [firestore, finalQuery]);

  return { data, loading, error };
}
