
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, Edit, Trash2, Eye, Loader2 } from 'lucide-react';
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
import { parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';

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
          netPosition >= 0 && 'text-green-600 dark:text-green-400',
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


export default function LedgerPage() {
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();
  const { deleteVendor, loading: isDeleting } = useVendor();
  
  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);

  const receivablesQuery = useMemo(() => user ? query(collection(firestore, `receivables`), where('ownerUid', '==', user.uid)) : null, [firestore, user]);
  const paymentsQuery = useMemo(() => user ? query(collection(firestore, 'payments'), where('ownerUid', '==', user.uid)) : null, [firestore, user]);
  const vendorsQuery = useMemo(() => user ? query(collection(firestore, `users/${user.uid}/vendors`)) : null, [firestore, user]);

  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, `receivables`, user?.uid, receivablesQuery);
  const { data: payments, loading: paymentsLoading } = useCollection<Payment>(firestore, 'payments', user?.uid, paymentsQuery);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid, vendorsQuery);

  const isLoading = userLoading || receivablesLoading || vendorsLoading || paymentsLoading;
  
  const vendorLedger = useMemo<VendorLedgerEntry[]>(() => {
    if (isLoading || !vendors.length) return [];
    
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
        
        if (item.type === 'RECEIVABLE') {
            ledgerMap[item.vendorId].totalInflow += item.amount;
        } else { // PAYABLE
            if (item.status === 'Paid') {
              ledgerMap[item.vendorId].totalOutflow += item.amount;
            }
        }
    });

    return Object.values(ledgerMap).map(entry => {
        const vendorReceivables = receivables.filter(r => r.vendorId === entry.vendor.id);
        
        const totalReceivedFromInvoices = vendorReceivables
            .filter(r => r.type === 'RECEIVABLE')
            .reduce((sum, r) => sum + r.receivedAmount, 0);

        const totalPaidForBills = vendorReceivables
            .filter(r => r.type === 'PAYABLE' && r.status === 'Paid')
            .reduce((sum, r) => sum + r.amount, 0);

        return {
            ...entry,
            totalInflow: totalReceivedFromInvoices,
            totalOutflow: totalPaidForBills,
            netPosition: totalReceivedFromInvoices - totalPaidForBills,
            transactions: vendorReceivables.sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime())
        }
    }).sort((a,b) => b.netPosition - a.netPosition);

  }, [receivables, vendors, payments, isLoading]);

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
                                        <div className="flex items-center justify-center">
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Loading vendor statements...
                                        </div>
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
