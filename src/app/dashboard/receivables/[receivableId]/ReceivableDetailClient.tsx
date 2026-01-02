
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DollarSign, Wallet, TrendingUp, TrendingDown, PlusCircle } from 'lucide-react';
import type { Receivable, Payment, Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCollection, useDoc, useFirebase, useUser } from '@/firebase';
import { collection, serverTimestamp, writeBatch, doc, query, where, addDoc, updateDoc } from 'firebase/firestore';
import { parseISO, format, isPast } from 'date-fns';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';
import { notFound } from 'next/navigation';

const statusStyles: { [key: string]: string } = {
    // Receivable/Payable Statuses
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',

    // Transaction History Types
    Invoice: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Bill: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    'Payment Receipt': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    'Payment Made': 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};


function AddPaymentForm({ receivable, onPaymentAdded }: { receivable: Receivable, onPaymentAdded: () => void }) {
    const { firestore } = useFirebase();
    const { user } = useUser();
    const { toast } = useToast();
    const [amount, setAmount] = useState<number | ''>(receivable.remainingAmount > 0 ? receivable.remainingAmount : '');
    const [paymentDate, setPaymentDate] = useState<Date | undefined>(new Date());
    const [notes, setNotes] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const maxAmount = receivable.remainingAmount;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !firestore || !paymentDate || !amount || amount <= 0) {
            toast({ title: 'Invalid input', description: 'Please enter a valid positive amount and date.', variant: 'destructive'});
            return;
        }
        if (amount > maxAmount && maxAmount > 0) {
            toast({ title: 'Invalid Amount', description: `Payment cannot exceed the remaining amount of $${maxAmount.toLocaleString()}.`, variant: 'destructive'});
            return;
        }
        
        setIsLoading(true);

        const newReceivedAmount = (receivable.receivedAmount || 0) + amount;
        const newRemainingAmount = receivable.amount - newReceivedAmount;

        let newStatus: Receivable['status'];
        if (newRemainingAmount <= 0) {
            newStatus = 'Received';
        } else if (isPast(parseISO(receivable.dueDate))) {
            newStatus = 'Overdue';
        } else {
            newStatus = 'Partially Received';
        }

        const batch = writeBatch(firestore);

        // 1. Add new payment document
        const paymentRef = doc(collection(firestore, 'payments'));
        const newPaymentData = {
            receivableId: receivable.id,
            ownerUid: user.uid,
            amount: amount,
            paymentDate: paymentDate.toISOString(),
            notes,
            createdAt: serverTimestamp()
        };
        batch.set(paymentRef, newPaymentData);

        // 2. Update the parent receivable
        const receivableRef = doc(firestore, 'receivables', receivable.id);
        const updatedReceivableData = {
            receivedAmount: newReceivedAmount,
            remainingAmount: newRemainingAmount,
            status: newStatus
        };
        batch.update(receivableRef, updatedReceivableData);

        batch.commit().then(() => {
            toast({ title: 'Payment Added', description: 'The receivable has been updated.'});
            onPaymentAdded();
        }).catch((serverError) => {
            console.error('Failed to add payment:', serverError);
            const permissionError = new FirestorePermissionError({
                path: receivableRef.path,
                operation: 'update',
                requestResourceData: updatedReceivableData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
            toast({ title: 'Error', description: 'Could not add payment. Please check permissions and try again.', variant: 'destructive'});
        }).finally(() => {
            setIsLoading(false);
        });
    };

    return (
        <form onSubmit={handleSubmit} className="grid gap-4 py-4">
            <div className="space-y-2">
                <Label htmlFor="amount">Payment Amount</Label>
                <Input
                    id="amount"
                    type="number"
                    placeholder={maxAmount > 0 ? `Max $${maxAmount.toLocaleString()}` : `e.g., 50`}
                    value={amount}
                    onChange={e => setAmount(parseFloat(e.target.value) || '')}
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="paymentDate">Payment Date</Label>
                 <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        variant={"outline"}
                        id="paymentDate"
                        className={cn(
                        "w-full justify-start text-left font-normal",
                        !paymentDate && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {paymentDate ? format(paymentDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={paymentDate}
                            onSelect={setPaymentDate}
                            initialFocus
                        />
                    </PopoverContent>
                </Popover>
            </div>
            <div className="space-y-2">
                 <Label htmlFor="notes">Notes (Optional)</Label>
                 <Input id="notes" placeholder="e.g., Bank transfer ID" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
            <Button type="submit" disabled={isLoading}>{isLoading ? "Saving..." : "Save Payment"}</Button>
        </form>
    )
}

function DetailPageSkeleton() {
    return (
        <div className="flex w-full flex-col max-w-4xl mx-auto">
            <header className="mb-8">
                <Skeleton className="h-8 w-48" />
            </header>
            <main className="flex flex-col gap-8">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-24 mb-2" />
                        <Skeleton className="h-8 w-3/4" />
                        <Skeleton className="h-5 w-1/2 mt-2" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <Skeleton className="h-2 w-full" />
                        <div className="flex justify-between mt-2">
                            <Skeleton className="h-4 w-1/4" />
                            <Skeleton className="h-4 w-1/4" />
                        </div>
                    </CardContent>
                </Card>
                <div className="grid md:grid-cols-3 gap-8">
                    {[...Array(3)].map((_, i) => (
                        <Card key={i}>
                            <CardHeader className="pb-2">
                                <Skeleton className="h-4 w-1/2" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-8 w-1/3" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-64" />
                    </CardHeader>
                    <CardContent>
                         <div className="space-y-2">
                            {[...Array(3)].map((_, i) => (
                                <div key={i} className="flex items-center gap-4 p-2 rounded-md">
                                    <Skeleton className="h-5 w-1/4" />
                                    <Skeleton className="h-5 w-1/4" />
                                    <Skeleton className="h-5 w-1/4" />
                                    <Skeleton className="h-5 w-1/4" />
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}

type HistoryItem = {
    id: string;
    date: string;
    type: 'Invoice' | 'Bill' | 'Payment Receipt' | 'Payment Made';
    notes?: string;
    amount: number;
    createdAt: any;
};

export default function ReceivableDetailClient({ receivableId }: { receivableId: string; }) {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const router = useRouter();
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isPayingBill, setIsPayingBill] = useState(false);
  const { toast } = useToast();

  const { data: receivable, loading: receivableLoading, error: receivableError } = useDoc<Receivable>(
    firestore ? doc(firestore, 'receivables', receivableId) : null
  );
  
  const vendorId = receivable?.vendorId;
  const { data: vendor, loading: vendorLoading } = useDoc<Vendor>(
    firestore && user && vendorId ? doc(firestore, `users/${user.uid}/vendors/${vendorId}`) : null
  );

  const paymentsQuery = useMemo(() => {
    if (!firestore || !user?.uid || !receivableId) return null;
    return query(
        collection(firestore, 'payments'),
        where('ownerUid', '==', user.uid),
        where('receivableId', '==', receivableId)
    );
  }, [firestore, user?.uid, receivableId]);
  const { data: payments, loading: paymentsLoading } = useCollection<Payment>(paymentsQuery);

  const isLoading = paymentsLoading || receivableLoading || vendorLoading;

  const historyItems = useMemo<HistoryItem[]>(() => {
    if (!receivable) return [];
    
    const items: HistoryItem[] = [];

    // Add original invoice/bill
    items.push({
      id: receivable.id,
      date: receivable.dueDate,
      type: receivable.type === 'RECEIVABLE' ? 'Invoice' : 'Bill',
      notes: receivable.notes || 'Original Transaction',
      amount: receivable.amount,
      createdAt: receivable.createdAt,
    });
    
    // Add all payments
    if (payments) {
      payments.forEach(payment => {
        items.push({
          id: payment.id,
          date: payment.paymentDate,
          type: receivable.type === 'RECEIVABLE' ? 'Payment Receipt' : 'Payment Made',
          notes: payment.notes,
          amount: payment.amount,
          createdAt: payment.createdAt,
        });
      });
    }

    return items.sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
  }, [receivable, payments]);

  const handlePayBill = async () => {
      if (!user || !firestore || !receivable) return;
      
      setIsPayingBill(true);
      const receivableRef = doc(firestore, 'receivables', receivable.id);
      
      const updatedData = {
          status: 'Paid' as const,
          receivedAmount: receivable.amount, // Mark as fully paid
          remainingAmount: 0,
      };

      updateDoc(receivableRef, updatedData)
        .then(() => {
            toast({ title: 'Bill Paid!', description: 'The bill has been marked as paid.'});
        })
        .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
                path: receivableRef.path,
                operation: 'update',
                requestResourceData: updatedData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
            toast({ title: 'Error', description: 'Failed to mark bill as paid. Please check permissions.', variant: 'destructive'});
        })
        .finally(() => {
            setIsPayingBill(false);
        });
  };
  
  // If data is still loading, show the skeleton.
  if (isLoading) {
    return <DetailPageSkeleton />;
  }

  // After loading, if the receivable still isn't found (and it's not due to loading),
  // then the document doesn't exist or the user doesn't have permission.
  if ((!isLoading && !receivable) || receivableError) {
      notFound();
  }

  // We can safely assume receivable and vendor exist now.
  if (!receivable || !vendor) {
    return <DetailPageSkeleton />; // Or a more specific error component
  }

  const isPayable = receivable.type === 'PAYABLE';
  const progressValue = receivable.amount > 0 ? ((receivable.receivedAmount || 0) / receivable.amount) * 100 : 0;
  const displayStatus = isPast(parseISO(receivable.dueDate)) && receivable.status !== 'Received' && receivable.status !== 'Paid' && receivable.remainingAmount > 0 ? 'Overdue' : receivable.status;


  return (
    <main className="flex flex-col gap-8">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
              <div>
                  <div className="flex items-center gap-4 mb-2">
                      <Badge variant="outline" className={cn("font-semibold", statusStyles[displayStatus])}>
                          {displayStatus}
                      </Badge>
                      <Badge variant="secondary" className="font-mono">{isPayable ? 'BILL' : receivable.invoiceId || 'N/A'}</Badge>
                  </div>
                  <CardTitle className="text-3xl font-headline tracking-tight">
                      ${receivable.amount.toLocaleString()} <span className="text-muted-foreground font-normal">{isPayable ? 'to' : 'from'} {vendor.name}</span>
                  </CardTitle>
                  <CardDescription className='mt-2'>
                      Due on {format(parseISO(receivable.dueDate), 'PPP')} &bull; {receivable.incomeType}
                  </CardDescription>
              </div>
              {isPayable ? (
                  <Button onClick={handlePayBill} disabled={isPayingBill || receivable.status === 'Paid'}>
                      {isPayingBill ? 'Processing...' : (receivable.status === 'Paid' ? 'Paid' : 'Record Payment')}
                  </Button>
              ) : (
                  <Dialog open={isAddPaymentOpen} onOpenChange={setIsAddPaymentOpen}>
                      <DialogTrigger asChild>
                          <Button disabled={receivable.status === 'Received' || receivable.status === 'Paid'}>
                              <PlusCircle className="mr-2 h-4 w-4" /> Add Payment
                          </Button>
                      </DialogTrigger>
                      <DialogContent>
                          <DialogHeader>
                              <DialogTitle>Add Payment for Invoice {receivable.invoiceId}</DialogTitle>
                              <DialogDescription>
                                  Record a new payment received for this invoice. The remaining balance will be updated automatically.
                              </DialogDescription>
                          </DialogHeader>
                          <AddPaymentForm receivable={receivable} onPaymentAdded={() => setIsAddPaymentOpen(false)} />
                      </DialogContent>
                  </Dialog>
              )}
          </div>
        </CardHeader>
        {!isPayable && (
            <CardContent className='pt-4'>
              <div className='space-y-2'>
                  <Progress value={progressValue} className="h-2" />
                  <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Received: ${receivable.receivedAmount.toLocaleString()}</span>
                      <span>Remaining: ${receivable.remainingAmount.toLocaleString()}</span>
                  </div>
              </div>
            </CardContent>
        )}
         {receivable.notes && (
              <CardContent>
                  <div className="mt-4 text-sm text-muted-foreground border-l-2 pl-4 italic">
                      {receivable.notes}
                  </div>
              </CardContent>
          )}
      </Card>
      
      <div className="grid md:grid-cols-3 gap-8">
           <Card>
              <CardHeader className='flex-row justify-between items-center pb-2'>
                  <CardTitle className='text-sm font-medium'>Total Amount</CardTitle>
                  <Wallet className='h-4 w-4 text-muted-foreground' />
              </CardHeader>
              <CardContent>
                  <p className="text-2xl font-bold">${receivable.amount.toLocaleString()}</p>
              </CardContent>
          </Card>
          <Card>
              <CardHeader className='flex-row justify-between items-center pb-2'>
                  <CardTitle className='text-sm font-medium'>Amount {isPayable ? 'Paid' : 'Received'}</CardTitle>
                  <TrendingUp className='h-4 w-4 text-green-500' />
              </CardHeader>
              <CardContent>
                  <p className="text-2xl font-bold">${receivable.receivedAmount.toLocaleString()}</p>
              </CardContent>
          </Card>
           <Card>
              <CardHeader className='flex-row justify-between items-center pb-2'>
                  <CardTitle className='text-sm font-medium'>Amount Remaining</CardTitle>
                  <TrendingDown className='h-4 w-4 text-red-500' />
              </CardHeader>
              <CardContent>
                  <p className="text-2xl font-bold">${receivable.remainingAmount.toLocaleString()}</p>
              </CardContent>
          </Card>
      </div>


      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>
            A complete log of every transaction for this {isPayable ? 'bill' : 'invoice'}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historyItems.length > 0 ? historyItems.map(item => {
                const isSettlement = item.type === 'Payment Receipt';
                const isInflow = item.type === 'Invoice';
                const isOutflow = item.type === 'Bill' || item.type === 'Payment Made';

                return (
                    <TableRow key={item.id}>
                        <TableCell className='font-medium'>{format(parseISO(item.date), 'PPP')}</TableCell>
                        <TableCell>
                            <Badge variant="outline" className={cn(statusStyles[item.type])}>
                                {item.type}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{item.notes || '-'}</TableCell>
                        <TableCell className={cn(
                            "text-right font-mono", 
                            isInflow && 'text-green-600', 
                            isOutflow && 'text-red-600',
                            isSettlement && 'text-blue-600'
                        )}>
                            {isInflow ? '+' : (isOutflow ? '-' : '')}${item.amount.toLocaleString()}
                        </TableCell>
                    </TableRow>
                )
              }) : (
                  <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                          No transaction history found for this {isPayable ? 'bill' : 'invoice'} yet.
                      </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
