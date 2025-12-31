
'use client';
import { useUser } from '@/firebase';
import { UserProfileMenu } from './UserProfileMenu';
import { Skeleton } from '../ui/skeleton';

export function UserProfileButton() {
  const { loading } = useUser();

  if (loading) {
    return (
      <div className="flex items-center gap-2 p-2">
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-8 w-8 rounded-md" />
      </div>
    );
  }

  return <UserProfileMenu triggerType="desktop" />;
}
