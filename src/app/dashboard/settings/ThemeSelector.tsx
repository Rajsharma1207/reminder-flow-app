
'use client';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const themes = [
  { name: 'Default', class: 'default', colors: ['#000000', '#FFFFFF', '#9CA3AF', '#F3F4F6'] },
  { name: 'Ocean', class: 'theme-ocean', colors: ['#2B3A4A', '#EAEFF3', '#6B7E94', '#4A627A'] },
  { name: 'Forest', class: 'theme-forest', colors: ['#2E4233', '#F0F3F0', '#7A8C7F', '#57755C'] },
  { name: 'Sunset', class: 'theme-sunset', colors: ['#5C3D2E', '#FDF8F5', '#A58E80', '#E57C3E'] },
  { name: 'Matrix', class: 'theme-matrix', colors: ['#0D1A13', '#7DF9AB', '#2F5C41', '#3DCC79'] },
  { name: 'Elegant Luxury', class: 'theme-elegant-luxury', colors: ['#7D6D63', '#FAF8F7', '#D3C4B5', '#A98870'] },
];

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null; // or a skeleton loader
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {themes.map((item) => (
        <button
          key={item.name}
          onClick={() => setTheme(item.class === 'default' ? 'system' : item.class)}
          className={cn(
            'p-2 rounded-lg border-2 transition-all',
            (theme === item.class || (item.class === 'default' && (theme === 'light' || theme === 'dark' || theme === 'system')))
              ? 'border-primary'
              : 'border-transparent hover:border-primary/50'
          )}
        >
          <div className="p-2 rounded-md bg-background">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-foreground">{item.name}</span>
              {(theme === item.class || (item.class === 'default' && (theme === 'light' || theme === 'dark' || theme === 'system'))) && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </div>
            <div className="flex items-center gap-1">
              {item.colors.map((color) => (
                <div
                  key={color}
                  className="h-5 w-full rounded"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
