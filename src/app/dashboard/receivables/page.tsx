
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
import type { Receivable, Vendor } from '@/lib/types';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { query, collection, where, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { format, isPast, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Progress } from '@/components/ui/progress';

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
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const handleRowClick = (e: React.MouseEvent, receivableId: string) => {
    e.stopPropagation();
    router.push(`/dashboard/receivables/${receivableId}`);
  }
  
  const handleDropdownClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const { vendor, transactions, netPosition, totalInflow, totalOutflow } = ledgerEntry;

  return (
    <React.Fragment>
      <TableRow onClick={() => setIsOpen(!isOpen)} className="cursor-pointer hover:bg-muted/50">
          <TableCell className="w-[50px]">
            {transactions.length > 0 && <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />}
          </TableCell>
          <TableCell className="font-medium">{vendor.name}</TableCell>
          <TableCell className="font-mono text-green-600 dark:text-green-400">${totalInflow.toLocaleString()}</TableCell>
          <TableCell className="font-mono text-red-600 dark:text-red-400">${totalOutflow.toLocaleString()}</TableCell>
          <TableCell className={cn(
              "font-mono font-semibold",
              netPosition > 0 && "text-green-600 dark:text-green-400",
              netPosition < 0 && "text-red-600 dark:text-red-400"
          )}>
              {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
          </TableCell>
          <TableCell className="text-right" onClick={handleDropdownClick}>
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
                        onClick={() => onDelete(vendor.id, vendor.name)}
                    >
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Vendor
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
          </TableCell>
      </TableRow>
      {isOpen && transactions.length > 0 && (
         <TableRow>
            <TableCell colSpan={6} className="p-0 bg-muted/20">
                <div className="p-4">
                    <h4 className="font-semibold mb-2 px-4">Transaction History for {vendor.name}</h4>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[50px]">Type</TableHead>
                                <TableHead>Invoice #</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[200px]">Progress</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead><span className="sr-only">Actions</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {transactions.map(item => {
                                const progress = item.amount > 0 ? (item.receivedAmount / item.amount) * 100 : (item.status === 'Paid' ? 100 : 0);
                                const isPayable = item.type === 'PAYABLE';
                                const isOverdue = isPast(parseISO(item.dueDate)) && item.status !== 'Received' && item.status !== 'Paid';
                                const displayStatus = isOverdue ? 'Overdue' : item.status;
                                return (
                                    <TableRow key={item.id} className="hover:bg-background cursor-pointer" onClick={(e) => handleRowClick(e, item.id)}>
                                        <TableCell>
                                            {isPayable ? <ArrowDownLeft className="h-5 w-5 text-red-500" /> : <ArrowUpRight className="h-5 w-5 text-green-500" />}
                                        </TableCell>
                                        <TableCell className="font-mono text-muted-foreground">{item.invoiceId || 'N/A'}</TableCell>
                                        <TableCell>{format(parseISO(item.dueDate), 'PPP')}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("font-semibold", statusStyles[displayStatus])}>
                                                {displayStatus === 'Overdue' && <AlertTriangle className="mr-1 h-3 w-3" />}
                                                {displayStatus}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Progress value={progress} className="h-2" />
                                                <span className="text-xs text-muted-foreground font-mono">{Math.round(progress)}%</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className={cn("text-right font-mono", typeStyles[item.type])}>
                                            {isPayable ? '-' : ''}${item.amount.toLocaleString()}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" onClick={(e) => handleRowClick(e, item.id)}><Eye className="h-4 w-4" /></Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>
                </div>
            </TableCell>
        </TableRow>
      )}
    </React.Fragment>
  );
}


export default function ReceivablesPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);


  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `receivables`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, `receivables`, user?.uid, receivablesQuery);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);

  const vendorLedger = useMemo<VendorLedgerEntry[]>(() => {
    if (!receivables || !vendors.length) return [];
    
    const ledgerMap: Record<string, VendorLedgerEntry> = {};

    // Initialize ledger with all vendors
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
        } else {
            ledgerEntry.totalOutflow += item.amount;
        }
    });

    return Object.values(ledgerMap).map(entry => ({
        ...entry,
        netPosition: entry.totalInflow - entry.totalOutflow,
        transactions: entry.transactions.sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime())
    })).sort((a,b) => b.netPosition - a.netPosition);

  }, [receivables, vendors]);

  const handleDeleteRequest = (vendorId: string, vendorName: string) => {
    setVendorToDelete({ id: vendorId, name: vendorName });
  };

  const handleDeleteVendor = async () => {
    if (!user || !firestore || !vendorToDelete) return;
    
    setIsDeleting(true);

    const vendorRef = doc(firestore, 'users', user.uid, 'vendors', vendorToDelete.id);
    // Find all receivables associated with this vendor
    const receivablesToDelete = receivables.filter(r => r.vendorId === vendorToDelete.id);

    const batch = writeBatch(firestore);

    // Delete the vendor document
    batch.delete(vendorRef);

    // Delete all associated receivables
    receivablesToDelete.forEach(receivable => {
        const receivableRef = doc(firestore, 'receivables', receivable.id);
        batch.delete(receivableRef);
    });
    
    try {
        await batch.commit();
        toast({ title: 'Vendor Deleted', description: `Vendor "${vendorToDelete.name}" and all their transactions have been removed.`})
    } catch(serverError) {
      console.error("Error deleting vendor and transactions:", serverError);
      const permissionError = new FirestorePermissionError({
        path: vendorRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
      toast({ title: 'Error', description: 'Failed to delete vendor. Check permissions and try again.', variant: 'destructive'});
    } finally {
        setVendorToDelete(null);
        setIsDeleting(false);
    }
  };

  const isLoading = receivablesLoading || vendorsLoading;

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
                                <TableHead className="w-[50px]"></TableHead>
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
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        Loading vendor statements...
                                    </TableCell>
                            </TableRow>
                            ) : vendorLedger.length > 0 ? (
                                vendorLedger.map((entry) => (
                                <VendorLedgerRow key={entry.vendor.id} ledgerEntry={entry} onDelete={handleDeleteRequest} />
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="py-20 text-center text-muted-foreground">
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
                <AlertDialogAction onClick={handleDeleteVendor} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                    {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isDeleting ? 'Deleting...' : 'Delete Vendor'}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
