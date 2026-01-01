
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Bot, Workflow, ArrowDown, ArrowUp, CheckCircle, Receipt } from 'lucide-react';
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
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { format, isPast, parseISO } from 'date-fns';
import { collection, serverTimestamp, doc, runTransaction, query, where, writeBatch } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { Checkbox } from '@/components/ui/checkbox';
import { VendorSelector } from '@/components/vendors/VendorSelector';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Link from 'next/link';


const incomeTypes = ["Client Payment", "Commission", "Rent", "Loan Recovery", "Other"];
const expenseTypes = ["Software", "Marketing", "Office Supplies", "Contractor", "Other"];


export default function NewReceivableClientPage() {
    const { vendors, loading: vendorsLoading } = useVendor();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { firestore } = useFirebase();
    const { user, loading: userLoading } = useUser();
    const { profile, loading: profileLoading } = useUserProfile();
    const { toast } = useToast();

    const [transactionType, setTransactionType] = useState<'RECEIVABLE' | 'PAYABLE'>('RECEIVABLE');
    const [receivableMode, setReceivableMode] = useState<'ACCRUED_INCOME' | 'RECEIPT'>('ACCRUED_INCOME');
    const [vendorId, setVendorId] = useState<string>('');
    
    // State for PAYABLE flow
    const [linkedReceivableId, setLinkedReceivableId] = useState('');
    const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
    const [selectedReceivableForPayment, setSelectedReceivableForPayment] = useState<Receivable | null>(null);


    // State for RECEIVABLE flow & unlinked PAYABLE
    const [totalAmount, setTotalAmount] = useState<number | ''>('');
    const [dueDate, setDueDate] = useState<Date | undefined>(new Date());
    const [category, setCategory] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [isPartial, setIsPartial] = useState(false);
    const [amountPaid, setAmountPaid] = useState<number | ''>('');
    const [invoiceIdFromBill, setInvoiceIdFromBill] = useState('');
    
    const [isLoading, setIsLoading] = useState(false);
    
    const allTransactionsForVendorQuery = useMemo(() => {
        if (!firestore || !user?.uid || !vendorId) return null;
        return query(
            collection(firestore, 'receivables'),
            where('ownerUid', '==', user.uid),
            where('vendorId', '==', vendorId)
        );
    }, [firestore, user?.uid, vendorId]);
    const { data: allTransactionsForVendor, loading: invoicesLoading } = useCollection<Receivable>(allTransactionsForVendorQuery);

    const openReceivablesForVendor = useMemo(() => {
        if (!allTransactionsForVendor) return [];
        return allTransactionsForVendor.filter(inv => inv.type === 'RECEIVABLE' && inv.remainingAmount > 0);
    }, [allTransactionsForVendor]);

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
        setLinkedReceivableId('');
        setTotalAmount('');
        setDueDate(new Date());
        setCategory('');
        setNotes('');
        setIsPartial(false);
        setAmountPaid('');
        setInvoiceIdFromBill('');
        setPaymentAmount('');
        setSelectedReceivableForPayment(null);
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
            if(linkedReceivableId && selectedReceivableForPayment) {
                // Handle SETTLEMENT: payment against an existing RECEIVABLE
                const finalPaymentAmount = Number(paymentAmount);
                if (!finalPaymentAmount || finalPaymentAmount <= 0) {
                    toast({ title: 'Invalid Payment Amount', description: 'Please enter a payment amount greater than zero.', variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }
                if (finalPaymentAmount > selectedReceivableForPayment.remainingAmount) {
                     toast({ title: 'Invalid Payment Amount', description: `Payment cannot exceed the remaining invoice amount of $${selectedReceivableForPayment.remainingAmount.toLocaleString()}.`, variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }

                 try {
                    const batch = writeBatch(firestore);
                    
                    const paymentRef = doc(collection(firestore, 'payments'));
                    const newPaymentData = {
                        receivableId: selectedReceivableForPayment.id,
                        ownerUid: user.uid,
                        amount: finalPaymentAmount,
                        paymentDate: new Date().toISOString(),
                        notes: `Payment made against invoice ${selectedReceivableForPayment.invoiceId}`,
                        createdAt: serverTimestamp()
                    };
                    batch.set(paymentRef, newPaymentData);

                    const receivableRef = doc(firestore, 'receivables', selectedReceivableForPayment.id);
                    const newReceivedAmount = (selectedReceivableForPayment.receivedAmount || 0) + finalPaymentAmount;
                    const newRemainingAmount = selectedReceivableForPayment.amount - newReceivedAmount;

                    let newStatus: Receivable['status'] = 'Partially Received';
                    if (newRemainingAmount <= 0) {
                        newStatus = 'Received';
                    } else if (isPast(parseISO(selectedReceivableForPayment.dueDate))) {
                        newStatus = 'Overdue';
                    }
                    
                    const receivableUpdateData = {
                        receivedAmount: newReceivedAmount,
                        remainingAmount: newRemainingAmount,
                        status: newStatus
                    };

                    batch.update(receivableRef, receivableUpdateData);
                    
                    await batch.commit();

                    toast({ title: 'Payment Recorded!', description: `Payment of $${finalPaymentAmount.toLocaleString()} against invoice ${selectedReceivableForPayment.invoiceId} has been recorded.` });
                    router.push('/dashboard/receivables');

                } catch (error: any) {
                    console.error("Payment failed: ", error);
                    toast({ title: 'Error', description: 'Failed to record payment.', variant: 'destructive' });
                    const permissionError = new FirestorePermissionError({
                        path: `batch-payment-for-${linkedReceivableId}`,
                        operation: 'update',
                    } satisfies SecurityRuleContext);
                    errorEmitter.emit('permission-error', permissionError);
                } finally {
                    setIsLoading(false);
                }

            } else {
                 // Handle creating a new PAYABLE (Expense) and paying it immediately
                if (!totalAmount || !dueDate || !category) {
                    toast({ title: 'Please fill out all required fields for the bill.', variant: 'destructive' });
                    setIsLoading(false);
                    return;
                }
                const billRef = doc(collection(firestore, 'receivables'));
                const paymentForBillRef = doc(collection(firestore, 'payments'));

                const newBillData: Omit<Receivable, 'id'> = {
                    ownerUid: user.uid,
                    vendorId,
                    invoiceId: invoiceIdFromBill || `BILL-${Date.now()}`,
                    amount: Number(totalAmount),
                    receivedAmount: Number(totalAmount), // It's paid immediately
                    remainingAmount: 0,
                    dueDate: dueDate.toISOString(),
                    incomeType: category as Receivable['incomeType'],
                    notes,
                    status: 'Paid', // Immediately marked as Paid
                    createdAt: serverTimestamp(),
                    type: 'PAYABLE',
                };
                 try {
                    await runTransaction(firestore, async (transaction) => {
                        // Create the bill document
                        transaction.set(billRef, newBillData);
                        // Create the corresponding payment document
                        transaction.set(paymentForBillRef, {
                            receivableId: billRef.id,
                            ownerUid: user.uid,
                            amount: Number(totalAmount),
                            paymentDate: new Date().toISOString(),
                            notes: `Expense recorded: ${notes || invoiceIdFromBill}`,
                            createdAt: serverTimestamp()
                        })
                    });
                    toast({ title: 'Expense Recorded!', description: 'Your new business expense has been successfully recorded.' });
                    router.push('/dashboard/receivables');
                } catch (error: any) {
                    console.error("Transaction failed: ", error);
                    toast({ title: 'Error', description: error.message || 'Failed to add expense.', variant: 'destructive' });
                    errorEmitter.emit('permission-error', new FirestorePermissionError({ path: billRef.path, operation: 'create', requestResourceData: newBillData } satisfies SecurityRuleContext));
                } finally {
                    setIsLoading(false);
                }
            }

        } else {
            // Handle New Invoice (Inflow) - ACCRUED or RECEIPT
             if (!vendorId || !totalAmount || !dueDate || !category) {
                toast({ title: 'Please fill out all required fields.', variant: 'destructive' });
                setIsLoading(false);
                return;
            }

            if (receivableMode === 'ACCRUED_INCOME' && isPartial && (!amountPaid || Number(amountPaid) <= 0)) {
                toast({ title: 'Please enter a valid initial payment amount.', variant: 'destructive' });
                setIsLoading(false);
                return;
            }

            try {
                await runTransaction(firestore, async (transaction) => {
                    const finalAmount = Number(totalAmount);
                    
                    const userProfileRef = doc(firestore, 'users', user.uid);
                    const userProfileSnap = await transaction.get(userProfileRef);
                    if (!userProfileSnap.exists()) {
                        throw new Error("User profile not found. Cannot generate invoice number.");
                    }
                    const userProfileData = userProfileSnap.data() as UserProfile;
                    const lastInvoiceNumber = userProfileData.lastInvoiceNumber || 0;
                    const nextInvoiceNumber = lastInvoiceNumber + 1;
                    const newInvoiceId = `INV-${String(nextInvoiceNumber).padStart(3, '0')}`;
                    
                    transaction.update(userProfileRef, { lastInvoiceNumber: nextInvoiceNumber });

                    const receivableRef = doc(collection(firestore, 'receivables'));

                    let newTransactionData: Omit<Receivable, 'id'>;

                    if (receivableMode === 'RECEIPT') {
                        newTransactionData = {
                            ownerUid: user.uid,
                            vendorId,
                            invoiceId: newInvoiceId,
                            amount: finalAmount,
                            receivedAmount: finalAmount,
                            remainingAmount: 0,
                            dueDate: dueDate.toISOString(),
                            incomeType: category as Receivable['incomeType'],
                            notes,
                            status: 'Received',
                            createdAt: serverTimestamp(),
                            type: 'RECEIVABLE',
                        };
                        transaction.set(receivableRef, newTransactionData);

                        // Also create the payment document for the receipt
                        const paymentRef = doc(collection(firestore, 'payments'));
                        transaction.set(paymentRef, {
                            receivableId: receivableRef.id,
                            ownerUid: user.uid,
                            amount: finalAmount,
                            paymentDate: dueDate.toISOString(),
                            notes: 'Payment recorded at time of receipt creation.',
                            createdAt: serverTimestamp()
                        });

                    } else { // Accrued Income
                        const finalPaid = isPartial ? Number(amountPaid) : 0;
                        if (finalPaid > finalAmount) {
                            throw new Error('Initial payment cannot be greater than the total amount.');
                        }
                        const finalRemaining = finalAmount - finalPaid;

                        let status: Receivable['status'] = 'Pending';
                        if (finalRemaining <= 0) status = 'Received';
                        else if (finalPaid > 0) status = 'Partially Received';
                        else if (isPast(dueDate)) status = 'Overdue';

                        newTransactionData = {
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
                    }
                });

                toast({ title: 'Transaction Recorded!', description: 'Your new transaction has been successfully recorded.' });
                router.push('/dashboard/receivables');

            } catch (error: any) {
                console.error("Transaction failed: ", error);
                toast({ title: 'Error', description: error.message || 'Failed to add transaction. Please check permissions.', variant: 'destructive' });
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'receivables-transaction', operation: 'create' } satisfies SecurityRuleContext));
            } finally {
                setIsLoading(false);
            }
        }
    };
    
    const isFormLoading = vendorsLoading || userLoading || profileLoading || isLoading || invoicesLoading;
    
    return (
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
                    <ToggleGroupItem value="RECEIVABLE" aria-label="Record an invoice" className="h-16 flex flex-col gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                        <ArrowUp className="h-5 w-5" />
                        <span className="text-sm">An Invoice (Inflow)</span>
                    </ToggleGroupItem>
                    <ToggleGroupItem value="PAYABLE" aria-label="Record a bill payment" className="h-16 flex flex-col gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                        <ArrowDown className="h-5 w-5" />
                        <span className="text-sm">A Bill (Outflow)</span>
                    </ToggleGroupItem>
                </ToggleGroup>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{transactionType === 'RECEIVABLE' ? 'New Inflow Details' : 'New Outflow Details'}</CardTitle>
                     <CardDescription>
                        {transactionType === 'RECEIVABLE' 
                            ? "Select whether you are recording a future payment or cash you've already received." 
                            : "Select a vendor. You can either pay off an existing receivable or record a new, immediate expense."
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
                        <>
                            <div className="space-y-2">
                                <Label>Inflow Type</Label>
                                <ToggleGroup 
                                    type="single" 
                                    value={receivableMode} 
                                    onValueChange={(value: 'ACCRUED_INCOME' | 'RECEIPT') => {
                                        if (value) setReceivableMode(value);
                                    }}
                                    className="grid grid-cols-2 mt-2"
                                >
                                    <ToggleGroupItem value="ACCRUED_INCOME" aria-label="Record future payment" className="h-16 flex flex-col gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                                        <CheckCircle className="h-5 w-5" />
                                        <span className="text-sm">Accrued Income (Future Payment)</span>
                                    </ToggleGroupItem>
                                    <ToggleGroupItem value="RECEIPT" aria-label="Record money received" className="h-16 flex flex-col gap-1 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                                        <Receipt className="h-5 w-5" />
                                        <span className="text-sm">Receipt (Money Received)</span>
                                    </ToggleGroupItem>
                                </ToggleGroup>
                            </div>
                            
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
                                    <Label htmlFor="dueDate">{receivableMode === 'RECEIPT' ? 'Receipt Date' : 'Due Date'}</Label>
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
                                            <Calendar
                                                mode="single"
                                                selected={dueDate}
                                                onSelect={setDueDate}
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                            
                            {receivableMode === 'ACCRUED_INCOME' && (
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
                                <Label htmlFor="linked-receivable">Link Payment to an Open Receivable (Optional)</Label>
                                <Select 
                                    onValueChange={(receivableId) => {
                                        setLinkedReceivableId(receivableId);
                                        const receivable = openReceivablesForVendor.find(r => r.id === receivableId);
                                        if (receivable) {
                                            setSelectedReceivableForPayment(receivable);
                                            setPaymentAmount(receivable.remainingAmount);
                                        } else {
                                            setSelectedReceivableForPayment(null);
                                            setPaymentAmount('');
                                        }
                                    }}
                                    value={linkedReceivableId}
                                    disabled={!vendorId || invoicesLoading || openReceivablesForVendor.length === 0}
                                >
                                    <SelectTrigger id="linked-receivable">
                                        <SelectValue placeholder={!vendorId ? "Select a vendor first" : (invoicesLoading ? "Loading receivables..." : "Select a receivable to pay")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {openReceivablesForVendor.length > 0 ? openReceivablesForVendor.map(rec => (
                                            <SelectItem key={rec.id} value={rec.id}>
                                                {`${rec.invoiceId} | Remaining: $${rec.remainingAmount.toLocaleString()} | Due: ${format(new Date(rec.dueDate), 'dd MMM yyyy')}`}
                                            </SelectItem>
                                        )) : <p className="p-4 text-sm text-muted-foreground">No open receivables for this vendor.</p>}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-muted-foreground">If you are settling a specific receivable from this vendor, select it here.</p>
                            </div>
                            
                             {selectedReceivableForPayment && (
                                <div className="space-y-2">
                                    <Label htmlFor="paymentAmount">Payment Amount</Label>
                                    <Input 
                                        id="paymentAmount" 
                                        type="number"
                                        value={paymentAmount}
                                        onChange={e => setPaymentAmount(parseFloat(e.target.value) || '')}
                                        placeholder={`Max: $${selectedReceivableForPayment.remainingAmount.toLocaleString()}`}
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

                            <p className="text-sm text-muted-foreground -mt-2 mb-4">Record a new business expense you paid to this vendor.</p>

                             <div className="space-y-2">
                                <Label htmlFor="invoiceIdFromBill">Reference / Bill # (Optional)</Label>
                                <Input 
                                    id="invoiceIdFromBill" 
                                    value={invoiceIdFromBill}
                                    onChange={e => setInvoiceIdFromBill(e.target.value)}
                                    placeholder="e.g. Q4 Office Supplies" 
                                    disabled={!!linkedReceivableId}
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Total Amount</Label>
                                    <Input id="amount" type="number" placeholder="e.g., 250" value={totalAmount} onChange={e => setTotalAmount(parseFloat(e.target.value) || '')} disabled={!!linkedReceivableId}/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="dueDate">Payment Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            id="dueDate"
                                            className={cn(
                                            "w-full justify-start text-left font-normal",
                                            !dueDate && "text-muted-foreground"
                                            )}
                                             disabled={!!linkedReceivableId}
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
                                        </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                            <Calendar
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
                                <Label htmlFor="category">Expense Category</Label>
                                <Select onValueChange={setCategory} value={category} disabled={!!linkedReceivableId}>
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
                                <Textarea id="notes" placeholder="Add any relevant details..." value={notes} onChange={e => setNotes(e.target.value)} disabled={!!linkedReceivableId}/>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
            <div className="mt-8 flex justify-end">
                <Button type="submit" disabled={isFormLoading}>
                    {isLoading ? 'Saving...' : (transactionType === 'RECEIVABLE' ? 'Save Inflow' : 'Save Outflow')}
                </Button>
            </div>
        </form>
    );
}
