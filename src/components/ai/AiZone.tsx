
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bot, Loader2, Sparkles } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { reminderAi, type ReminderAiOutput } from '@/ai/flows/reminder-ai';
import { useToast } from '@/hooks/use-toast';

export function AiZone() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ReminderAiOutput | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const handleProcess = async () => {
    if (!input) return;
    setIsLoading(true);
    setResult(null);

    try {
      const response = await reminderAi({ userInput: input });
      setResult(response);

      if (response.action === 'need_clarification') {
        // The AI needs more info, so we can display its question.
        // For now, we'll just log it and show the JSON.
        console.log('Clarification needed:', response.clarification_question);
      } else {
        toast({
          title: `Action Recognized: ${response.action.replace(/_/g, ' ')}`,
          description: "This action is now ready to be processed by the application.",
        });
        // Here you would typically close the dialog and pass the action to a handler.
        // For this preview, we'll leave it open to show the result.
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
            Your smart assistant for accounting and reminders.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
            <div className="p-4 bg-muted/50 rounded-lg">
                <p className="font-medium">Hi 👋 I’m ReminderFlow. How can I help you today?</p>
                <p className="text-sm text-muted-foreground mt-2">You can say things like:</p>
                <ul className="text-sm text-muted-foreground list-disc pl-5 mt-1">
                    <li>“Record a payment of 5000 from Rohan”</li>
                    <li>“Create a reminder for Maya for tomorrow”</li>
                </ul>
            </div>
            <div className="flex w-full items-center space-x-2">
                <Input
                    type="text"
                    placeholder="e.g., 'Received 5000 from Rohan...'"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleProcess()}
                    disabled={isLoading}
                    autoFocus
                />
                <Button onClick={handleProcess} disabled={isLoading} size="icon">
                    {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                    <Bot className="h-4 w-4" />
                    )}
                    <span className="sr-only">Process</span>
                </Button>
            </div>
            {result && (
                <div className="rounded-md border bg-muted/50 p-4 text-xs mt-4">
                     <h4 className="font-semibold mb-2">AI Response (JSON)</h4>
                    <pre className="whitespace-pre-wrap font-mono">
                        {JSON.stringify(result, null, 2)}
                    </pre>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
