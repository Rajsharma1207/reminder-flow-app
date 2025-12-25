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
  collectionName: string,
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

    const collectionRef = collection(firestore, collectionName);
    const q: Query<DocumentData> = query(collectionRef, where('ownerUid', '==', uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        setData(docs);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firestore, collectionName, uid]);

  return { data, loading, error };
}
