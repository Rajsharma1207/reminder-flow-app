'use client';
import { useUser } from '@/firebase';
import { UserProfileMenu } from './UserProfileMenu';
import { Skeleton } from '../ui/skeleton';

export function UserProfileButton() {
  const { loading } = useUser();

  if (loading) {
    return (
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2 mt-1" />
        </div>
      </div>
    );
  }

  return <UserProfileMenu triggerType="desktop" />;
}
