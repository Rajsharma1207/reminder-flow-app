'use client';
import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Users, Settings, MessageSquare, Send, Calendar, Bot, CheckCircle, PlusCircle, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { flowBuilderTriggers, flowBuilderChannels } from '@/lib/placeholder-data';
import { suggestOptimalReminderTime, type SuggestOptimalReminderTimeOutput } from '@/ai/flows/suggest-optimal-reminder-time';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useVendor } from '@/contexts/VendorContext';
import type { Vendor, Receivable } from '@/lib/types';
import { createAutomation } from '@/firebase/firestore/automations';
import { useFirebase, useUser } from '@/firebase';
import { AddVendorForm } from '@/components/vendors/AddVendorForm';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';

const steps = [
    { id: 'name', name: 'Name', icon: Settings },
    { id: 'trigger', name: 'Choose Trigger', icon: Calendar },
    { id: 'details', name: 'Add Details', icon: MessageSquare },
    { id: 'channel', name: 'Select Channel', icon: Send },
    { id: 'message', name: 'Compose Message', icon: MessageSquare },
];

const incomeTypes = ["Salary", "Client Payment", "Commission", "Rent", "Loan Recovery", "Other"];

export default function NewAutomationPage() {
    const { vendors } = useVendor();
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();

    const [currentStep, setCurrentStep] = useState(0);
    const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
    const [aiSuggestion, setAiSuggestion] = useState<SuggestOptimalReminderTimeOutput | null>(null);
    const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
    const [isLoadingAi, setIsLoadingAi] = useState(false);
    const [isAddVendorOpen, setIsAddVendorOpen] = useState(false);

    // State for automation data
    const [automationName, setAutomationName] = useState('');
    const [selectedTrigger, setSelectedTrigger] = useState('');
    const [triggerConfig, setTriggerConfig] = useState<{ days?: number; cron?: string; reminderTiming?: string }>(
      {}
    );
    const [selectedChannel, setSelectedChannel] = useState('');
    const [message, setMessage] = useState('');

    // State for receivable data
    const [receivableData, setReceivableData] = useState<Partial<Omit<Receivable, 'id' | 'ownerUid' | 'createdAt'>>>({
      amount: undefined,
      payerName: '',
      incomeType: undefined,
      dueDate: undefined,
    });
    
    const isReceivableTrigger = selectedTrigger === 'future-receivable';

    const adjustedSteps = steps.filter(step => {
        if (step.id === 'details') {
            return selectedTrigger; // Show details if any trigger is selected
        }
        return true;
    });

    if (isReceivableTrigger && adjustedSteps[2].id !== 'details') {
        const detailsStep = adjustedSteps.splice(adjustedSteps.findIndex(s => s.id === 'details'), 1)[0];
        const triggerIndex = adjustedSteps.findIndex(s => s.id === 'trigger');
        adjustedSteps.splice(triggerIndex + 1, 0, detailsStep);
    } else if (!isReceivableTrigger && selectedTrigger && !adjustedSteps.some(s => s.id === 'vendors')) {
        const vendorsStep = { id: 'vendors', name: 'Select Vendors', icon: Users };
        const detailsIndex = adjustedSteps.findIndex(s => s.id === 'details');
        adjustedSteps.splice(detailsIndex + 1, 0, vendorsStep);
    }
    

    const handleNext = () => {
        // Validation before proceeding
        if (currentStep === 0 && !automationName) {
            toast({ title: 'Automation name is required.', variant: 'destructive' });
            return;
        }
        if (currentStep === 1 && !selectedTrigger) {
            toast({ title: 'Please select a trigger.', variant: 'destructive' });
            return;
        }
        const currentStepId = adjustedSteps[currentStep].id;

        if (currentStepId === 'vendors' && !isReceivableTrigger && selectedVendorIds.length === 0) {
            toast({ title: 'Please select at least one vendor.', variant: 'destructive' });
            return;
        }
        if (currentStepId === 'details' && isReceivableTrigger) {
            if (!receivableData.payerName || !receivableData.amount || !receivableData.dueDate || !receivableData.incomeType) {
                toast({ title: 'Please fill all receivable details.', variant: 'destructive' });
                return;
            }
        }
        if (currentStepId === 'channel' && !selectedChannel) {
            toast({ title: 'Please select a channel.', variant: 'destructive' });
            return;
        }
        if (currentStepId === 'message' && !message) {
            toast({ title: 'Please compose a message.', variant: 'destructive' });
            return;
        }
        
        setCurrentStep(prev => Math.min(prev + 1, adjustedSteps.length));
    }
    const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 0));

    const handleSelectVendor = (vendorId: string) => {
        setSelectedVendorIds(prev =>
            prev.includes(vendorId)
                ? prev.filter(id => id !== vendorId)
                : [...prev, vendorId]
        );
    };

    const handleGetAiSuggestion = async () => {
        if (!isReceivableTrigger && selectedVendorIds.length === 0) {
            toast({ title: "Please select a vendor first to get an AI suggestion.", variant: 'destructive' });
            return;
        }
        setIsLoadingAi(true);
        try {
            const vendor = !isReceivableTrigger ? vendors.find(v => v.id === selectedVendorIds[0]) : null;

            const suggestion = await suggestOptimalReminderTime({
                vendorId: vendor?.id || user!.uid,
                pastResponseTimes: vendor?.responseTimes || [],
                invoiceDueDate: receivableData.dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            });
            setAiSuggestion(suggestion);
            setIsAiDialogOpen(true);
        } catch (error) {
            console.error("AI Suggestion failed:", error);
            toast({ title: 'AI suggestion failed.', description: 'Could not fetch an optimal time. Please try again.', variant: 'destructive' });
        } finally {
            setIsLoadingAi(false);
        }
    }

    const handleFinish = async () => {
        if (!user || !firestore) {
            toast({ title: 'You must be logged in to create an automation.', variant: 'destructive' });
            return;
        }
        if (!message) {
             toast({ title: 'Please compose a message.', variant: 'destructive' });
            return;
        }

        const automationData: any = {
            name: automationName,
            triggerType: selectedTrigger,
            triggerConfig: triggerConfig,
            channel: selectedChannel,
            message: message,
        };

        if (isReceivableTrigger) {
            automationData.receivableData = receivableData;
        } else {
            automationData.vendors = selectedVendorIds;
        }

        try {
            createAutomation(firestore, user.uid, automationData);
            toast({
                title: 'Automation Created!',
                description: `The "${automationName}" automation has been successfully created.`,
            });
            router.push('/dashboard/flows');
        } catch (error) {
            console.error("Failed to create automation:", error);
            toast({
                title: 'Error',
                description: 'Failed to create the automation. Please try again.',
                variant: 'destructive',
            });
        }
    };

    const renderCurrentStep = () => {
        const stepId = adjustedSteps[currentStep]?.id;
        switch (stepId) {
            case 'name':
                return (
                    <div>
                        <h3 className="text-xl font-semibold mb-4">Step 1: Name Your Automation</h3>
                        <p className="text-sm text-muted-foreground mb-4">Give your automation a memorable name so you can identify it later.</p>
                        <Label htmlFor="automation-name">Automation Name</Label>
                        <Input
                            id="automation-name"
                            placeholder="e.g., 'Monthly Invoice Reminder' or 'My Salary Reminder'"
                            value={automationName}
                            onChange={(e) => setAutomationName(e.target.value)}
                            className="max-w-md"
                        />
                    </div>
                );
            case 'trigger':
                 return (
                    <div>
                        <h3 className="text-xl font-semibold mb-4">Step 2: Choose Trigger</h3>
                        <p className="text-sm text-muted-foreground mb-4">This is the event that will start your automation.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {flowBuilderTriggers.map(trigger => (
                                <div key={trigger.id}>
                                    <Card
                                        className={cn(
                                            'p-4 flex items-start gap-4 hover:bg-muted cursor-pointer h-full transition-all',
                                            selectedTrigger === trigger.id && 'border-primary ring-2 ring-primary'
                                        )}
                                        onClick={() => setSelectedTrigger(trigger.id)}
                                    >
                                        <trigger.icon className="w-8 h-8 text-primary mt-1" />
                                        <div>
                                            <h4 className="font-semibold">{trigger.name}</h4>
                                            <p className="text-sm text-muted-foreground">{trigger.description}</p>
                                        </div>
                                    </Card>
                                     {selectedTrigger === trigger.id && trigger.config && (
                                        <div className="mt-4 space-y-4 rounded-lg border bg-muted/50 p-4">
                                            <h4 className="font-semibold text-sm">{trigger.name} Configuration</h4>
                                            {trigger.config.type === 'days' && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="trigger-days">Days After Invoice</Label>
                                                    <Input
                                                        id="trigger-days"
                                                        type="number"
                                                        value={triggerConfig.days || ''}
                                                        onChange={(e) => setTriggerConfig(c => ({...c, days: parseInt(e.target.value, 10) }))}
                                                        placeholder="e.g., 3"
                                                        className="max-w-xs"
                                                    />
                                                    <p className="text-xs text-muted-foreground">The number of days after an invoice is sent.</p>
                                                </div>
                                            )}
                                            {trigger.config.type === 'cron' && (
                                                <div className="space-y-2">
                                                    <Label htmlFor="trigger-cron">Recurring Schedule</Label>
                                                    <Select
                                                        value={triggerConfig.cron || ''}
                                                        onValueChange={(value) => setTriggerConfig(c => ({...c, cron: value }))}
                                                    >
                                                        <SelectTrigger className="max-w-xs">
                                                            <SelectValue placeholder="Select a schedule" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="0 9 * * 1">Weekly (Mondays at 9am)</SelectItem>
                                                            <SelectItem value="0 9 1 * *">Monthly (1st of month at 9am)</SelectItem>
                                                            <SelectItem value="0 9 1,15 * *">Twice a month (1st & 15th at 9am)</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <p className="text-xs text-muted-foreground">Select a recurring schedule.</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'details':
                if (isReceivableTrigger) {
                    return (
                        <div>
                             <h3 className="text-xl font-semibold mb-4">Step 3: Add Receivable Details</h3>
                             <div className="space-y-4 max-w-lg">
                                 <div className="grid grid-cols-2 gap-4">
                                     <div className="space-y-2">
                                        <Label htmlFor="payerName">Payer Name</Label>
                                        <Input id="payerName" placeholder="e.g., Client Name, Employer" value={receivableData.payerName} onChange={e => setReceivableData(d => ({ ...d, payerName: e.target.value }))} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="amount">Expected Amount</Label>
                                        <Input id="amount" type="number" placeholder="e.g., 1000" value={receivableData.amount || ''} onChange={e => setReceivableData(d => ({ ...d, amount: parseFloat(e.target.value) || undefined }))} />
                                    </div>
                                 </div>
                                <div className="space-y-2">
                                    <Label>Due Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !receivableData.dueDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {receivableData.dueDate ? format(new Date(receivableData.dueDate), "PPP") : <span>Pick a date</span>}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <CalendarComponent
                                                mode="single"
                                                selected={receivableData.dueDate ? new Date(receivableData.dueDate) : undefined}
                                                onSelect={(date) => setReceivableData(d => ({ ...d, dueDate: date?.toISOString() }))}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                                <div className="space-y-2">
                                    <Label>Income Type</Label>
                                    <Select value={receivableData.incomeType} onValueChange={value => setReceivableData(d => ({ ...d, incomeType: value as any }))}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select an income type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {incomeTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="reminder-timing">Reminder Timing</Label>
                                    <Select
                                        value={triggerConfig.reminderTiming || ''}
                                        onValueChange={(value) => setTriggerConfig(c => ({...c, reminderTiming: value }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select reminder timing" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="same-day">Same Day</SelectItem>
                                            <SelectItem value="1-day-before">1 Day Before</SelectItem>
                                            <SelectItem value="2-days-before">2 Days Before</SelectItem>
                                            <SelectItem value="custom">Custom</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                             </div>
                        </div>
                    )
                }
                return null;
            case 'vendors':
                 return (
                    <div>
                        <h3 className="text-xl font-semibold mb-4">Step 4: Select Vendors</h3>
                        <p className="text-sm text-muted-foreground mb-4">Choose the vendors this automation will apply to. You can select one or more.</p>
                        {vendors.length > 0 ? (
                            <div className="space-y-2">
                                {vendors.map((vendor: Vendor) => (
                                    <div key={vendor.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted">
                                        <Checkbox id={vendor.id} onCheckedChange={() => handleSelectVendor(vendor.id)} checked={selectedVendorIds.includes(vendor.id)} />
                                        <Label htmlFor={vendor.id} className="flex-1 font-normal">{vendor.name}</Label>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                                <Users className="mx-auto h-10 w-10 mb-2" />
                                <h4 className="font-semibold text-foreground">No vendors found.</h4>
                                <p className="text-sm mb-4">You need to add a vendor before creating an automation.</p>
                                <Dialog open={isAddVendorOpen} onOpenChange={setIsAddVendorOpen}>
                                    <DialogTrigger asChild>
                                    <Button><PlusCircle className="mr-2 h-4 w-4" /> Add New Vendor</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Add New Vendor</DialogTitle>
                                        <DialogDescription>
                                        Fill in the details below to add a new vendor to your list.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <AddVendorForm onVendorAdded={() => setIsAddVendorOpen(false)} />
                                    </DialogContent>
                                </Dialog>
                            </div>
                        )}
                    </div>
                );
            case 'channel':
                 return (
                    <div>
                        <h3 className="text-xl font-semibold mb-4">Step {isReceivableTrigger ? 4 : 5}: Select Channel</h3>
                        <p className="text-sm text-muted-foreground mb-4">Choose how your message will be sent.</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {flowBuilderChannels.map(channel => (
                                <Card key={channel.id}
                                    className={`p-4 flex items-center gap-4 hover:bg-muted cursor-pointer ${selectedChannel === channel.name ? 'border-primary ring-2 ring-primary' : ''}`}
                                    onClick={() => setSelectedChannel(channel.name)}
                                >
                                    <channel.icon className="w-6 h-6 text-primary" />
                                    <Label htmlFor={channel.id} className="font-semibold">{channel.name}</Label>
                                </Card>
                            ))}
                        </div>
                    </div>
                );
            case 'message':
                return (
                    <div>
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-xl font-semibold">Step {isReceivableTrigger ? 5 : 6}: Compose Message</h3>
                                <p className="text-sm text-muted-foreground">
                                    Write your message below. You can use variables relevant to your trigger.
                                </p>
                            </div>
                            <Button variant="outline" onClick={handleGetAiSuggestion} disabled={isLoadingAi}>
                                <Bot className="mr-2 h-4 w-4" />
                                {isLoadingAi ? 'Analyzing...' : 'Ask AI'}
                            </Button>
                        </div>
                        <Textarea
                            placeholder={isReceivableTrigger ? "Hi {{user_name}}, you are expected to receive {{amount}} from {{payer_name}} on {{due_date}}." : "Hi {{name}}, just a friendly reminder about invoice #123 for {{amount}} due on {{due_date}}."}
                            rows={8}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                        />
                        <p className="text-sm text-muted-foreground mt-2">
                          {isReceivableTrigger ? 
                          "Use variables like {{user_name}}, {{payer_name}}, {{amount}}, and {{due_date}}."
                          : "Use variables like {{name}}, {{amount}}, and {{due_date}}."}
                        </p>
                    </div>
                );
            case undefined: // This is the review step
                 return (
                     <div>
                        <h3 className="text-xl font-semibold mb-4">Final Step: Review and Activate</h3>
                        <div className="space-y-4 bg-muted/50 p-6 rounded-lg">
                            <div>
                                <h4 className="font-semibold text-muted-foreground">Automation Name</h4>
                                <p>{automationName}</p>
                            </div>
                             <div>
                                <h4 className="font-semibold text-muted-foreground">Trigger</h4>
                                <p>{flowBuilderTriggers.find(t => t.id === selectedTrigger)?.name}</p>
                            </div>
                            {isReceivableTrigger ? (
                                <>
                                <div>
                                    <h4 className="font-semibold text-muted-foreground">Receivable Details</h4>
                                    <p className="text-sm">Expecting <span className="font-bold">${receivableData.amount}</span> from <span className="font-bold">{receivableData.payerName}</span> on <span className="font-bold">{receivableData.dueDate ? format(new Date(receivableData.dueDate), 'PPP') : ''}</span></p>
                                </div>
                                </>

                            ) : (
                                <div>
                                    <h4 className="font-semibold text-muted-foreground">Vendors ({selectedVendorIds.length})</h4>
                                    <p className="text-sm truncate">{vendors.filter(v => selectedVendorIds.includes(v.id)).map(v => v.name).join(', ')}</p>
                                </div>
                            )}
                             <div>
                                <h4 className="font-semibold text-muted-foreground">Channel</h4>
                                <p>{selectedChannel}</p>
                            </div>
                            <div>
                                <h4 className="font-semibold text-muted-foreground">Message</h4>
                                <p className="text-sm border p-3 rounded-md bg-background">{message}</p>
                            </div>
                        </div>
                    </div>
                );
            default:
                return <p>Something went wrong.</p>
        }
    }


    return (
        <div className="flex flex-col w-full pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/flows"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Automations</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Create New Automation</h1>
                <p className="text-muted-foreground">Follow the steps to set up your automated messaging.</p>
            </header>

            <div className="mb-8 flex items-center justify-center px-4">
                {adjustedSteps.map((step, index) => (
                    <React.Fragment key={step.id}>
                        <div className="flex flex-col items-center">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${index === currentStep ? 'bg-primary text-primary-foreground' : 'bg-card border'}`}>
                                <step.icon className="w-6 h-6" />
                            </div>
                            <p className={`mt-2 text-sm text-center ${index === currentStep ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>{step.name}</p>
                        </div>
                        {index < adjustedSteps.length - 1 && <div className="flex-1 h-px bg-border mx-4"></div>}
                    </React.Fragment>
                ))}
                {currentStep === adjustedSteps.length && (
                     <React.Fragment>
                        <div className="flex-1 h-px bg-border mx-4"></div>
                        <div className="flex flex-col items-center">
                            <div className='w-12 h-12 rounded-full flex items-center justify-center transition-colors bg-primary text-primary-foreground'>
                                <CheckCircle className="w-6 h-6" />
                            </div>
                            <p className='mt-2 text-sm text-center text-primary font-semibold'>Review</p>
                        </div>
                    </React.Fragment>
                )}
            </div>

            <main>
                <Card>
                    <CardContent className="p-6 min-h-[300px]">
                        {renderCurrentStep()}
                    </CardContent>
                </Card>
                <div className="mt-8 flex justify-between">
                    <Button variant="outline" onClick={handleBack} disabled={currentStep === 0}>
                        <ChevronLeft className="h-4 w-4 mr-2" /> Back
                    </Button>
                    {currentStep === adjustedSteps.length ? (
                        <Button className="bg-green-600 hover:bg-green-700" onClick={handleFinish}>
                           <CheckCircle className="h-4 w-4 mr-2" /> Finish & Activate
                        </Button>
                    ) : (
                         <Button onClick={handleNext}>
                            {currentStep === adjustedSteps.length - 1 ? 'Review' : 'Next'} <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    )}
                </div>
            </main>

            <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2"><Bot className="w-5 h-5 text-primary" /> AI Suggestion</DialogTitle>
                        <DialogDescription>
                            Based on the vendor's history, here's the optimal time to send a reminder.
                        </DialogDescription>
                    </DialogHeader>
                    {aiSuggestion && (
                        <div className="space-y-4 py-4">
                            <div>
                                <h4 className="font-semibold">Suggested Time</h4>
                                <p className="text-lg text-primary font-mono bg-muted/50 p-2 rounded-md mt-1">
                                    {new Date(aiSuggestion.suggestedReminderTime).toLocaleString()}
                                </p>
                            </div>
                             <div>
                                <h4 className="font-semibold">Reasoning</h4>
                                <p className="text-muted-foreground text-sm">{aiSuggestion.reasoning}</p>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button onClick={() => setIsAiDialogOpen(false)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            
            <Dialog open={isAddVendorOpen} onOpenChange={setIsAddVendorOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Vendor</DialogTitle>
                  <DialogDescription>
                    Fill in the details below to add a new vendor to your list.
                  </DialogDescription>
                </DialogHeader>
                <AddVendorForm onVendorAdded={() => setIsAddVendorOpen(false)} />
              </DialogContent>
            </Dialog>

        </div>
    );
}
