
'use client';
import * as React from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Users, Settings, MessageSquare, Send, Calendar, Bot, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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


const steps = [
    { id: 'vendors', name: 'Select Vendors', icon: Users },
    { id: 'trigger', name: 'Choose Trigger', icon: Settings },
    { id: 'channel', name: 'Select Channel', icon: Send },
    { id: 'message', name: 'Compose Message', icon: MessageSquare },
    { id: 'schedule', name: 'Schedule & Review', icon: Calendar },
];

export default function NewAutomationPage() {
    const { vendors } = useVendor();
    const [currentStep, setCurrentStep] = useState(0);
    const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
    const [aiSuggestion, setAiSuggestion] = useState<SuggestOptimalReminderTimeOutput | null>(null);
    const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
    const [isLoadingAi, setIsLoadingAi] = useState(false);
    const { toast } = useToast();

    const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    const handleBack = () => setCurrentStep(prev => Math.max(prev - 1, 0));

    const handleSelectVendor = (vendorId: string) => {
        setSelectedVendorIds(prev =>
            prev.includes(vendorId)
                ? prev.filter(id => id !== vendorId)
                : [...prev, vendorId]
        );
    };

    const handleAiSuggest = async () => {
        if(selectedVendorIds.length === 0) {
            toast({
                title: 'Select a Vendor',
                description: 'Please select at least one vendor to get an AI suggestion.',
                variant: 'destructive',
            });
            return;
        }
        setIsLoadingAi(true);
        try {
            const vendor = vendors.find(v => v.id === selectedVendorIds[0]);
            if (!vendor) return;

            const suggestion = await suggestOptimalReminderTime({
                vendorId: vendor.id,
                pastResponseTimes: vendor.responseTimes,
                invoiceDueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(), // Due in 5 days
            });
            setAiSuggestion(suggestion);
            setIsAiDialogOpen(true);
        } catch (error) {
            toast({
                title: 'AI Suggestion Failed',
                description: 'Could not generate a suggestion. Please try again.',
                variant: 'destructive',
            });
            console.error(error);
        } finally {
            setIsLoadingAi(false);
        }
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
                    <CardContent className="p-6">
                        {currentStep === 0 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 1: Select Vendors</h3>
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
                        {currentStep === 1 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 2: Choose Trigger</h3>
                                <p className="text-sm text-muted-foreground mb-4">This is the event that will start your automation.</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {flowBuilderTriggers.map(trigger => (
                                        <Card key={trigger.id} className="p-4 flex items-start gap-4 hover:bg-muted cursor-pointer">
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
                        {currentStep === 2 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 3: Select Channel(s)</h3>
                                <p className="text-sm text-muted-foreground mb-4">Choose how your message will be sent. The system will use the vendor's preferred channel if available.</p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                     {flowBuilderChannels.map(channel => (
                                        <Card key={channel.id} className="p-4 flex items-center gap-4 hover:bg-muted cursor-pointer">
                                            <Checkbox id={channel.id} />
                                            <channel.icon className="w-6 h-6 text-primary" />
                                            <Label htmlFor={channel.id} className="font-semibold">{channel.name}</Label>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )}
                        {currentStep === 3 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 4: Compose Message</h3>
                                 <p className="text-sm text-muted-foreground mb-4">
                                    Write your message below. The recipient&apos;s details (like name and contact info) will be automatically populated from the vendor record when the message is sent.
                                </p>
                                <Textarea placeholder="Hi {{name}}, just a friendly reminder about invoice #123 for {{amount}} due on {{due_date}}." rows={8} />
                                <p className="text-sm text-muted-foreground mt-2">Use variables like {'{{name}}'}, {'{{amount}}'}, and {'{{due_date}}'}. These will be replaced with vendor-specific data.</p>
                            </div>
                        )}
                        {currentStep === 4 && (
                            <div>
                                <h3 className="text-xl font-semibold mb-4">Step 5: Schedule & Conditions</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-4">
                                        <h4 className="font-semibold">Schedule</h4>
                                        <div className="space-y-2">
                                            <Label htmlFor="date">Reminder Date</Label>
                                            <Input id="date" type="date" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="time">Reminder Time</Label>
                                            <Input id="time" type="time" />
                                        </div>
                                        <Button variant="outline" onClick={handleAiSuggest} disabled={isLoadingAi || selectedVendorIds.length === 0}>
                                            <Bot className="h-4 w-4 mr-2" />
                                            {isLoadingAi ? 'Analyzing...' : 'Get AI Suggestion'}
                                        </Button>
                                    </div>
                                    <div className="space-y-4">
                                        <h4 className="font-semibold">Conditions</h4>
                                         <div className="flex items-center space-x-2">
                                            <Checkbox id="stop-on-payment" />
                                            <Label htmlFor="stop-on-payment" className="font-normal">Stop if payment is received</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="escalate" />
                                            <Label htmlFor="escalate" className="font-normal">Escalate after 3 reminders with no response</Label>
                                        </div>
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
                    {currentStep === steps.length - 1 ? (
                        <Button className="bg-green-600 hover:bg-green-700">
                           <CheckCircle className="h-4 w-4 mr-2" /> Finish & Activate Automation
                        </Button>
                    ) : (
                        <Button onClick={handleNext}>
                            Next <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    )}
                </div>
            </main>
            
            <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Bot className="w-5 h-5 text-primary" /> AI Reminder Suggestion</DialogTitle>
                    <DialogDescription>
                        Based on past interactions, here's the optimal time to send your reminder.
                    </DialogDescription>
                    </DialogHeader>
                    {aiSuggestion && (
                        <div className="space-y-4 py-4">
                            <div className="p-4 bg-muted rounded-lg">
                                <p className="text-sm text-muted-foreground">Suggested Time</p>
                                <p className="text-lg font-semibold text-primary">{new Date(aiSuggestion.suggestedReminderTime).toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-sm font-semibold">Reasoning</p>
                                <p className="text-sm text-muted-foreground">{aiSuggestion.reasoning}</p>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAiDialogOpen(false)}>Close</Button>
                        <Button onClick={() => setIsAiDialogOpen(false)}>Apply Suggestion</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </div>
    );
}
