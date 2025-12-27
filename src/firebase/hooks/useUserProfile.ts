
'use client';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useFirebase } from '../hooks/useFirebase';
import { useUser } from '../hooks/useUser';
import type { UserProfile } from '@/lib/types';


export const useUserProfile = () => {
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  
  const { data: profile, loading: profileLoading, error } = useDoc<UserProfile>(
    firestore,
    user?.uid ? 'users' : undefined, // Only provide path if UID exists
    user?.uid
  );

  return { profile, loading: userLoading || profileLoading, error };
};
