
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export function AiZone() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50"
        >
          <Sparkles className="h-7 w-7" />
          <span className="sr-only">Open Reminder AI</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
             <Sparkles className="h-5 w-5 text-primary" />
            Reminder AI
          </DialogTitle>
          <DialogDescription>
            The app is currently undergoing maintenance.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg text-center">
                <p className="text-2xl mb-2">👋</p>
                <p className="font-medium">ReminderFlow is currently under maintenance while we fix some issues.</p>
                <p className="text-sm text-muted-foreground mt-2">Your data is safe. Please check back soon.</p>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
