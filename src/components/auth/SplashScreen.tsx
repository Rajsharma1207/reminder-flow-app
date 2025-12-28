
'use client';

import { AppIcon } from '../icons/AppIcon';

// This is a purely presentational component for the splash screen UI.
// It is displayed by the root `page.tsx` while authentication checks are performed.
export function SplashScreen() {
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-gradient-to-br from-[#0B1220] to-[#0E1A2F] text-white">
      <div className="flex animate-fade-in-scale flex-col items-center gap-4">
        <AppIcon className="h-16 w-16 text-primary" />
        <h1 className="text-5xl font-headline font-bold">ReminderFlow</h1>
        <p className="text-lg text-white/60">Smart reminders. Better cash flow.</p>
      </div>
      <div className="absolute bottom-12 h-1 w-24 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-full animate-progress-bar rounded-full bg-primary"></div>
      </div>
    </div>
  );
}
