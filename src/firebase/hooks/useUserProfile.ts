
'use client';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useFirebase } from '../hooks/useFirebase';
import { useUser } from '../hooks/useUser';
import type { UserProfile } from '@/lib/types';
import { doc } from 'firebase/firestore';
import { useMemo } from 'react';


export const useUserProfile = () => {
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  
  const userProfileRef = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);

  const { data: profile, loading: profileLoading, error } = useDoc<UserProfile>(userProfileRef);

  return { profile, loading: userLoading || profileLoading, error };
};
