'use client';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useFirebase } from '../hooks/useFirebase';
import { useUser } from '../hooks/useUser';
import type { UserProfile } from '@/lib/types';


export const useUserProfile = () => {
  const { firestore } = useFirebase();
  const { user } = useUser();
  
  const { data: profile, loading, error } = useDoc<UserProfile>(
    firestore,
    'users',
    user?.uid
  );

  return { profile, loading, error };
};
