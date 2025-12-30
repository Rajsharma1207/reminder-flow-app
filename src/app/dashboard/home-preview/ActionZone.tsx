
'use client';

import { Button } from '@/components/ui/button';
import { Plus, ArrowDown, Send } from 'lucide-react';

export function ActionZone() {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Button
        variant="outline"
        className="h-20 flex-col gap-1 bg-background shadow-sm"
      >
        <Plus className="h-6 w-6 text-primary" />
        <span className="text-xs font-semibold">Add Invoice</span>
      </Button>
      <Button
        variant="outline"
        className="h-20 flex-col gap-1 bg-background shadow-sm"
      >
        <ArrowDown className="h-6 w-6 text-green-500" />
        <span className="text-xs font-semibold">Record Payment</span>
      </Button>
      <Button
        variant="outline"
        className="h-20 flex-col gap-1 bg-background shadow-sm"
      >
        <Send className="h-5 w-5 text-accent" />
        <span className="text-xs font-semibold">Send Reminder</span>
      </Button>
    </div>
  );
}
