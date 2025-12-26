
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';
import type { Automation } from '@/lib/types';
import { useFirebase, useUser, useCollection } from '@/firebase';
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
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const incomeTypes = ["Salary", "Client Payment", "Commission", "Rent", "Loan Recovery", "Other"];

export default function NewReceivablePage() {
    const { vendors, loading: vendorsLoading } = useVendor();
    const router = useRouter();
    const { firestore } = useFirebase();
    const { user, loading: userLoading } = useUser();
    const { toast } = useToast();
    
    const { data: automations, loading: automationsLoading } = useCollection<Automation>(firestore, `automations`, user?.uid);

    const [vendorId, setVendorId] = useState<string>('');
    const [amount, setAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
    const [incomeType, setIncomeType] = useState<string>('');
    const [automationId, setAutomationId] = useState<string>('');
    const [notes, setNotes] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }
        if (!vendorId || !amount || !dueDate || !incomeType || !automationId) {
            toast({ title: 'Please fill out all required fields.', variant: 'destructive' });
            return;
        }

        const totalAmount = Number(amount);

        const newReceivable = {
            ownerUid: user.uid,
            vendorId,
            automationId,
            amount: totalAmount,
            receivedAmount: 0,
            remainingAmount: totalAmount,
            dueDate: dueDate.toISOString(),
            incomeType,
            notes,
            status: 'Pending',
            createdAt: serverTimestamp(),
        };

        const receivablesRef = collection(firestore, 'receivables');
        
        try {
            await addDoc(receivablesRef, newReceivable);
            toast({
                title: 'Receivable Added!',
                description: 'Your new receivable has been successfully recorded.',
            });
            router.push('/dashboard/receivables');
        } catch (serverError) {
            const permissionError = new FirestorePermissionError({
                path: receivablesRef.path,
                operation: 'create',
                requestResourceData: newReceivable,
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                title: 'Error',
                description: 'Failed to add receivable. Please check permissions.',
                variant: 'destructive',
            });
        }
    };
    
    const isLoading = vendorsLoading || userLoading || automationsLoading;

    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/receivables"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Receivables</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Add New Receivable</h1>
                <p className="text-muted-foreground">Record a future income or payment you are expecting.</p>
            </header>

            <main>
                <form onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Receivable Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="vendor">Payer (Vendor)</Label>
                                <Select onValueChange={setVendorId} value={vendorId} disabled={isLoading}>
                                    <SelectTrigger id="vendor">
                                        <SelectValue placeholder="Select who will pay..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {vendors.map(vendor => (
                                            <SelectItem key={vendor.id} value={vendor.id}>{vendor.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Total Amount</Label>
                                    <Input id="amount" type="number" placeholder="e.g., 1000" value={amount} onChange={e => setAmount(parseFloat(e.target.value) || '')} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="dueDate">Due Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            id="dueDate"
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !dueDate && "text-muted-foreground"
                                            )}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <CalendarComponent
                                                mode="single"
                                                selected={dueDate}
                                                onSelect={setDueDate}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="incomeType">Income Type</Label>
                                <Select onValueChange={setIncomeType} value={incomeType}>
                                    <SelectTrigger id="incomeType">
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {incomeTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="automation">Reminder Template</Label>
                                <Select onValueChange={setAutomationId} value={automationId} disabled={isLoading}>
                                    <SelectTrigger id="automation">
                                        <SelectValue placeholder="Select a reminder automation" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {automations.map(auto => (
                                            <SelectItem key={auto.id} value={auto.id}>{auto.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes (Optional)</Label>
                                <Textarea id="notes" placeholder="Add any relevant details, like an invoice number..." value={notes} onChange={e => setNotes(e.target.value)} />
                            </div>
                        </CardContent>
                    </Card>
                    <div className="mt-8">
                        <Button type="submit" disabled={isLoading} className="w-full md:w-auto md:float-right">
                            {isLoading ? 'Saving...' : 'Save Receivable'}
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );
}
