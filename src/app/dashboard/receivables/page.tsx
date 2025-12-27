
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, Eye, ArrowUpRight, ArrowDownLeft, ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import type { Receivable, Vendor, Payment } from '@/lib/types';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { query, collection, where } from 'firebase/firestore';
import { format, isPast, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';
import { useVendor } from '@/contexts/VendorContext';

const statusStyles: { [key: string]: string } = {
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
};

const typeStyles: { [key: string]: string } = {
    RECEIVABLE: 'text-green-600 dark:text-green-400',
    PAYABLE: 'text-red-600 dark:text-red-400',
}


type VendorLedgerEntry = {
    vendor: Vendor;
    transactions: Receivable[];
    netPosition: number;
    totalInflow: number;
    totalOutflow: number;
};

function VendorLedgerRow({ ledgerEntry, onDelete }: { ledgerEntry: VendorLedgerEntry, onDelete: (vendorId: string, vendorName: string) => void }) {
  const router = useRouter();

  const handleRowClick = (e: React.MouseEvent, vendorId: string) => {
    // Stop propagation if the click is on the dropdown trigger or its content
    if ((e.target as HTMLElement).closest('[data-radix-dropdown-menu-trigger]') || (e.target as HTMLElement).closest('[data-radix-dropdown-menu-content]')) {
      return;
    }
    router.push(`/dashboard/vendors/${vendorId}`);
  };

  const { vendor, netPosition, totalInflow, totalOutflow } = ledgerEntry;

  return (
    <TableRow
      onClick={(e) => handleRowClick(e, vendor.id)}
      className="cursor-pointer hover:bg-muted/50"
    >
      <TableCell className="font-medium">{vendor.name}</TableCell>
      <TableCell className="font-mono text-green-600 dark:text-green-400">
        ${totalInflow.toLocaleString()}
      </TableCell>
      <TableCell className="font-mono text-red-600 dark:text-red-400">
        ${totalOutflow.toLocaleString()}
      </TableCell>
      <TableCell
        className={cn(
          'font-mono font-semibold',
          netPosition > 0 && 'text-green-600 dark:text-green-400',
          netPosition < 0 && 'text-red-600 dark:text-red-400'
        )}
      >
        {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/dashboard/vendors/${vendor.id}`)}>
              <Eye className="mr-2 h-4 w-4" /> View Details
            </DropdownMenuItem>
            <DropdownMenuItem disabled>
              <Edit className="mr-2 h-4 w-4" /> Edit Vendor
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive focus:bg-destructive/10"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(vendor.id, vendor.name);
              }}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Delete Vendor
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}


export default function ReceivablesPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const { deleteVendor, loading: isDeleting } = useVendor();

  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);

  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `receivables`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const paymentsQuery = useMemo(() => {
    if (!user) return null;
    return query(collection(firestore, 'payments'), where('ownerUid', '==', user.uid));
  }, [firestore, user]);

  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, `receivables`, user?.uid, receivablesQuery);
  const { data: payments, loading: paymentsLoading } = useCollection<Payment>(firestore, 'payments', user?.uid, paymentsQuery);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);
  
  const receivablesMap = useMemo(() => receivables.reduce((acc, r) => ({...acc, [r.id]: r}), {} as Record<string, Receivable>), [receivables]);

  const vendorLedger = useMemo<VendorLedgerEntry[]>(() => {
    if (!receivables || !vendors.length || !payments) return [];
    
    const ledgerMap: Record<string, VendorLedgerEntry> = {};

    vendors.forEach(vendor => {
        ledgerMap[vendor.id] = {
            vendor,
            transactions: [],
            netPosition: 0,
            totalInflow: 0,
            totalOutflow: 0
        };
    });

    receivables.forEach(item => {
        if (!ledgerMap[item.vendorId]) return;
        const ledgerEntry = ledgerMap[item.vendorId];
        ledgerEntry.transactions.push(item);
        
        if (item.type === 'RECEIVABLE') {
            ledgerEntry.totalInflow += item.amount;
        } else { // PAYABLE
             // This is now handled by payments, but we can keep it for bills not yet paid
            ledgerEntry.totalOutflow += item.amount;
        }
    });

    payments.forEach(payment => {
        const receivable = receivablesMap[payment.receivableId];
        if (receivable && ledgerMap[receivable.vendorId]) {
            const ledgerEntry = ledgerMap[receivable.vendorId];
             // We only add to outflow if it's not already accounted for by a PAYABLE type
            const isPayableBill = receivable.type === 'PAYABLE';
            if (!isPayableBill) {
               // This logic assumes payments are outflows.
               // For a receivable, a payment is an inflow to the user,
               // but in the context of a vendor statement, a payment recorded *by the user*
               // against an invoice *from the vendor* is an outflow.
               // The logic gets tricky. Let's simplify.
               // totalInflow = sum of all RECEIVABLE amounts
               // totalOutflow = sum of all PAYABLE amounts (bills) + all PAYMENT amounts
            }
        }
    });

    return Object.values(ledgerMap).map(entry => {
        const vendorReceivables = receivables.filter(r => r.vendorId === entry.vendor.id);
        const vendorReceivableIds = vendorReceivables.map(r => r.id);
        const vendorPayments = payments.filter(p => vendorReceivableIds.includes(p.receivableId));

        const totalInflow = vendorReceivables
            .filter(r => r.type === 'RECEIVABLE')
            .reduce((sum, r) => sum + r.amount, 0);

        const totalOutflow = vendorPayments.reduce((sum, p) => sum + p.amount, 0);

        return {
            ...entry,
            totalInflow,
            totalOutflow,
            netPosition: totalInflow - totalOutflow,
            transactions: vendorReceivables.sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime())
        }
    }).sort((a,b) => b.netPosition - a.netPosition);


  }, [receivables, vendors, payments, receivablesMap]);

  const handleDeleteRequest = (vendorId: string, vendorName: string) => {
    setVendorToDelete({ id: vendorId, name: vendorName });
  };

  const handleConfirmDelete = async () => {
    if (!user || !firestore || !vendorToDelete) return;

    try {
        await deleteVendor(vendorToDelete.id);
        toast({ title: 'Vendor Deleted', description: `Vendor "${vendorToDelete.name}" and all their transactions have been removed.`})
    } catch(error) {
      console.error("Error deleting vendor and transactions:", error);
      toast({ title: 'Error', description: 'Failed to delete vendor. Check permissions and try again.', variant: 'destructive'});
    } finally {
        setVendorToDelete(null);
    }
  };

  const isLoading = receivablesLoading || vendorsLoading || paymentsLoading;

  return (
    <>
        <div className="flex min-h-screen w-full flex-col">
        <header className="mb-8 flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-bold font-headline tracking-tight">
                Vendor Ledger
                </h1>
                <p className="text-muted-foreground">
                A vendor-wise breakdown of all your inflows and outflows.
                </p>
            </div>
            <Button asChild>
                <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
            </Button>
        </header>
        <main>
            <Card>
                <CardHeader>
                    <CardTitle>Vendor Statements</CardTitle>
                    <CardDescription>
                    Click on a vendor to see their detailed transaction history.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Vendor</TableHead>
                                <TableHead>Total Inflow</TableHead>
                                <TableHead>Total Outflow</TableHead>
                                <TableHead>Net Position</TableHead>
                                <TableHead className="w-[80px] text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        Loading vendor statements...
                                    </TableCell>
                            </TableRow>
                            ) : vendorLedger.length > 0 ? (
                                vendorLedger.map((entry) => (
                                <VendorLedgerRow key={entry.vendor.id} ledgerEntry={entry} onDelete={handleDeleteRequest} />
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-20 text-center text-muted-foreground">
                                        <h3 className="text-lg font-semibold text-foreground">No Transactions Yet</h3>
                                        <p className="mb-4">Get started by recording your first transaction.</p>
                                        <Button asChild>
                                            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </main>
        </div>
        <AlertDialog open={!!vendorToDelete} onOpenChange={(open) => !open && setVendorToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete <span className="font-semibold text-foreground">{vendorToDelete?.name}</span> and all of their associated receivables and payables.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                    {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isDeleting ? 'Deleting...' : 'Delete Vendor'}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
