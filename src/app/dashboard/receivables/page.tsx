
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, Eye, ArrowUpRight, ArrowDownLeft, ChevronDown, ChevronRight } from 'lucide-react';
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import type { Receivable, Vendor } from '@/lib/types';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { query, collection, where, doc, deleteDoc } from 'firebase/firestore';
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

export default function ReceivablesPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `receivables`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, `receivables`, user?.uid, receivablesQuery);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);

  const vendorsMap = useMemo(() => {
    return vendors.reduce((acc, vendor) => {
        acc[vendor.id] = vendor;
        return acc;
    }, {} as {[key: string]: Vendor})
  }, [vendors]);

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


  const handleDelete = (id: string) => {
    if (!user) return;
    const receivableRef = doc(firestore, 'receivables', id);
    deleteDoc(receivableRef)
    .then(() => {
        toast({ title: 'Transaction Deleted', description: 'The transaction has been removed.'})
      })
    .catch(async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: receivableRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
      toast({ title: 'Error', description: 'Failed to delete transaction.', variant: 'destructive'});
    });
  };

  const handleRowClick = (e: React.MouseEvent, receivable: Receivable) => {
    e.stopPropagation();
    router.push(`/dashboard/receivables/${receivable.id}`);
  }

  const isLoading = receivablesLoading || vendorsLoading;

  return (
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
                            <TableHead className="text-right">Net Position</TableHead>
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
                            vendorLedger.map(({ vendor, transactions, netPosition, totalInflow, totalOutflow }) => (
                                <Collapsible key={vendor.id} asChild>
                                    <React.Fragment>
                                        <CollapsibleTrigger asChild>
                                            <TableRow className="cursor-pointer hover:bg-muted/50">
                                                <TableCell>
                                                    {transactions.length > 0 && <ChevronRight className="h-4 w-4 transition-transform [&[data-state=open]]:rotate-90" />}
                                                </TableCell>
                                                <TableCell className="font-medium">{vendor.name}</TableCell>
                                                <TableCell className="font-mono text-green-600 dark:text-green-400">${totalInflow.toLocaleString()}</TableCell>
                                                <TableCell className="font-mono text-red-600 dark:text-red-400">${totalOutflow.toLocaleString()}</TableCell>
                                                <TableCell className={cn(
                                                    "text-right font-mono font-semibold",
                                                    netPosition > 0 && "text-green-600 dark:text-green-400",
                                                    netPosition < 0 && "text-red-600 dark:text-red-400"
                                                )}>
                                                    {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
                                                </TableCell>
                                            </TableRow>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent asChild>
                                            <TableRow>
                                                <TableCell colSpan={5} className="p-0">
                                                    <div className="p-4 bg-muted/50">
                                                        <h4 className="font-semibold mb-2 px-4">Transaction History for {vendor.name}</h4>
                                                        <Table>
                                                            <TableHeader>
                                                                <TableRow>
                                                                    <TableHead className="w-[50px]">Type</TableHead>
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
                                                                        <TableRow key={item.id} className="hover:bg-background" onClick={(e) => handleRowClick(e, item)}>
                                                                            <TableCell>
                                                                                {isPayable ? <ArrowDownLeft className="h-5 w-5 text-red-500" /> : <ArrowUpRight className="h-5 w-5 text-green-500" />}
                                                                            </TableCell>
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
                                                                                <Button variant="ghost" size="icon" onClick={(e) => handleRowClick(e, item)}><Eye className="h-4 w-4" /></Button>
                                                                            </TableCell>
                                                                        </TableRow>
                                                                    )
                                                                })}
                                                            </TableBody>
                                                        </Table>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        </CollapsibleContent>
                                    </React.Fragment>
                                </Collapsible>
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
  );
}

    