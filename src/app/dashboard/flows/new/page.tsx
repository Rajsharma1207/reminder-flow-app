'use client';
import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Users, Settings, MessageSquare, Send, Calendar, Bot, CheckCircle } from 'lucide-react';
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
} from "@/components/ui/dialog"
import { useVendor } from '@/contexts/VendorContext';
import type { Vendor } from '@/lib/types';
import { createAutomation } from '@/firebase/firestore/automations';
import { useFirebase, useUser } from '@/firebase';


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

    // State for automation data
    const [automationName, setAutomationName] = useState('');
    const [selectedTrigger, setSelectedTrigger] = useState('');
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
            trigger: selectedTrigger,
            channel: selectedChannel,
            message: message,
            status: 'Active' as const,
            vendors: selectedVendorIds, // Storing selected vendor IDs
        };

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
                                <div className="space-y-2">
                                    {vendors.map((vendor: Vendor) => (
                                        <div key={vendor.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted">
                                            <Checkbox id={vendor.id} onCheckedChange={() => handleSelectVendor(vendor.id)} checked={selectedVendorIds.includes(vendor.id)} />
                                            <Label htmlFor={vendor.id} className="flex-1 font-normal">{vendor.name}</Label>
                                        </div>
                                    ))}
                                    {vendors.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No vendors found. Please add vendors first.</p>}
                                </div>
                            </div>
                        )}
                        {currentStep === 2 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 3: Choose Trigger</h3>
                                <p className="text-sm text-muted-foreground mb-4">This is the event that will start your automation.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {flowBuilderTriggers.map(trigger => (
                                        <Card key={trigger.id}
                                            className={`p-4 flex items-start gap-4 hover:bg-muted cursor-pointer ${selectedTrigger === trigger.id ? 'border-primary ring-2 ring-primary' : ''}`}
                                            onClick={() => setSelectedTrigger(trigger.id)}
                                        >
                                            <trigger.icon className="w-8 h-8 text-primary mt-1" />
                                            <div>
                                                <h4 className="font-semibold">{trigger.name}</h4>
                                                <p className="text-sm text-muted-foreground">{trigger.description}</p>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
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
                                <h3 className="text-xl font-semibold mb-4">Step 5: Compose Message</h3>
                                 <p className="text-sm text-muted-foreground mb-4">
                                    Write your message below. The recipient&apos;s details will be automatically populated from the vendor record.
                                </p>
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
                                        <p>{flowBuilderTriggers.find(t => t.id === selectedTrigger)?.name}</p>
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
                         <Button onClick={handleNext} disabled={currentStep === steps.length}>
                            Next <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    )}
                </div>
            </main>
        </div>
    );
}
