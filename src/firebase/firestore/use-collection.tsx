'use client';

import { useState, useEffect } from 'react';
import {
  onSnapshot,
  collection,
  query,
  where,
  type Firestore,
  type DocumentData,
  type Query,
} from 'firebase/firestore';

export function useCollection<T = DocumentData>(
  firestore: Firestore,
  path: string,
  uid?: string | null
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      return;
    }

    // The path is now the full path to the collection, e.g. `users/${uid}/automations`
    const collectionRef = collection(firestore, path);
    
    // The query is now just the collection ref, as the path already includes the user ID.
    // If you needed to filter further, you would add where() clauses here.
    const q: Query<DocumentData> = collectionRef;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching collection at ${path}:`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore, path, uid]);

  return { data, loading, error };
}
