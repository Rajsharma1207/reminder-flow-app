'use client';
import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Users, Settings, MessageSquare, Send, Calendar, Bot, CheckCircle, PlusCircle } from 'lucide-react';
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
import type { Vendor } from '@/lib/types';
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


const steps = [
    { id: 'name', name: 'Name', icon: Settings },
    { id: 'vendors', name: 'Select Vendors', icon: Users },
    { id: 'trigger', name: 'Choose Trigger', icon: Calendar },
    { id: 'channel', name: 'Select Channel', icon: Send },
    { id: 'message', name: 'Compose Message', icon: MessageSquare },
];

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
    const [triggerConfig, setTriggerConfig] = useState<{ days?: number; cron?: string }>({});
    const [selectedChannel, setSelectedChannel] = useState('');
    const [message, setMessage] = useState('');

    const handleNext = () => {
        // Validation before proceeding
        if (currentStep === 0 && !automationName) {
            toast({ title: 'Automation name is required.', variant: 'destructive' });
            return;
        }
        if (currentStep === 1 && selectedVendorIds.length === 0) {
            toast({ title: 'Please select at least one vendor.', variant: 'destructive' });
            return;
        }
        if (currentStep === 2 && !selectedTrigger) {
            toast({ title: 'Please select a trigger.', variant: 'destructive' });
            return;
        }
        if (currentStep === 3 && !selectedChannel) {
            toast({ title: 'Please select a channel.', variant: 'destructive' });
            return;
        }
        if (currentStep === 4 && !message) {
            toast({ title: 'Please compose a message.', variant: 'destructive' });
            return;
        }
        setCurrentStep(prev => Math.min(prev + 1, steps.length));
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
        if (selectedVendorIds.length === 0) {
            toast({ title: "Please select a vendor first to get an AI suggestion.", variant: 'destructive' });
            return;
        }
        setIsLoadingAi(true);
        try {
            // For simplicity, we'll use the first selected vendor's data
            const vendor = vendors.find(v => v.id === selectedVendorIds[0]);
            if (!vendor) {
                toast({ title: 'Could not find vendor data.', variant: 'destructive'});
                return;
            }

            const suggestion = await suggestOptimalReminderTime({
                vendorId: vendor.id,
                pastResponseTimes: vendor.responseTimes,
                invoiceDueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // Dummy due date 14 days from now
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
        if (!user) {
            toast({ title: 'You must be logged in to create an automation.', variant: 'destructive' });
            return;
        }
        if (!message) {
             toast({ title: 'Please compose a message.', variant: 'destructive' });
            return;
        }

        const automationData = {
            name: automationName,
            triggerType: selectedTrigger,
            triggerConfig: triggerConfig,
            channel: selectedChannel,
            message: message,
            status: 'Active' as const,
            vendors: selectedVendorIds, // Storing selected vendor IDs
        };

        try {
            if(!firestore) return;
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

    const renderTriggerConfig = () => {
        const trigger = flowBuilderTriggers.find(t => t.id === selectedTrigger);
        if (!trigger || !trigger.config) return null;

        return (
            <div className="mt-4 space-y-4 rounded-lg border bg-muted/50 p-4">
                <h4 className="font-semibold">{trigger.name} Configuration</h4>
                {trigger.config.type === 'days' && (
                     <div className="space-y-2">
                        <Label htmlFor="trigger-days">Days After Invoice</Label>
                        <Input
                            id="trigger-days"
                            type="number"
                            value={triggerConfig.days || ''}
                            onChange={(e) => setTriggerConfig({ days: parseInt(e.target.value, 10) })}
                            placeholder="e.g., 3"
                            className="max-w-xs"
                        />
                         <p className="text-xs text-muted-foreground">The number of days after an invoice is sent to trigger this automation.</p>
                    </div>
                )}
                {trigger.config.type === 'cron' && (
                    <div className="space-y-2">
                        <Label htmlFor="trigger-cron">Recurring Schedule</Label>
                        <Select
                            value={triggerConfig.cron || ''}
                            onValueChange={(value) => setTriggerConfig({ cron: value })}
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
                        <p className="text-xs text-muted-foreground">Select a recurring schedule for this automation.</p>
                    </div>
                )}
            </div>
        )
    }

    const getTriggerConfigDescription = () => {
        if (!selectedTrigger || !triggerConfig) return '';
        if (selectedTrigger === 'after-invoice' && triggerConfig.days) {
            return `${triggerConfig.days} days after invoice`;
        }
        if (selectedTrigger === 'recurring' && triggerConfig.cron) {
            const cronMap: { [key: string]: string } = {
                "0 9 * * 1": "Weekly (Mondays at 9am)",
                "0 9 1 * *": "Monthly (1st of month at 9am)",
                "0 9 1,15 * *": "Twice a month (1st & 15th at 9am)"
            }
            return cronMap[triggerConfig.cron] || 'Custom Schedule';
        }
        return '';
    }


    return (
        <div className="flex flex-col w-full">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/flows"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Automations</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Create New Automation</h1>
                <p className="text-muted-foreground">Follow the steps to set up your automated messaging.</p>
            </header>

            <div className="mb-8 flex items-center justify-center px-4">
                {steps.map((step, index) => (
                    <React.Fragment key={step.id}>
                        <div className="flex flex-col items-center">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${index === currentStep ? 'bg-primary text-primary-foreground' : 'bg-card border'}`}>
                                <step.icon className="w-6 h-6" />
                            </div>
                            <p className={`mt-2 text-sm text-center ${index === currentStep ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>{step.name}</p>
                        </div>
                        {index < steps.length - 1 && <div className="flex-1 h-px bg-border mx-4"></div>}
                    </React.Fragment>
                ))}
            </div>

            <main>
                <Card>
                    <CardContent className="p-6 min-h-[300px]">
                         {currentStep === 0 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 1: Name Your Automation</h3>
                                <p className="text-sm text-muted-foreground mb-4">Give your automation a memorable name so you can identify it later.</p>
                                <Label htmlFor="automation-name">Automation Name</Label>
                                <Input
                                    id="automation-name"
                                    placeholder="e.g., 'Monthly Invoice Reminder'"
                                    value={automationName}
                                    onChange={(e) => setAutomationName(e.target.value)}
                                    className="max-w-md"
                                />
                            </div>
                        )}
                        {currentStep === 1 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 2: Select Vendors</h3>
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
                        )}
                        {currentStep === 2 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 3: Choose Trigger</h3>
                                <p className="text-sm text-muted-foreground mb-4">This is the event that will start your automation.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {flowBuilderTriggers.map(trigger => (
                                        <div key={trigger.id}>
                                            <Card
                                                className={cn(
                                                    'p-4 flex items-start gap-4 hover:bg-muted cursor-pointer h-full',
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
                                        </div>
                                    ))}
                                </div>
                                {selectedTrigger && renderTriggerConfig()}
                            </div>
                        )}
                        {currentStep === 3 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 4: Select Channel</h3>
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
                        )}
                        {currentStep === 4 && (
                            <div>
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="text-xl font-semibold">Step 5: Compose Message</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Write your message below. You can use AI to suggest an optimal time.
                                        </p>
                                    </div>
                                    <Button variant="outline" onClick={handleGetAiSuggestion} disabled={isLoadingAi}>
                                        <Bot className="mr-2 h-4 w-4" />
                                        {isLoadingAi ? 'Analyzing...' : 'Ask AI'}
                                    </Button>
                                </div>
                                <Textarea
                                    placeholder="Hi {{name}}, just a friendly reminder about invoice #123 for {{amount}} due on {{due_date}}."
                                    rows={8}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                />
                                <p className="text-sm text-muted-foreground mt-2">Use variables like {'{{name}}'}, {'{{amount}}'}, and {'{{due_date}}'}.</p>
                            </div>
                        )}
                        {currentStep === 5 && (
                             <div>
                                <h3 className="text-xl font-semibold mb-4">Final Step: Review and Activate</h3>
                                <div className="space-y-4 bg-muted/50 p-6 rounded-lg">
                                    <div>
                                        <h4 className="font-semibold text-muted-foreground">Automation Name</h4>
                                        <p>{automationName}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-muted-foreground">Vendors ({selectedVendorIds.length})</h4>
                                        <p className="text-sm truncate">{vendors.filter(v => selectedVendorIds.includes(v.id)).map(v => v.name).join(', ')}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-muted-foreground">Trigger</h4>
                                        <p>{flowBuilderTriggers.find(t => t.id === selectedTrigger)?.name}
                                        {getTriggerConfigDescription() && (
                                            <span className="text-muted-foreground text-sm"> ({getTriggerConfigDescription()})</span>
                                        )}
                                        </p>
                                    </div>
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
                        )}
                    </CardContent>
                </Card>
                <div className="mt-8 flex justify-between">
                    <Button variant="outline" onClick={handleBack} disabled={currentStep === 0}>
                        <ChevronLeft className="h-4 w-4 mr-2" /> Back
                    </Button>
                    {currentStep === steps.length ? (
                        <Button className="bg-green-600 hover:bg-green-700" onClick={handleFinish}>
                           <CheckCircle className="h-4 w-4 mr-2" /> Finish & Activate
                        </Button>
                    ) : (
                         <Button onClick={handleNext} disabled={currentStep > steps.length}>
                            {currentStep === steps.length - 1 ? 'Review' : 'Next'} <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    )}
                     {currentStep > steps.length && (
                        <Button className="bg-green-600 hover:bg-green-700" onClick={handleFinish}>
                           <CheckCircle className="h-4 w-4 mr-2" /> Finish & Activate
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
