
'use client';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Bot, Calendar as CalendarIcon, Loader2, Info, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useUser, useCollection } from '@/firebase';
import { createAutomation } from '@/firebase/firestore/automations';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Automation, Schedule, Receivable } from '@/lib/types';
import { cn } from '@/lib/utils';
import { format, isPast, parseISO } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { generateReminderMessage } from '@/ai/flows/generate-reminder-message';
import { VendorSelector } from '@/components/vendors/VendorSelector';
import { useVendor } from '@/contexts/VendorContext';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { query, where, collection } from 'firebase/firestore';

const flowBuilderChannels = [
    { id: 'Email', name: 'Email' },
    { id: 'SMS', name: 'SMS' },
    { id: 'WhatsApp', name: 'WhatsApp' },
];

const daysOfWeek: {id: Schedule['days'][number], name: string, longName: string}[] = [
    { id: 'SUN', name: 'S', longName: 'Sunday' },
    { id: 'MON', name: 'M', longName: 'Monday' },
    { id: 'TUE', name: 'T', longName: 'Tuesday' },
    { id: 'WED', name: 'W', longName: 'Wednesday' },
    { id: 'THU', name: 'T', longName: 'Thursday' },
    { id: 'FRI', name: 'F', longName: 'Friday' },
    { id: 'SAT', name: 'S', longName: 'Saturday' },
];

function AiMessageGenerator({ onMessageGenerated, isAiEnabled }: { onMessageGenerated: (message: string) => void; isAiEnabled: boolean; }) {
    const [objective, setObjective] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const { toast } = useToast();

    const handleGenerate = async () => {
        if (!objective) {
            toast({ title: 'Please enter an objective.', variant: 'destructive' });
            return;
        }
        setIsLoading(true);
        try {
            const result = await generateReminderMessage({ objective });
            if (result.message) {
                onMessageGenerated(result.message);
                toast({ title: 'Message Generated!', description: 'The AI has created a new message for you.' });
                setIsOpen(false);
            } else {
                 toast({ title: 'Generation failed', description: 'The AI could not generate a message. Please try again.', variant: 'destructive' });
            }
        } catch (error) {
            console.error("AI message generation failed:", error);
            toast({ title: 'Error', description: 'Could not connect to the AI service.', variant: 'destructive' });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm" disabled={!isAiEnabled}>
                    <Bot className="mr-2 h-4 w-4" /> Ask AI
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Generate Message with AI</DialogTitle>
                    <DialogDescription>Describe the kind of reminder you want to send, and the AI will write it for you.</DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="ai-objective">Objective</Label>
                        <Input 
                            id="ai-objective"
                            placeholder="e.g., A friendly first reminder"
                            value={objective}
                            onChange={(e) => setObjective(e.target.value)}
                        />
                    </div>
                     <Button onClick={handleGenerate} disabled={isLoading} className="w-full">
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Generate Message
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}

function VendorSummary({ vendorId }: { vendorId: string }) {
    const { firestore } = useFirebase();
    const { user } = useUser();

    const receivablesQuery = useMemo(() => {
        if (!firestore || !user || !vendorId) return null;
        return query(
            collection(firestore, 'receivables'),
            where('ownerUid', '==', user.uid),
            where('vendorId', '==', vendorId),
            where('type', '==', 'RECEIVABLE')
        );
    }, [firestore, user, vendorId]);

    const { data: receivables, loading } = useCollection<Receivable>(receivablesQuery);

    const summary = useMemo(() => {
        if (!receivables) return { outstanding: 0, overdue: 0, activeInvoices: 0 };
        
        const now = new Date();
        const activeReceivables = receivables.filter(r => r.status !== 'Received' && r.status !== 'Paid');
        
        const outstanding = activeReceivables.reduce((sum, r) => sum + (r.remainingAmount || 0), 0);
        
        const overdue = activeReceivables
            .filter(r => isPast(parseISO(r.dueDate)))
            .reduce((sum, r) => sum + (r.remainingAmount || 0), 0);

        return {
            outstanding,
            overdue,
            activeInvoices: activeReceivables.length
        };

    }, [receivables]);

    if (loading) {
        return (
            <Card className="bg-muted/50 p-4 mt-4">
                <CardHeader className="p-0 mb-4">
                    <CardTitle className="text-base">Vendor Summary (Fetching...)</CardTitle>
                </CardHeader>
                <CardContent className="p-0 grid grid-cols-3 gap-4 text-center">
                   {[...Array(3)].map((_, i) => <div key={i} className="space-y-1"><Loader2 className="h-4 w-4 mx-auto animate-spin" /><p className="text-xs text-muted-foreground">Loading</p></div>)}
                </CardContent>
            </Card>
        )
    }

    if (!receivables || receivables.length === 0) {
        return null; // Don't show summary if there are no receivables
    }

    return (
        <Card className="bg-muted/50 p-4 mt-4">
            <CardHeader className="p-0 mb-4">
                <CardTitle className="text-base">Vendor Summary (Auto-fetched)</CardTitle>
            </CardHeader>
            <CardContent className="p-0 grid grid-cols-3 gap-4 text-center">
                <div>
                    <p className="font-bold text-lg">${summary.outstanding.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Outstanding Amount</p>
                </div>
                <div>
                    <p className="font-bold text-lg text-destructive">${summary.overdue.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Overdue Amount</p>
                </div>
                 <div>
                    <p className="font-bold text-lg">{summary.activeInvoices}</p>
                    <p className="text-xs text-muted-foreground">Active Invoices</p>
                </div>
            </CardContent>
        </Card>
    );
}

export default function NewAutomationPage() {
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { vendors, loading: vendorsLoading } = useVendor();
    const { toast } = useToast();
    
    const [isAiEnabled, setIsAiEnabled] = useState(false);
    const [name, setName] = useState('');
    const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
    const [channels, setChannels] = useState<Automation['channels']>(['Email']);
    const [message, setMessage] = useState('Hi {{vendor_name}}, this is a friendly reminder that your outstanding balance of {{outstanding_amount}} is due on {{due_date}}.');
    const [isLoading, setIsLoading] = useState(false);

    // Scheduler State
    const [schedule, setSchedule] = useState<Schedule>({
        startDate: new Date(),
        time: '10:00',
        repeat: 'ONCE',
        days: [],
        monthOption: 'specific_date',
        monthDay: 1
    });

    useEffect(() => {
        const geminiKeyExists = process.env.NEXT_PUBLIC_GEMINI_API_KEY_EXISTS === 'true';
        setIsAiEnabled(geminiKeyExists);
    }, []);

    const handleScheduleChange = <K extends keyof Schedule>(key: K, value: Schedule[K]) => {
        setSchedule(prev => ({ ...prev, [key]: value }));
    };

    const scheduleSummary = useMemo(() => {
        if (!schedule.repeat || schedule.repeat === 'ONCE') {
            return 'This is a one-time reminder.';
        }
        if (!schedule.time) {
            return 'Please select a time for recurring reminders.';
        }

        let summary = `This reminder will run `;
        switch (schedule.repeat) {
            case 'DAILY':
                summary += `daily at ${schedule.time}.`;
                break;
            case 'WEEKLY':
                if (schedule.days.length === 0) return 'Please select at least one day for weekly repeats.';
                 const sortedDays = schedule.days
                    .map(dayId => daysOfWeek.find(d => d.id === dayId))
                    .filter(Boolean)
                    .sort((a, b) => daysOfWeek.findIndex(d => d.id === a!.id) - daysOfWeek.findIndex(d => d.id === b!.id))
                    .map(d => d!.longName);

                const dayNames = new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' }).format(sortedDays);

                summary += `every ${dayNames} at ${schedule.time}.`;
                break;
            case 'MONTHLY':
                if (schedule.monthOption === 'specific_date') {
                    summary += `on the ${schedule.monthDay} of every month at ${schedule.time}.`;
                } else {
                    summary += `on the last day of every month at ${schedule.time}.`;
                }
                break;
            default:
                summary = 'Configure the schedule to see a summary.';
        }
        return summary;
    }, [schedule]);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }
        if (!name || channels.length === 0 || !message) {
            toast({ title: 'Please fill out all fields.', variant: 'destructive' });
            return;
        }
        if (schedule.repeat !== 'ONCE' && !schedule.time) {
            toast({ title: 'Please select a time for recurring reminders.', variant: 'destructive' });
            return;
        }
         if (schedule.repeat === 'WEEKLY' && schedule.days.length === 0) {
            toast({ title: 'Please select days for weekly reminders.', variant: 'destructive' });
            return;
        }

        setIsLoading(true);

        const automationData: Omit<Automation, 'id'|'ownerUid'|'createdAt'|'status'> = {
            name,
            triggerType: 'SCHEDULED',
            vendors: selectedVendorIds,
            schedule: {
                startDate: schedule.startDate,
                time: schedule.time,
                repeat: schedule.repeat,
                ...(schedule.repeat === 'WEEKLY' && { days: schedule.days }),
                ...(schedule.repeat === 'MONTHLY' && { monthOption: schedule.monthOption, monthDay: schedule.monthDay }),
            },
            channels,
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
    
    const handleChannelChange = (channelId: string) => {
        setChannels(prev => 
            prev.includes(channelId as any) 
                ? prev.filter(c => c !== channelId) 
                : [...prev, channelId as any]
        );
    }
    
    const handleSelectVendor = (vendorId: string) => {
        // This is a simplified UI for multiple vendors. 
        // A multi-select component would be better for a future iteration.
        setSelectedVendorIds(prev => 
            prev.includes(vendorId) 
                ? prev.filter(id => id !== vendorId)
                : [...prev, vendorId]
        );
    }

    return (
        <div className="flex flex-col w-full pb-24 max-w-2xl mx-auto">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/flows"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Templates</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Create New Template</h1>
                <p className="text-muted-foreground">Create a reusable template for your payment reminders.</p>
            </header>

            <main>
                <form onSubmit={handleSubmit} className='space-y-8'>
                    <Card>
                        <CardHeader>
                            <CardTitle>Template Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="automation-name">Template Name</Label>
                                <Input
                                    id="automation-name"
                                    placeholder="e.g., 'Monthly Invoice Reminder' or 'Weekly Follow-up'"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="vendor">Assign Vendors (Optional)</Label>
                                <p className="text-sm text-muted-foreground">
                                    Select vendors to see a preview of their outstanding balance. Leave blank to make the template available for all.
                                </p>
                                <VendorSelector
                                    vendors={vendors}
                                    selectedVendorId={selectedVendorIds[0] || ''}
                                    onSelectVendor={handleSelectVendor}
                                    loading={vendorsLoading}
                                />
                                 {selectedVendorIds.length > 0 && (
                                    <div className="pt-2">
                                        <div className="flex flex-wrap gap-2 pt-2">
                                            {selectedVendorIds.map(id => {
                                                const vendor = vendors?.find(v => v.id === id);
                                                return vendor ? (
                                                    <Badge key={id} variant="secondary">{vendor.name}</Badge>
                                                ) : null;
                                            })}
                                        </div>
                                         {selectedVendorIds.length === 1 && <VendorSummary vendorId={selectedVendorIds[0]} />}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Scheduler</CardTitle>
                             <CardDescription>Define a default schedule for this template. This can be overridden when applying it to a receivable.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="start-date">Start Date</Label>
                                     <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            id="start-date"
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !schedule.startDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {schedule.startDate ? format(schedule.startDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <Calendar
                                                mode="single"
                                                selected={schedule.startDate as Date}
                                                onSelect={(date) => handleScheduleChange('startDate', date || new Date())}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="time">Time</Label>
                                    <Input 
                                        id="time" 
                                        type="time" 
                                        value={schedule.time}
                                        onChange={(e) => handleScheduleChange('time', e.target.value)}
                                        disabled={schedule.repeat === 'ONCE'}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Repeat</Label>
                                <Select value={schedule.repeat} onValueChange={(v) => handleScheduleChange('repeat', v as Schedule['repeat'])}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select repeat frequency" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ONCE">One-time</SelectItem>
                                        <SelectItem value="DAILY">Daily</SelectItem>
                                        <SelectItem value="WEEKLY">Weekly</SelectItem>
                                        <SelectItem value="MONTHLY">Monthly</SelectItem>
                                        <SelectItem value="CUSTOM" disabled>Custom (coming soon)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            
                            {schedule.repeat === 'WEEKLY' && (
                                <div className="space-y-2 pt-2">
                                    <Label>On These Days</Label>
                                    <ToggleGroup 
                                        type="multiple" 
                                        variant="outline" 
                                        className="justify-start gap-2"
                                        value={schedule.days}
                                        onValueChange={(days) => handleScheduleChange('days', days)}
                                    >
                                        {daysOfWeek.map(day => (
                                            <ToggleGroupItem 
                                                key={day.id} 
                                                value={day.id} 
                                                aria-label={`Toggle ${day.longName}`}
                                                className="h-9 w-9 rounded-full data-[state=on]:bg-primary data-[state=on]:text-primary-foreground border"
                                            >
                                                {day.name}
                                            </ToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                </div>
                            )}

                             {schedule.repeat === 'MONTHLY' && (
                                <div className="space-y-2 pt-2">
                                    <Label>On</Label>
                                    <RadioGroup 
                                        value={schedule.monthOption} 
                                        onValueChange={(v) => handleScheduleChange('monthOption', v as Schedule['monthOption'])}
                                        className="space-y-2"
                                    >
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="specific_date" id="r1" />
                                            <Label htmlFor="r1" className="font-normal flex items-center gap-2">
                                                A specific date 
                                                <Input 
                                                    type="number" 
                                                    min="1" 
                                                    max="31" 
                                                    className="w-20 h-8"
                                                    value={schedule.monthDay || ''}
                                                    onChange={(e) => handleScheduleChange('monthDay', parseInt(e.target.value, 10) || 1)}
                                                    disabled={schedule.monthOption !== 'specific_date'}
                                                />
                                            </Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="last_day" id="r2" />
                                            <Label htmlFor="r2" className="font-normal">The last day of the month</Label>
                                        </div>
                                    </RadioGroup>
                                </div>
                            )}
                            
                            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg min-h-[40px] flex items-center justify-center text-center">
                                {scheduleSummary}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Action</CardTitle>
                        </CardHeader>
                         <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label>Channel(s)</Label>
                                <div className='flex items-center gap-4 pt-2'>
                                    {flowBuilderChannels.map(c => (
                                        <div key={c.id} className="flex items-center space-x-2">
                                            <Checkbox 
                                                id={`channel-${c.id}`} 
                                                checked={channels.includes(c.id as any)}
                                                onCheckedChange={() => handleChannelChange(c.id)}
                                            />
                                            <label
                                                htmlFor={`channel-${c.id}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                            >
                                                {c.name}
                                            </label>
                                        </div>
                                    ))}
                                </div>
                             </div>

                             <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="message">Message</Label>
                                    <AiMessageGenerator onMessageGenerated={setMessage} isAiEnabled={isAiEnabled} />
                                </div>
                                <Textarea
                                    id="message"
                                    placeholder="Write your reminder message here..."
                                    rows={6}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                />
                                <div className="text-sm text-muted-foreground space-y-1">
                                    <p>
                                        Use variables like {"{{vendor_name}}"}, {"{{outstanding_amount}}"}, {"{{invoice_number}}"}, and {"{{due_date}}"} for personalization.
                                    </p>
                                    <p className="text-xs italic">Amounts and invoice details are automatically fetched when this template is applied.</p>
                                    {!isAiEnabled && <p className="text-xs text-amber-600">To enable AI, set the GEMINI_API_KEY in the .env file.</p>}
                                </div>
                             </div>
                             <Alert>
                                <Info className="h-4 w-4" />
                                <AlertTitle>Trust & Safety</AlertTitle>
                                <AlertDescription>
                                    This reminder will only be sent if the outstanding amount for an invoice is greater than zero at the time of sending.
                                </AlertDescription>
                            </Alert>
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
