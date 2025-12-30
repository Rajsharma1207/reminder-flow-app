
'use client';
import { useUser } from '@/firebase';
import { format } from 'date-fns';

export function GreetingHeader() {
  const { user } = useUser();
  const today = new Date();

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="text-left">
      <h1 className="text-2xl font-bold font-headline tracking-tight">
        {getGreeting()}, {user?.displayName?.split(' ')[0] || 'there'}!
      </h1>
      <p className="text-muted-foreground">
        {format(today, 'MMMM d, yyyy')} &bull; Here’s your money status for
        today.
      </p>
    </div>
  );
}
