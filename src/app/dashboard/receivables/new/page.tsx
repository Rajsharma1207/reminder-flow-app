
'use client';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { ChevronLeft, Calendar as CalendarIcon, Bot, Workflow, ArrowDown, ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';
import type { Receivable, UserProfile } from '@/lib/types';
import { useFirebase, useUser, useUserProfile } from '@/firebase';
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
import { collection, serverTimestamp, doc, runTransaction } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Checkbox } from '@/components/ui/checkbox';
import { VendorSelector } from '@/components/vendors/VendorSelector';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';


const incomeTypes = ["Client Payment", "Commission", "Rent", "Loan Recovery", "Other"];
const expenseTypes = ["Software", "Marketing", "Office Supplies", "Contractor", "Other"];


export default function NewReceivablePage() {
    const { vendors, loading: vendorsLoading } = useVendor();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { firestore } = useFirebase();
    const { user, loading: userLoading } = useUser();
    const { profile, loading: profileLoading } = useUserProfile();
    const { toast } = useToast();

    const [transactionType, setTransactionType] = useState<'RECEIVABLE' | 'PAYABLE'>('RECEIVABLE');
    const [vendorId, setVendorId] = useState<string>('');
    const [billInvoiceId, setBillInvoiceId] = useState('');
    const [totalAmount, setTotalAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
    const [category, setCategory] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [isPartial, setIsPartial] = useState(false);
    const [amountPaid, setAmountPaid] = useState<number | ''>('');
    
    const [isLoading, setIsLoading] = useState(false);

    const remainingBalance = useMemo(() => {
        if (isPartial) {
            return (Number(totalAmount) || 0) - (Number(amountPaid) || 0);
        }
        return (Number(totalAmount) || 0);
    }, [totalAmount, amountPaid, isPartial]);

    const nextInvoiceNumberFormatted = useMemo(() => {
        if (profile) {
            const nextNumber = (profile.lastInvoiceNumber || 0) + 1;
            return `INV-${String(nextNumber).padStart(3, '0')}`;
        }
        return 'INV-...'
    }, [profile]);


    useEffect(() => {
        const newVendorId = searchParams.get('newVendorId');
        if (newVendorId) {
            setVendorId(newVendorId);
        }
    }, [searchParams]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }

        const isReceivable = transactionType === 'RECEIVABLE';

        if (!vendorId || !totalAmount || !dueDate || !category) {
            toast({ title: 'Please fill out all required fields.', variant: 'destructive' });
            return;
        }

        if (isReceivable && isPartial && (!amountPaid || Number(amountPaid) <= 0)) {
            toast({ title: 'Please enter a valid initial payment amount.', variant: 'destructive' });
            return;
        }
        
        setIsLoading(true);

        try {
            await runTransaction(firestore, async (transaction) => {
                const finalAmount = Number(totalAmount);
                let finalPaid = 0;
                let newInvoiceId = '';
                
                // For receivables, we generate a new unique invoice number
                if (isReceivable) {
                    const userProfileRef = doc(firestore, 'users', user.uid);
                    const userProfileSnap = await transaction.get(userProfileRef);
                    if (!userProfileSnap.exists()) {
                        throw new Error("User profile not found. Cannot generate invoice number.");
                    }
                    const lastInvoiceNumber = (userProfileSnap.data() as UserProfile).lastInvoiceNumber || 0;
                    const nextInvoiceNumber = lastInvoiceNumber + 1;
                    newInvoiceId = `INV-${String(nextInvoiceNumber).padStart(3, '0')}`;
                    
                    finalPaid = isPartial ? Number(amountPaid) : 0;
                    if (finalPaid > finalAmount) {
                        throw new Error('Initial payment cannot be greater than the total amount.');
                    }
                    
                    transaction.update(userProfileRef, { lastInvoiceNumber: nextInvoiceNumber });
                }

                const finalRemaining = finalAmount - finalPaid;

                let status: Receivable['status'] = isReceivable ? 'Pending' : 'Paid';
                if (isReceivable) {
                    if (finalRemaining <= 0) status = 'Received';
                    else if (finalPaid > 0) status = 'Partially Received';
                }

                const receivableRef = doc(collection(firestore, 'receivables'));
                
                const newTransactionData: Omit<Receivable, 'id'> = {
                    ownerUid: user.uid,
                    vendorId,
                    invoiceId: isReceivable ? newInvoiceId : billInvoiceId,
                    amount: finalAmount,
                    receivedAmount: finalPaid,
                    remainingAmount: finalRemaining,
                    dueDate: dueDate.toISOString(),
                    incomeType: category as Receivable['incomeType'],
                    notes,
                    status,
                    createdAt: serverTimestamp(),
                    type: transactionType,
                };
                
                transaction.set(receivableRef, newTransactionData);

                if (isReceivable && finalPaid > 0) {
                    const paymentRef = doc(collection(firestore, 'payments'));
                    transaction.set(paymentRef, {
                        receivableId: receivableRef.id,
                        ownerUid: user.uid,
                        amount: finalPaid,
                        paymentDate: new Date().toISOString(),
                        notes: 'Initial payment recorded at time of invoice creation.',
                        createdAt: serverTimestamp()
                    });
                }
            });

            const successMessage = isReceivable ? 'Invoice Recorded!' : 'Bill Recorded!';
            const successDescription = isReceivable ? 'Your new invoice has been successfully recorded.' : 'Your new bill has been successfully recorded.';
            toast({ title: successMessage, description: successDescription });
            router.push('/dashboard/receivables');

        } catch (error: any) {
            console.error("Transaction failed: ", error);
            const errorMessage = transactionType === 'RECEIVABLE' ? 'Failed to add invoice.' : 'Failed to add bill.';
            toast({ title: 'Error', description: error.message || `${errorMessage} Please check permissions.`, variant: 'destructive' });
            errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'receivables-transaction', operation: 'create' }));
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormLoading = vendorsLoading || userLoading || profileLoading || isLoading;
    
    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/receivables"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Accounting Hub</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">New Transaction</h1>
                <p className="text-muted-foreground">Log a new invoice you're sending or a bill you've received.</p>
            </header>

            <main>
                <form onSubmit={handleSubmit}>
                    <div className="mb-8">
                        <Label>What are you recording?</Label>
                        <ToggleGroup 
                            type="single" 
                            value={transactionType} 
                            onValueChange={(value: 'RECEIVABLE' | 'PAYABLE') => {
                                if (value) {
                                    setTransactionType(value);
                                    setCategory(''); // Reset category on type change
                                }
                            }}
                            className="grid grid-cols-2 mt-2"
                        >
                            <ToggleGroupItem value="RECEIVABLE" aria-label="Record an invoice" className="h-16 flex flex-col gap-1">
                                <ArrowUp className="h-5 w-5 text-green-500" />
                                <span className="text-sm">An Invoice (Inflow)</span>
                            </ToggleGroupItem>
                            <ToggleGroupItem value="PAYABLE" aria-label="Record a bill" className="h-16 flex flex-col gap-1">
                                <ArrowDown className="h-5 w-5 text-red-500" />
                                <span className="text-sm">A Bill (Outflow)</span>
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>{transactionType === 'RECEIVABLE' ? 'Invoice Details' : 'Bill Details'}</CardTitle>
                             <CardDescription>
                                {transactionType === 'RECEIVABLE' 
                                    ? "Select a client and enter the invoice details." 
                                    : "Select a vendor and enter the bill details."
                                }
                             </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="vendor">{transactionType === 'RECEIVABLE' ? 'Client (Payer)' : 'Vendor (Payee)'}</Label>
                                <VendorSelector
                                    vendors={vendors}
                                    selectedVendorId={vendorId}
                                    onSelectVendor={setVendorId}
                                    loading={isFormLoading}
                                />
                            </div>

                            {transactionType === 'RECEIVABLE' ? (
                                <div className="space-y-2">
                                    <Label htmlFor="invoiceId">Invoice #</Label>
                                    <Input id="invoiceId" value={nextInvoiceNumberFormatted} readOnly disabled />
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Label htmlFor="billInvoiceId">Invoice # (from bill)</Label>
                                    <Input id="billInvoiceId" value={billInvoiceId} onChange={e => setBillInvoiceId(e.target.value)} placeholder="e.g. 83-10292" />
                                </div>
                            )}
                            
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
                            
                            
                            {transactionType === 'RECEIVABLE' && (
                                <>
                                    <div className="flex items-center space-x-2">
                                        <Checkbox id="is-partial" checked={isPartial} onCheckedChange={(checked) => setIsPartial(Boolean(checked))} />
                                        <Label htmlFor="is-partial" className="font-normal">
                                            Record an initial payment for this invoice
                                        </Label>
                                    </div>

                                    {isPartial && (
                                        <Card className="bg-muted/50 p-4">
                                            <div className="space-y-4">
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label htmlFor="amount-paid">Amount Received</Label>
                                                        <Input id="amount-paid" type="number" placeholder="e.g. 500" value={amountPaid} onChange={e => setAmountPaid(parseFloat(e.target.value) || '')} />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label htmlFor="remaining-balance">Remaining Balance</Label>
                                                        <Input id="remaining-balance" type="number" value={remainingBalance} readOnly disabled className="bg-background font-mono" />
                                                    </div>
                                                </div>

                                                {remainingBalance > 0 && (
                                                    <Alert className="bg-background">
                                                        <Bot className="h-4 w-4" />
                                                        <AlertTitle className="font-semibold text-primary flex items-center gap-2">
                                                            Automate The Follow-Up
                                                        </AlertTitle>
                                                        <AlertDescription>
                                                            There's a remaining balance. Would you like to create a reminder for it?
                                                            <div className="flex gap-2 mt-3">
                                                                <Button size="sm" asChild>
                                                                    <Link href="/dashboard/flows/new"><Workflow className="mr-2 h-4 w-4" /> Create Automation</Link>
                                                                </Button>
                                                            </div>
                                                        </AlertDescription>
                                                    </Alert>
                                                )}

                                            </div>
                                        </Card>
                                    )}
                                </>
                            )}
                            
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select onValueChange={setCategory} value={category}>
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Select a category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {(transactionType === 'RECEIVABLE' ? incomeTypes : expenseTypes).map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes (Optional)</Label>
                                <Textarea id="notes" placeholder="Add any relevant details..." value={notes} onChange={e => setNotes(e.target.value)} />
                            </div>
                        </CardContent>
                    </Card>
                    <div className="mt-8">
                        <Button type="submit" disabled={isFormLoading} className="w-full md:w-auto md:float-right">
                            {isFormLoading ? 'Saving...' : `Save ${transactionType === 'RECEIVABLE' ? 'Invoice' : 'Bill'}`}
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );

    