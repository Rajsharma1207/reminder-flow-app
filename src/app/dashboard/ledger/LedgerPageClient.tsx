
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, Edit, Trash2, Eye, Loader2, Download, FileText, GanttChartSquare } from 'lucide-react';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { cn } from '@/lib/utils';
import type { Receivable, Vendor, Payment } from '@/lib/types';
import { useUser, useFirebase, useCollection } from '@/firebase';
import { parseISO, format, addDays } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';
import { where, collection, query } from 'firebase/firestore';
import { generateVendorStatementPDF, generateActivityReportPDF } from '@/services/pdfService';
import type { ActivityItem } from '@/app/dashboard/activity/ActivityPageClient';
import type { DateRange } from 'react-day-picker';


const typeStyles: { [key: string]: string } = {
    RECEIVABLE: 'text-green-600 dark:text-green-400',
    PAYABLE: 'text-red-600 dark:text-red-400',
}

type VendorLedgerEntry = {
    vendor: Vendor;
    transactions: Receivable[];
    payments: Payment[];
    netPosition: number;
    totalInflow: number;
    totalOutflow: number;
};

type StatementOptions = {
    type: 'invoice' | 'net';
    dateRange: DateRange;
}

function VendorLedgerRow({ ledgerEntry, onDelete, onDownloadRequest }: { ledgerEntry: VendorLedgerEntry, onDelete: (vendorId: string, vendorName: string) => void, onDownloadRequest: (vendor: Vendor) => void }) {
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
             <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDownloadRequest(vendor); }}>
                <Download className="mr-2 h-4 w-4" /> Download Statement
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/vendors/${vendor.id}?tab=business-info&edit=true`)}}>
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

export function LedgerSkeleton() {
    return (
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
                        {[...Array(5)].map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><div className="h-5 w-32 rounded bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell className="text-right"><div className="h-8 w-8 ml-auto rounded bg-muted/50 animate-pulse" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}

export default function LedgerPageClient() {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { vendors, deleteVendor, loading: vendorContextLoading } = useVendor();

  const receivablesQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid));
  }, [firestore, user?.uid]);
  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(receivablesQuery);

  const paymentsQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'payments'), where('ownerUid', '==', user.uid));
  }, [firestore, user?.uid]);
  const { data: allPayments, loading: paymentsLoading } = useCollection<Payment>(paymentsQuery);

  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);
  const [statementVendor, setStatementVendor] = useState<Vendor | null>(null);
  const [statementOptions, setStatementOptions] = useState<StatementOptions>({
      type: 'invoice',
      dateRange: { from: addDays(new Date(), -30), to: new Date() }
  });

  const isLoading = vendorContextLoading || receivablesLoading || paymentsLoading;
  
  const vendorLedger = useMemo<VendorLedgerEntry[]>(() => {
    if (!receivables || !vendors || !allPayments) return [];
    
    const ledgerMap: Record<string, VendorLedgerEntry> = {};

    vendors.forEach(vendor => {
        ledgerMap[vendor.id] = {
            vendor,
            transactions: [],
            payments: [],
            netPosition: 0,
            totalInflow: 0,
            totalOutflow: 0
        };
    });

    receivables.forEach(item => {
        if (!ledgerMap[item.vendorId]) return;
        ledgerMap[item.vendorId].transactions.push(item);

        if (item.type === 'RECEIVABLE') {
            ledgerMap[item.vendorId].totalInflow += item.amount;
        } else if (item.type === 'PAYABLE') {
            ledgerMap[item.vendorId].totalOutflow += item.amount;
        }
    });

    allPayments.forEach(payment => {
        const receivable = receivables.find(r => r.id === payment.receivableId);
        if (receivable && ledgerMap[receivable.vendorId]) {
            ledgerMap[receivable.vendorId].payments.push(payment);
        }
    });

    return Object.values(ledgerMap).map(entry => ({
        ...entry,
        netPosition: entry.totalInflow - entry.totalOutflow,
    })).sort((a,b) => b.netPosition - a.netPosition);

  }, [receivables, vendors, allPayments]);

  const handleDeleteRequest = (vendorId: string, vendorName: string) => {
    setVendorToDelete({ id: vendorId, name: vendorName });
  };
  
  const handleDownloadRequest = (vendor: Vendor) => {
    setStatementVendor(vendor);
  }

  const handleConfirmDelete = async () => {
    if (!vendorToDelete) return;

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

  const handleGenerateStatement = () => {
    if (!statementVendor) {
      toast({ title: 'Error', description: 'Could not find vendor data to generate statement.', variant: 'destructive' });
      return;
    }
    const ledgerEntry = vendorLedger.find(entry => entry.vendor.id === statementVendor.id);
    if (!ledgerEntry) {
        toast({ title: 'Error', description: 'Could not find vendor ledger data.', variant: 'destructive' });
        return;
    }

    const { vendor, transactions, payments } = ledgerEntry;
    
    // Filter transactions and payments based on the date range
    const filteredTransactions = transactions.filter(t => {
        const itemDate = parseISO(t.dueDate);
        return (!statementOptions.dateRange.from || itemDate >= statementOptions.dateRange.from) && 
               (!statementOptions.dateRange.to || itemDate <= statementOptions.dateRange.to);
    });

    const filteredTransactionIds = new Set(filteredTransactions.map(t => t.id));

    const filteredPayments = payments.filter(p => filteredTransactionIds.has(p.receivableId));
    
    const receivableItems: ActivityItem[] = filteredTransactions.map(r => ({
      id: r.id,
      type: r.type,
      date: r.dueDate,
      description: `${r.type === 'RECEIVABLE' ? 'Invoice' : 'Bill'} #${r.invoiceId}`,
      amount: r.amount,
      status: r.status,
      notes: r.notes,
      receivableId: r.id,
      vendorName: vendor.name,
      direction: r.type === 'RECEIVABLE' ? 'inflow' : 'outflow',
      original: r,
    }));
  
    const paymentItems: ActivityItem[] = filteredPayments.map(p => {
      const parentReceivable = transactions.find(r => r.id === payment.receivableId);
      const type = parentReceivable?.type === 'RECEIVABLE' ? 'Payment Receipt' : 'Payment Made';
      return {
        id: p.id,
        type: type,
        date: p.paymentDate,
        description: `Payment for Invoice #${parentReceivable?.invoiceId || 'N/A'}`,
        amount: p.amount,
        status: type,
        notes: p.notes,
        receivableId: p.receivableId,
        vendorName: vendor.name,
        direction: type === 'Payment Receipt' ? 'settlement' : 'outflow',
        original: p,
      };
    });

    const combinedActivities = [...receivableItems, ...paymentItems].sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());

    if (combinedActivities.length === 0) {
      toast({
        title: 'No Data to Export',
        description: 'This vendor has no transactions in the selected date range.',
        variant: 'destructive',
      });
      return;
    }
    
    // NOTE: PDF generation logic will be refined in the next step based on statement type.
    // For now, it uses the existing invoice-wise logic.
    generateVendorStatementPDF(vendor, combinedActivities, statementOptions.dateRange);
    setStatementVendor(null); // Close dialog
  };
  
    const handleDownloadAll = () => {
    if (!receivables || !allPayments || !vendors) {
      toast({ title: 'Data not ready', description: 'Please wait for all data to load before exporting.', variant: 'destructive' });
      return;
    }
    
    const vendorsMap = vendors.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>);
    const receivablesMap = receivables.reduce((acc, r) => ({ ...acc, [r.id]: r }), {} as Record<string, Receivable>);

    const receivableItems: ActivityItem[] = receivables.map(r => ({
        id: r.id,
        type: r.type === 'PAYABLE' ? 'Payable' : 'Receivable',
        date: r.dueDate,
        vendorName: vendorsMap[r.vendorId]?.name || 'Unknown',
        description: `${r.type === 'PAYABLE' ? 'Bill to pay to' : 'Invoice sent to'} ${vendorsMap[r.vendorId]?.name || 'Unknown'}`,
        amount: r.amount,
        status: r.status,
        original: r,
        direction: r.type === 'RECEIVABLE' ? 'inflow' : 'outflow',
    }));
    
    const paymentItems: ActivityItem[] = allPayments.map(p => {
        const parentReceivable = receivablesMap[p.receivableId];
        const parentType = parentReceivable?.type;
        
        const direction = parentType === 'RECEIVABLE' ? 'settlement' : 'outflow';
        const type = parentType === 'RECEIVABLE' ? 'Payment Receipt' : 'Payment Made';

        return {
            id: p.id,
            type: type,
            date: p.paymentDate,
            vendorName: vendorsMap[parentReceivable?.vendorId]?.name || 'Unknown',
            description: type === 'Payment Receipt' ? 'Payment received against invoice' : 'Bill payment made',
            amount: p.amount,
            status: type,
            original: p,
            direction: direction,
        };
    });

    const allActivities = [...receivableItems, ...paymentItems]
        .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
        
    if (allActivities.length === 0) {
        toast({ title: 'No Data to Export', description: 'There are no transactions to include in the report.', variant: 'destructive' });
        return;
    }

    generateActivityReportPDF(allActivities);
  };


  if (isLoading) {
    return <LedgerSkeleton />;
  }


  return (
    <>
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Vendor Statements</CardTitle>
                    <CardDescription>
                    A vendor-wise summary of the total business value of your receivables and payables.
                    </CardDescription>
                </div>
                 <Button onClick={handleDownloadAll} variant="outline">
                    <Download className="mr-2 h-4 w-4" /> Download Report
                </Button>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Total Receivables</TableHead>
                            <TableHead>Total Payables</TableHead>
                            <TableHead>Net Position</TableHead>
                            <TableHead className="w-[80px] text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {vendorLedger.length > 0 ? (
                            vendorLedger.map((entry) => (
                            <VendorLedgerRow key={entry.vendor.id} ledgerEntry={entry} onDelete={handleDeleteRequest} onDownloadRequest={handleDownloadRequest} />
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

        {/* Delete Vendor Confirmation */}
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
                <AlertDialogAction onClick={handleConfirmDelete} disabled={vendorContextLoading} className="bg-destructive hover:bg-destructive/90">
                    {vendorContextLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {vendorContextLoading ? 'Deleting...' : 'Delete Vendor'}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        {/* Download Statement Options */}
        <Dialog open={!!statementVendor} onOpenChange={(open) => !open && setStatementVendor(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Download Statement for {statementVendor?.name}</DialogTitle>
                    <DialogDescription>
                        Select the type of statement and the date range you wish to export.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className='space-y-3'>
                        <Label>Statement Type</Label>
                         <RadioGroup 
                            defaultValue={statementOptions.type} 
                            onValueChange={(val: 'invoice' | 'net') => setStatementOptions(prev => ({...prev, type: val}))}
                            className="grid grid-cols-2 gap-4"
                        >
                            <div>
                                <RadioGroupItem value="invoice" id="r1" className="peer sr-only" />
                                <Label htmlFor="r1" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                    <FileText className="mb-3 h-6 w-6" />
                                    Invoice-wise
                                    <span className="text-xs font-normal text-muted-foreground mt-1 text-center">Detailed view of each transaction.</span>
                                </Label>
                            </div>
                            <div>
                                <RadioGroupItem value="net" id="r2" className="peer sr-only" />
                                <Label htmlFor="r2" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                                    <GanttChartSquare className="mb-3 h-6 w-6" />
                                    Net Summary
                                    <span className="text-xs font-normal text-muted-foreground mt-1 text-center">Set-off view with a single net balance.</span>
                                </Label>
                            </div>
                        </RadioGroup>
                    </div>
                    <div className='space-y-3'>
                        <Label>Date Range</Label>
                        <DateRangePicker 
                            range={statementOptions.dateRange}
                            onRangeChange={(range) => setStatementOptions(prev => ({...prev, dateRange: range || {from: undefined, to: undefined}}))}
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setStatementVendor(null)}>Cancel</Button>
                    <Button onClick={handleGenerateStatement}>
                        <Download className="mr-2 h-4 w-4" />
                        Generate & Download
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    </>
  );
}

    