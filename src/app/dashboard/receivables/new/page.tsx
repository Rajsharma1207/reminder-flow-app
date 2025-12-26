
'use client';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, Info, Calendar as CalendarIcon, ArrowUpRight, ArrowDownLeft, Bot, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';
import type { Automation, Receivable } from '@/lib/types';
import { useFirebase, useUser, useCollection } from '@/firebase';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { VendorSelector } from '@/components/vendors/VendorSelector';
import { cn } from '@/lib/utils';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


const incomeTypes = ["Client Payment", "Commission", "Rent", "Loan Recovery", "Other"];
const expenseTypes = ["Software", "Marketing", "Travel", "Office Supplies", "Other"];

export default function NewReceivablePage() {
    const { vendors, loading: vendorsLoading } = useVendor();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { firestore } = useFirebase();
    const { user, loading: userLoading } = useUser();
    const { toast } = useToast();
    
    const automationsQuery = useMemo(() => user ? collection(firestore, `automations`) : null, [user, firestore]);
    const receivablesQuery = useMemo(() => user ? collection(firestore, `receivables`) : null, [user, firestore]);
    
    const { data: automations, loading: automationsLoading } = useCollection<Automation>(firestore, `automations`, user?.uid, automationsQuery);
    const { data: allReceivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, `receivables`, user?.uid, receivablesQuery);

    const [transactionType, setTransactionType] = useState<Receivable['type']>('RECEIVABLE');
    const [vendorId, setVendorId] = useState<string>('');
    const [totalAmount, setTotalAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
    const [incomeType, setIncomeType] = useState<string>('');
    const [automationId, setAutomationId] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [isPartial, setIsPartial] = useState(false);
    const [amountPaid, setAmountPaid] = useState<number | ''>('');
    const [suggestion, setSuggestion] = useState<{ text: string, value: number } | null>(null);

    // Effect to handle the vendor ID from the redirect
    useEffect(() => {
        const newVendorId = searchParams.get('newVendorId');
        if (newVendorId) {
            setVendorId(newVendorId);
            router.replace('/dashboard/receivables/new', { scroll: false });
        }
    }, [searchParams, router]);

    const remainingBalance = useMemo(() => {
        if (isPartial) {
            return (Number(totalAmount) || 0) - (Number(amountPaid) || 0);
        }
        return (Number(totalAmount) || 0);
    }, [totalAmount, amountPaid, isPartial]);

    useEffect(() => {
        if (vendorId && allReceivables.length > 0 && totalAmount && transactionType === 'RECEIVABLE') {
            const vendorHistory = allReceivables
                .filter(r => r.vendorId === vendorId && r.receivedAmount > 0 && r.receivedAmount < r.amount)
                .slice(-3);

            if (vendorHistory.length > 1) {
                const partialPercentages = vendorHistory.map(r => (r.receivedAmount / r.amount) * 100);
                const avgPercentage = partialPercentages.reduce((a, b) => a + b) / partialPercentages.length;
                
                if (avgPercentage > 10 && avgPercentage < 90) {
                    const suggestedPaidAmount = (Number(totalAmount) || 0) * (avgPercentage / 100);
                    setSuggestion({
                        text: `AI Suggestion: Pre-filling ${Math.round(avgPercentage)}% based on this vendor's payment history.`,
                        value: parseFloat(suggestedPaidAmount.toFixed(2))
                    });
                    setIsPartial(true);
                    setAmountPaid(parseFloat(suggestedPaidAmount.toFixed(2)));
                } else {
                     setSuggestion(null);
                }
            } else {
                setSuggestion(null);
            }
        } else {
            setSuggestion(null);
        }
    }, [vendorId, allReceivables, totalAmount, transactionType]);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }
        if (!vendorId || !totalAmount || !dueDate || !incomeType || (transactionType === 'RECEIVABLE' && !automationId)) {
            toast({ title: 'Please fill out all required fields.', variant: 'destructive' });
            return;
        }
        
        const finalAmount = Number(totalAmount);
        const finalPaid = isPartial ? Number(amountPaid) : (transactionType === 'PAYABLE' ? finalAmount : 0);
        const finalRemaining = finalAmount - finalPaid;

        const newTransaction: Omit<Receivable, 'id'> = {
            ownerUid: user.uid,
            vendorId,
            automationId: transactionType === 'RECEIVABLE' ? automationId : '',
            amount: finalAmount,
            receivedAmount: finalPaid,
            remainingAmount: finalRemaining,
            dueDate: dueDate.toISOString(),
            incomeType: incomeType as Receivable['incomeType'],
            notes,
            status: transactionType === 'PAYABLE' ? 'Paid' : (finalRemaining <= 0 ? 'Received' : (finalPaid > 0 ? 'Partially Received' : 'Pending')),
            createdAt: serverTimestamp(),
            type: transactionType,
        };

        const receivablesRef = collection(firestore, 'receivables');
        
        try {
            await addDoc(receivablesRef, newTransaction);
            toast({
                title: 'Transaction Recorded!',
                description: 'Your new transaction has been successfully recorded.',
            });
            router.push('/dashboard/receivables');
        } catch (serverError) {
            const permissionError = new FirestorePermissionError({
                path: receivablesRef.path,
                operation: 'create',
                requestResourceData: newTransaction,
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({
                title: 'Error',
                description: 'Failed to add transaction. Please check permissions.',
                variant: 'destructive',
            });
        }
    };
    
    const isLoading = vendorsLoading || userLoading || automationsLoading || receivablesLoading;
    
    const isPayable = transactionType === 'PAYABLE';
    const currentCategoryList = isPayable ? expenseTypes : incomeTypes;

    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/receivables"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Accounting Hub</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">{isPayable ? 'Record a Bill / Payment' : 'Record a Receivable'}</h1>
                <p className="text-muted-foreground">{isPayable ? 'Log a new expense or bill you need to pay.' : 'Log a new income you are expecting to receive.'}</p>
            </header>

            <main>
                <form onSubmit={handleSubmit}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Transaction Details</CardTitle>
                             <CardDescription>
                                Select a type, a vendor, and enter the transaction details.
                             </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label>Transaction Type</Label>
                                <ToggleGroup 
                                    type="single" 
                                    value={transactionType} 
                                    onValueChange={(value) => {
                                        if (value) setTransactionType(value as Receivable['type']);
                                        setIncomeType(''); // Reset category on type change
                                    }} 
                                    className="grid grid-cols-2"
                                >
                                    <ToggleGroupItem value="RECEIVABLE" className="gap-2">
                                        <ArrowUpRight className="h-4 w-4" /> Receivable (Inflow)
                                    </ToggleGroupItem>
                                    <ToggleGroupItem value="PAYABLE" className="gap-2">
                                        <ArrowDownLeft className="h-4 w-4" /> Payable (Outflow)
                                    </ToggleGroupItem>
                                </ToggleGroup>
                            </div>
                        
                            <div className="space-y-2">
                                <Label htmlFor="vendor">{isPayable ? 'Payee' : 'Payer'} (Vendor)</Label>
                                <VendorSelector
                                    vendors={vendors}
                                    selectedVendorId={vendorId}
                                    onSelectVendor={setVendorId}
                                    loading={isLoading}
                                />
                            </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Total Amount</Label>
                                    <Input id="amount" type="number" placeholder="e.g., 1000" value={totalAmount} onChange={e => setTotalAmount(parseFloat(e.target.value) || '')} />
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
                            
                            
                            <div className="flex items-center space-x-2">
                                <Checkbox id="is-partial" checked={isPartial} onCheckedChange={(checked) => setIsPartial(Boolean(checked))} />
                                <Label htmlFor="is-partial" className="font-normal">
                                    {isPayable ? 'This is a partial payment' : 'This is a partial receipt'}
                                </Label>
                            </div>

                            {isPartial && (
                                <Card className="bg-muted/50 p-4">
                                    <div className="space-y-4">
                                        {suggestion && (
                                            <Badge variant="outline" className="border-primary/50 text-primary whitespace-normal">
                                                <Bot className="h-4 w-4 mr-2 flex-shrink-0" />
                                                {suggestion.text}
                                            </Badge>
                                        )}
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label htmlFor="amount-paid">Amount {isPayable ? 'Paid' : 'Received'}</Label>
                                                <Input id="amount-paid" type="number" placeholder="e.g. 500" value={amountPaid} onChange={e => setAmountPaid(parseFloat(e.target.value) || '')} />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="remaining-balance">Remaining Balance</Label>
                                                <Input id="remaining-balance" type="number" value={remainingBalance} readOnly disabled className="bg-background font-mono" />
                                            </div>
                                        </div>

                                        <Alert className="bg-background">
                                            <Bot className="h-4 w-4" />
                                            <AlertTitle className="font-semibold text-primary flex items-center gap-2">
                                                Automate The Follow-Up
                                                <Badge variant="outline" className="border-primary/50 text-primary">AI Suggestion</Badge>
                                            </AlertTitle>
                                            <AlertDescription>
                                                There's a remaining balance. Would you like to create a reminder for it?
                                                <div className="flex gap-2 mt-3">
                                                    <Button size="sm" variant="outline" asChild>
                                                        <Link href="/dashboard/flows"><Workflow className="mr-2 h-4 w-4" /> Create Automation</Link>
                                                    </Button>
                                                </div>
                                            </AlertDescription>
                                        </Alert>

                                    </div>
                                </Card>
                            )}
                            
                            <div className="space-y-2">
                                <Label htmlFor="incomeType">Category</Label>
                                <Select onValueChange={setIncomeType} value={incomeType}>
                                    <SelectTrigger id="incomeType">
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {currentCategoryList.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            {!isPayable && (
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
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes (Optional)</Label>
                                <Textarea id="notes" placeholder="Add any relevant details, like an invoice number..." value={notes} onChange={e => setNotes(e.target.value)} />
                            </div>
                        </CardContent>
                    </Card>
                    <div className="mt-8">
                        <Button type="submit" disabled={isLoading} variant={isPayable ? 'destructive' : 'default'} className="w-full md:w-auto md:float-right">
                            {isLoading ? 'Saving...' : (isPayable ? 'Record Payment' : 'Save Receivable')}
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );
}

