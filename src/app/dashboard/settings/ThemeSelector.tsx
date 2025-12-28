
'use client';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Sun, Moon, Monitor } from 'lucide-react';

export function ThemeSelector() {
  const { setTheme } = useTheme();

  return (
    <div className="flex items-center gap-2 rounded-lg border p-2">
      <Button variant="ghost" size="sm" className="flex-1" onClick={() => setTheme('light')}>
        <Sun className="mr-2 h-4 w-4" /> Light
      </Button>
      <Button variant="ghost" size="sm" className="flex-1" onClick={() => setTheme('dark')}>
        <Moon className="mr-2 h-4 w-4" /> Dark
      </Button>
      <Button variant="ghost" size="sm" className="flex-1" onClick={() => setTheme('system')}>
        <Monitor className="mr-2 h-4 w-4" /> System
      </Button>
    </div>
  );
}
