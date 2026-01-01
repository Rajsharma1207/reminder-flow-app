
'use client';

import { useState, useEffect } from 'react';
import {
  onSnapshot,
  type DocumentData,
  type Query,
  type FirestoreError,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

/**
 * A hook to fetch a collection from Firestore with real-time updates.
 *
 * @param q - A Firestore Query object, or null if the query cannot be constructed yet.
 */
export function useCollection<T = DocumentData>(
  q: Query | null
) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  // Memoize the query path to prevent re-subscribing on every render
  const queryPath = q ? (q as any)._query.path.segments.join('/') : null;

  useEffect(() => {
    // If the query is not ready (e.g., waiting for user ID),
    // set loading to true and data to null.
    if (!q || !queryPath) {
      setLoading(true);
      setData(null);
      return;
    }

    setLoading(true);
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false); // This is crucial. Always update loading state.
        setError(null);
      },
      (err: FirestoreError) => {
        console.error(`Error fetching collection at ${queryPath}:`, err);
        
        // Always set loading to false, even on error.
        setLoading(false);
        setData(null);
        setError(err);
        
        // Emit a specific error for permission issues that can be caught for debugging.
        if (err.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
              path: queryPath,
              operation: 'list',
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
        }
      }
    );

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [queryPath, q]); // Re-run effect only when the actual query path changes.

  return { data, loading, error };
}
