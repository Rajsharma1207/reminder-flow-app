
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bot, Loader2, Sparkles, Wand } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { reminderAi, type ReminderAiOutput } from '@/ai/flows/reminder-ai';
import { useToast } from '@/hooks/use-toast';

export function AiZone() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ReminderAiOutput | null>(null);
  const { toast } = useToast();

  const handleProcess = async () => {
    if (!input) return;
    setIsLoading(true);
    setResult(null);

    try {
      const response = await reminderAi({ userInput: input });
      setResult(response);

      if (response.action !== 'need_clarification') {
        toast({
          title: `Action Recognized: ${response.action.replace(/_/g, ' ')}`,
          description: "This action would now be processed by the application.",
        });
      }

    } catch (e) {
      console.error(e);
      toast({
        title: 'AI Error',
        description: 'Could not process the command. Please check your API key.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="shadow-sm">
        <CardHeader>
            <div className="flex items-center gap-3">
                <Sparkles className="h-6 w-6 text-primary" />
                <div>
                    <CardTitle className="text-base font-semibold">Reminder AI</CardTitle>
                    <CardDescription>Your smart accounting assistant</CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="flex w-full items-center space-x-2">
                <Input
                    type="text"
                    placeholder="e.g., 'Received 5000 from Rohan via UPI'"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleProcess()}
                    disabled={isLoading}
                />
                <Button onClick={handleProcess} disabled={isLoading}>
                    {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                    <Wand className="h-4 w-4" />
                    )}
                    <span className="sr-only">Process</span>
                </Button>
            </div>
            {result && (
                <div className="rounded-md border bg-muted/50 p-4 text-xs">
                    <pre className="whitespace-pre-wrap font-mono">
                        {JSON.stringify(result, null, 2)}
                    </pre>
                </div>
            )}
        </CardContent>
    </Card>
  );
}
