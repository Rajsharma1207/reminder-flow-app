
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
import { useFirebase, useUser, useUserProfile, useCollection } from '@/firebase';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format, isPast } from 'date-fns';
import { collection, serverTimestamp, doc, runTransaction, query, where, writeBatch } from 'firebase/firestore';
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
    
    // State for PAYABLE flow
    const [linkedInvoiceId, setLinkedInvoiceId] = useState('');
    const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
    const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Receivable | null>(null);


    // State for RECEIVABLE flow
    const [totalAmount, setTotalAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
    const [category, setCategory] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [isPartial, setIsPartial] = useState(false);
    const [amountPaid, setAmountPaid] = useState<number | ''>('');
    const [invoiceIdFromBill, setInvoiceIdFromBill] = useState('');
    
    const [isLoading, setIsLoading] = useState(false);
    
    const receivablesByVendorQuery = useMemo(() => {
        if (!user || !vendorId) return null;
        return query(
            collection(firestore, 'receivables'),
            where('ownerUid', '==', user.uid),
            where('vendorId', '==', vendorId)
        );
    }, [firestore, user, vendorId]);
    
    const { data: allInvoicesForVendor, loading: invoicesLoading } = useCollection<Receivable>(
        firestore,
        'receivables',
        user?.uid,
        receivablesByVendorQuery
    );

    const openInvoicesForVendor = useMemo(() => {
        if (!allInvoicesForVendor) return [];
        return allInvoicesForVendor.filter(inv => inv.type === 'RECEIVABLE' && inv.remainingAmount > 0);
    }, [allInvoicesForVendor]);

    const remainingBalance = useMemo(() => {
        if (isPartial) {
            return (Number(totalAmount) || 0) - (Number(amountPaid) || 0);
        }
        return (Number(totalAmount) || 0);
    }, [totalAmount, amountPaid, isPartial]);

    const nextInvoiceNumberFormatted = useMemo(() => {
        if (profile && profile.lastInvoiceNumber !== undefined) {
            const nextNumber = profile.lastInvoiceNumber + 1;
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
    
    useEffect(() => {
        // Reset state when transaction type changes
        setVendorId('');
        setLinkedInvoiceId('');
        setTotalAmount('');
        setDueDate(new Date());
        setCategory('');
        setNotes('');
        setIsPartial(false);
        setAmountPaid('');
        setInvoiceIdFromBill('');
        setPaymentAmount('');
        setSelectedInvoiceForPayment(null);
    }, [transactionType]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!user || !firestore) {
            toast({ title: 'You must be logged in.', variant: 'destructive' });
            return;
        }
        
        setIsLoading(true);

        if (transactionType === 'PAYABLE') {
            if (!vendorId) {
                 toast({ title: 'Please select a vendor.', variant: 'destructive' });
                 setIsLoading(false);
                 return;
            }
            if(linkedInvoiceId && selectedInvoiceForPayment) {
                // Handle payment against a linked invoice
                const finalPaymentAmount = Number(paymentAmount);
                if (!finalPaymentAmount || finalPaymentAmount <= 0) {
                    toast({ title: 'Invalid Payment Amount', description: 'Please enter a payment amount greater than zero.', variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }
                if (finalPaymentAmount > selectedInvoiceForPayment.remainingAmount) {
                     toast({ title: 'Invalid Payment Amount', description: `Payment cannot exceed the remaining balance of $${selectedInvoiceForPayment.remainingAmount.toLocaleString()}.`, variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }

                 try {
                    const batch = writeBatch(firestore);
                    
                    const paymentRef = doc(collection(firestore, 'payments'));
                    batch.set(paymentRef, {
                        receivableId: selectedInvoiceForPayment.id,
                        ownerUid: user.uid,
                        amount: finalPaymentAmount,
                        paymentDate: new Date().toISOString(),
                        notes: `Payment for invoice ${selectedInvoiceForPayment.invoiceId}`,
                        createdAt: serverTimestamp()
                    });

                    const invoiceRef = doc(firestore, 'receivables', selectedInvoiceForPayment.id);
                    const newReceivedAmount = (selectedInvoiceForPayment.receivedAmount || 0) + finalPaymentAmount;
                    const newRemainingAmount = selectedInvoiceForPayment.amount - newReceivedAmount;

                    batch.update(invoiceRef, {
                        receivedAmount: newReceivedAmount,
                        remainingAmount: newRemainingAmount,
                        status: newRemainingAmount <= 0 ? 'Received' : 'Partially Received'
                    });
                    
                    await batch.commit();

                    toast({ title: 'Payment Recorded!', description: `Payment of $${finalPaymentAmount.toLocaleString()} for ${selectedInvoiceForPayment.invoiceId} has been recorded.` });
                    router.push(`/dashboard/receivables/${selectedInvoiceForPayment.id}`);

                } catch (error: any) {
                     console.error("Payment failed: ", error);
                     toast({ title: 'Error', description: error.message || 'Failed to record payment.', variant: 'destructive' });
                     errorEmitter.emit('permission-error', new FirestorePermissionError({ path: `payments-for-${linkedInvoiceId}`, operation: 'create' }));
                     setIsLoading(false);
                }

            } else {
                 // Handle creating a new PAYABLE bill
                if (!totalAmount || !dueDate || !category) {
                    toast({ title: 'Please fill out all required fields for the bill.', variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }
                const receivableRef = doc(collection(firestore, 'receivables'));
                const newTransactionData: Omit<Receivable, 'id'> = {
                    ownerUid: user.uid,
                    vendorId,
                    invoiceId: invoiceIdFromBill || `BILL-${Date.now()}`,
                    amount: Number(totalAmount),
                    receivedAmount: 0,
                    remainingAmount: Number(totalAmount),
                    dueDate: dueDate.toISOString(),
                    incomeType: category as Receivable['incomeType'],
                    notes,
                    status: 'Pending',
                    createdAt: serverTimestamp(),
                    type: 'PAYABLE',
                };
                 try {
                    await runTransaction(firestore, async (transaction) => {
                        transaction.set(receivableRef, newTransactionData);
                    });
                    toast({ title: 'Bill Recorded!', description: 'Your new bill has been successfully recorded.' });
                    router.push('/dashboard/receivables');
                } catch (error: any) {
                    console.error("Transaction failed: ", error);
                    toast({ title: 'Error', description: error.message || 'Failed to add bill.', variant: 'destructive' });
                    errorEmitter.emit('permission-error', new FirestorePermissionError({ path: receivableRef.path, operation: 'create', requestResourceData: newTransactionData }));
                    setIsLoading(false);
                }
            }

        } else {
            // Handle New Invoice (Inflow)
             if (!vendorId || !totalAmount || !dueDate || !category) {
                toast({ title: 'Please fill out all required fields.', variant: 'destructive' });
                setIsLoading(false);
                return;
            }

            if (isPartial && (!amountPaid || Number(amountPaid) <= 0)) {
                toast({ title: 'Please enter a valid initial payment amount.', variant: 'destructive' });
                setIsLoading(false);
                return;
            }

            try {
                await runTransaction(firestore, async (transaction) => {
                    const finalAmount = Number(totalAmount);
                    const finalPaid = isPartial ? Number(amountPaid) : 0;
                    
                    if (finalPaid > finalAmount) {
                        throw new Error('Initial payment cannot be greater than the total amount.');
                    }
                    
                    const userProfileRef = doc(firestore, 'users', user.uid);
                    const userProfileSnap = await transaction.get(userProfileRef);
                    const userProfileData = userProfileSnap.data() as UserProfile | undefined;
                    if (!userProfileSnap.exists() || userProfileData?.lastInvoiceNumber === undefined) {
                        throw new Error("User profile not found or is missing 'lastInvoiceNumber'. Cannot generate invoice number.");
                    }
                    const lastInvoiceNumber = userProfileData.lastInvoiceNumber;
                    const nextInvoiceNumber = lastInvoiceNumber + 1;
                    const newInvoiceId = `INV-${String(nextInvoiceNumber).padStart(3, '0')}`;
                    
                    transaction.update(userProfileRef, { lastInvoiceNumber: nextInvoiceNumber });

                    const finalRemaining = finalAmount - finalPaid;

                    let status: Receivable['status'] = 'Pending';
                    if (finalRemaining <= 0) status = 'Received';
                    else if (finalPaid > 0) status = 'Partially Received';
                    else if (isPast(dueDate)) status = 'Overdue';


                    const receivableRef = doc(collection(firestore, 'receivables'));
                    
                    const newTransactionData: Omit<Receivable, 'id'> = {
                        ownerUid: user.uid,
                        vendorId,
                        invoiceId: newInvoiceId,
                        amount: finalAmount,
                        receivedAmount: finalPaid,
                        remainingAmount: finalRemaining,
                        dueDate: dueDate.toISOString(),
                        incomeType: category as Receivable['incomeType'],
                        notes,
                        status,
                        createdAt: serverTimestamp(),
                        type: 'RECEIVABLE',
                    };
                    
                    transaction.set(receivableRef, newTransactionData);

                    if (finalPaid > 0) {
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

                toast({ title: 'Invoice Recorded!', description: 'Your new invoice has been successfully recorded.' });
                router.push('/dashboard/receivables');

            } catch (error: any) {
                console.error("Transaction failed: ", error);
                toast({ title: 'Error', description: error.message || 'Failed to add invoice. Please check permissions.', variant: 'destructive' });
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'receivables-transaction', operation: 'create' }));
            } finally {
                setIsLoading(false);
            }
        }
    };
    
    const isFormLoading = vendorsLoading || userLoading || profileLoading || isLoading || invoicesLoading;
    
    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/receivables"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Accounting Hub</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">New Transaction</h1>
                <p className="text-muted-foreground">Log a new invoice you're sending or a bill you're paying.</p>
            </header>

            <main>
                <form onSubmit={handleSubmit}>
                    <div className="mb-8">
                        <Label>What are you recording?</Label>
                        <ToggleGroup 
                            type="single" 
                            value={transactionType} 
                            onValueChange={(value: 'RECEIVABLE' | 'PAYABLE') => {
                                if (value) setTransactionType(value);
                            }}
                            className="grid grid-cols-2 mt-2"
                        >
                            <ToggleGroupItem value="RECEIVABLE" aria-label="Record an invoice" className="h-16 flex flex-col gap-1">
                                <ArrowUp className="h-5 w-5 text-green-500" />
                                <span className="text-sm">An Invoice (Inflow)</span>
                            </ToggleGroupItem>
                            <ToggleGroupItem value="PAYABLE" aria-label="Record a bill payment" className="h-16 flex flex-col gap-1">
                                <ArrowDown className="h-5 w-5 text-red-500" />
                                <span className="text-sm">A Bill (Outflow)</span>
                            </ToggleGroupItem>
                        </ToggleGroup>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle>{transactionType === 'RECEIVABLE' ? 'New Invoice Details' : 'Bill Details'}</CardTitle>
                             <CardDescription>
                                {transactionType === 'RECEIVABLE' 
                                    ? "Select a client and enter the invoice details." 
                                    : "Select a vendor and either link a payment to one of their open invoices or record a new bill."
                                }
                             </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="vendor">{transactionType === 'RECEIVABLE' ? 'Client (Payer)' : 'Vendor (Payee)'}</Label>
                                <VendorSelector
                                    vendors={vendors}
                                    selectedVendorId={vendorId}
                                    onSelectVendor={(id) => { setVendorId(id); setLinkedInvoiceId(''); setSelectedInvoiceForPayment(null); }}
                                    loading={isFormLoading}
                                />
                            </div>

                            {transactionType === 'RECEIVABLE' ? (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="invoiceId">Invoice #</Label>
                                        <Input id="invoiceId" value={nextInvoiceNumberFormatted} readOnly disabled />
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
                                     <div className="space-y-2">
                                        <Label htmlFor="category">Category</Label>
                                        <Select onValueChange={setCategory} value={category}>
                                            <SelectTrigger id="category">
                                                <SelectValue placeholder="Select a category" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {incomeTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="notes">Notes (Optional)</Label>
                                        <Textarea id="notes" placeholder="Add any relevant details..." value={notes} onChange={e => setNotes(e.target.value)} />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="space-y-2">
                                        <Label htmlFor="linked-invoice">Link Payment to Open Invoice (Optional)</Label>
                                        <Select 
                                            onValueChange={(invoiceId) => {
                                                setLinkedInvoiceId(invoiceId);
                                                const inv = openInvoicesForVendor.find(i => i.id === invoiceId);
                                                if (inv) {
                                                    setSelectedInvoiceForPayment(inv);
                                                    setPaymentAmount(inv.remainingAmount);
                                                } else {
                                                    setSelectedInvoiceForPayment(null);
                                                    setPaymentAmount('');
                                                }
                                            }}
                                            value={linkedInvoiceId}
                                            disabled={!vendorId || invoicesLoading || openInvoicesForVendor.length === 0}
                                        >
                                            <SelectTrigger id="linked-invoice">
                                                <SelectValue placeholder={!vendorId ? "Select a vendor first" : (invoicesLoading ? "Loading invoices..." : "Select an invoice to pay")} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {openInvoicesForVendor.length > 0 ? openInvoicesForVendor.map(inv => (
                                                    <SelectItem key={inv.id} value={inv.id}>
                                                        {`${inv.invoiceId} | Remaining: $${inv.remainingAmount.toLocaleString()} | Due: ${format(new Date(inv.dueDate), 'dd MMM yyyy')}`}
                                                    </SelectItem>
                                                )) : <p className="p-4 text-sm text-muted-foreground">No open invoices for this vendor.</p>}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground">If you're paying a specific invoice you've received from this vendor, select it here.</p>
                                    </div>
                                    
                                     {selectedInvoiceForPayment && (
                                        <div className="space-y-2">
                                            <Label htmlFor="paymentAmount">Payment Amount</Label>
                                            <Input 
                                                id="paymentAmount" 
                                                type="number"
                                                value={paymentAmount}
                                                onChange={e => setPaymentAmount(parseFloat(e.target.value) || '')}
                                                placeholder={`Max: $${selectedInvoiceForPayment.remainingAmount.toLocaleString()}`}
                                            />
                                        </div>
                                    )}

                                    <div className="relative my-4">
                                        <div className="absolute inset-0 flex items-center">
                                            <span className="w-full border-t" />
                                        </div>
                                        <div className="relative flex justify-center text-xs uppercase">
                                            <span className="bg-background px-2 text-muted-foreground">Or</span>
                                        </div>
                                    </div>

                                    <p className="text-sm text-muted-foreground -mt-2 mb-4">Record a new bill you need to pay later.</p>

                                     <div className="space-y-2">
                                        <Label htmlFor="invoiceIdFromBill">Invoice # (from bill)</Label>
                                        <Input 
                                            id="invoiceIdFromBill" 
                                            value={invoiceIdFromBill}
                                            onChange={e => setInvoiceIdFromBill(e.target.value)}
                                            placeholder="e.g. 8921-A" 
                                            disabled={!!linkedInvoiceId}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="amount">Total Amount</Label>
                                            <Input id="amount" type="number" placeholder="e.g., 250" value={totalAmount} onChange={e => setTotalAmount(parseFloat(e.target.value) || '')} disabled={!!linkedInvoiceId}/>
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
                                                     disabled={!!linkedInvoiceId}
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
                                        <Label htmlFor="category">Category</Label>
                                        <Select onValueChange={setCategory} value={category} disabled={!!linkedInvoiceId}>
                                            <SelectTrigger id="category">
                                                <SelectValue placeholder="Select a category" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {expenseTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="notes">Notes (Optional)</Label>
                                        <Textarea id="notes" placeholder="Add any relevant details..." value={notes} onChange={e => setNotes(e.target.value)} disabled={!!linkedInvoiceId}/>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                    <div className="mt-8 flex justify-end">
                        <Button type="submit" disabled={isFormLoading}>
                            {isLoading ? 'Saving...' : (transactionType === 'RECEIVABLE' ? 'Save Invoice' : 'Save Transaction')}
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );
}
