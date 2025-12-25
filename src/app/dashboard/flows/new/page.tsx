
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Bot, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { flowBuilderChannels, flowBuilderTriggers } from '@/lib/placeholder-data';
import { suggestOptimalReminderTime, type SuggestOptimalReminderTimeOutput } from '@/ai/flows/suggest-optimal-reminder-time';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser } from '@/firebase';
import { createAutomation } from '@/firebase/firestore/automations';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Automation } from '@/lib/types';


export default function NewAutomationPage() {
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    const [name, setName] = useState('');
    const [triggerType, setTriggerType] = useState<Automation['triggerType']>('due-date');
    const [reminderTiming, setReminderTiming] = useState<Automation['triggerConfig']['reminderTiming']>('1-day-before');
    const [channel, setChannel] = useState<Automation['channel']>('Email');
    const [message, setMessage] = useState('Hi {{vendor_name}}, this is a friendly reminder that your payment of {{amount}} is due on {{due_date}}.');
    const [isLoading, setIsLoading] = useState(false);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }
        if (!name || !triggerType || !reminderTiming || !channel || !message) {
            toast({ title: 'Please fill out all fields.', variant: 'destructive' });
            return;
        }
        
        setIsLoading(true);

        const automationData = {
            name,
            triggerType,
            triggerConfig: { reminderTiming },
            channel,
            message,
        };

        try {
            await createAutomation(firestore, user.uid, automationData);
            toast({
                title: 'Template Created!',
                description: `The "${name}" automation template has been successfully created.`,
            });
            router.push('/dashboard/flows');
        } catch (error) {
            console.error("Failed to create automation template:", error);
            toast({
                title: 'Error',
                description: 'Failed to create the template. Please try again.',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col w-full pb-24 max-w-2xl mx-auto">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/flows"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Automations</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Create New Template</h1>
                <p className="text-muted-foreground">Create a reusable template for your payment reminders.</p>
            </header>

            <main>
                <form onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Automation Template</CardTitle>
                            <CardDescription>
                                This template defines when and how reminders are sent. You can attach it to receivables later.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="automation-name">Template Name</Label>
                                <Input
                                    id="automation-name"
                                    placeholder="e.g., 'Friendly Reminder' or 'Final Notice'"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>Trigger</Label>
                                     <Select value={triggerType} onValueChange={(v) => setTriggerType(v as any)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select trigger" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {flowBuilderTriggers.map(trigger => (
                                                <SelectItem key={trigger.id} value={trigger.id}>{trigger.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Reminder Timing</Label>
                                    <Select value={reminderTiming} onValueChange={(v) => setReminderTiming(v as any)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select reminder timing" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="same-day">Same Day as Due Date</SelectItem>
                                            <SelectItem value="1-day-before">1 Day Before Due Date</SelectItem>
                                            <SelectItem value="2-days-before">2 Days Before Due Date</SelectItem>
                                            <SelectItem value="custom" disabled>Custom (coming soon)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                             </div>

                             <div className="space-y-2">
                                <Label>Channel</Label>
                                <Select value={channel} onValueChange={(v) => setChannel(v as any)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a channel" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {flowBuilderChannels.map(c => (
                                            <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>

                             <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="message">Message</Label>
                                    <Button type="button" variant="outline" size="sm" disabled>
                                        <Bot className="mr-2 h-4 w-4" /> Ask AI
                                    </Button>
                                </div>
                                <Textarea
                                    id="message"
                                    placeholder="Write your reminder message here..."
                                    rows={6}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                />
                                <p className="text-sm text-muted-foreground">
                                    Use variables like {"{{vendor_name}}"}, {"{{amount}}"}, and {"{{due_date}}"} for personalization.
                                </p>
                             </div>

                        </CardContent>
                    </Card>
                     <div className="mt-8 flex justify-end">
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : 'Save Template'}
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );
}
