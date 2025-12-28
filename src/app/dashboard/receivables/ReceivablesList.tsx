
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, Eye, ArrowUpRight, ArrowDownLeft, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { format, isPast, parseISO } from 'date-fns';
import { Progress } from '@/components/ui/progress';
import { useCollection, useFirebase, useUser } from '@/firebase';
import { useVendor } from '@/contexts/VendorContext';
import { where, query, collection } from 'firebase/firestore';

const statusStyles: { [key: string]: string } = {
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
};

const typeStyles: { [key: string]: string } = {
    RECEIVABLE: 'text-green-600 dark:text-green-400',
    PAYABLE: 'text-destructive',
}

export function ReceivablesSkeleton() {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>
                        <span className="sr-only">Actions</span>
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {[...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell><div className="h-5 w-32 rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell><div className="h-5 w-20 rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell><div className="h-5 w-28 rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell className="text-right"><div className="h-5 w-16 ml-auto rounded bg-muted/50 animate-pulse" /></TableCell>
                        <TableCell><div className="h-8 w-8 ml-auto rounded bg-muted/50 animate-pulse" /></TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}

function ReceivableRow({ item, vendor, onRowClick }: { item: Receivable, vendor?: Vendor, onRowClick: () => void }) {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);

    const isOverdue = isPast(parseISO(item.dueDate)) && item.status !== 'Received' && item.status !== 'Paid';
    const status = isOverdue ? 'Overdue' : item.status;
    const progress = item.amount > 0 ? (item.receivedAmount / item.amount) * 100 : 0;

    return (
        <Collapsible asChild>
        <>
            <TableRow className="cursor-pointer" data-state={isOpen ? 'open' : 'closed'}>
                <TableCell className="py-2 px-4">
                    <div className={cn("flex items-center gap-2 font-medium", typeStyles[item.type])}>
                        {item.type === 'RECEIVABLE' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                        {item.type === 'RECEIVABLE' ? 'Receivable' : 'Payable'}
                    </div>
                </TableCell>
                <TableCell className="font-medium py-2 px-4">{vendor?.name || 'Unknown'}</TableCell>
                <TableCell className="py-2 px-4">
                    <Badge variant="outline" className={cn("font-semibold", statusStyles[status])}>
                        {status === 'Overdue' && <AlertTriangle className="mr-1 h-3 w-3" />}
                        {status}
                    </Badge>
                </TableCell>
                <TableCell className="py-2 px-4">{format(parseISO(item.dueDate), 'PP')}</TableCell>
                <TableCell className="py-2 px-4">
                    <div className="flex items-center gap-2">
                        <Progress value={progress} className="h-2 w-24" />
                        <span className="text-xs text-muted-foreground">{Math.round(progress)}%</span>
                    </div>
                </TableCell>
                <TableCell className={cn("text-right font-mono py-2 px-4", typeStyles[item.type])}>${item.amount.toLocaleString()}</TableCell>
                <TableCell className="text-right py-2 px-4">
                    <div className="flex items-center justify-end gap-2">
                         <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsOpen(!isOpen)}>
                                <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                            </Button>
                        </CollapsibleTrigger>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost" onClick={(e) => e.stopPropagation()} className="h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                            </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={(e) => {e.stopPropagation(); router.push(`/dashboard/receivables/${item.id}`)}}>
                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem disabled><Edit className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" disabled>
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </TableCell>
            </TableRow>
             <CollapsibleContent asChild>
                <tr className="bg-muted/50">
                    <td colSpan={7} className="p-0">
                         <div className="p-2 px-4">
                            <h4 className="font-semibold text-xs mb-1">Details for {item.invoiceId}</h4>
                            <p className="text-xs text-muted-foreground">
                                {item.notes || 'No additional notes.'}
                            </p>
                            <div className="text-xs mt-1">
                                <span className="font-semibold">Received:</span> ${item.receivedAmount.toLocaleString()} | <span className="font-semibold">Remaining:</span> ${item.remainingAmount.toLocaleString()}
                            </div>
                        </div>
                    </td>
                </tr>
            </CollapsibleContent>
        </>
        </Collapsible>
    )
}


export default function ReceivablesList() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { vendors, loading: vendorsLoading } = useVendor();

  const [openRow, setOpenRow] = useState<string | null>(null);

  const receivablesQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid));
  }, [firestore, user?.uid]);
  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(receivablesQuery);

  const isLoading = vendorsLoading || receivablesLoading;

  const vendorsMap = useMemo(() => {
    if (!vendors) return {};
    return vendors.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>);
  }, [vendors]);

  const sortedReceivables = useMemo(() => {
    if (!receivables) return [];
    return [...receivables].sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime());
  }, [receivables]);

  if (isLoading) {
    return <ReceivablesSkeleton />;
  }

  return (
    <>
        {sortedReceivables.length > 0 ? (
            <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead className="py-2 px-4">Type</TableHead>
                    <TableHead className="py-2 px-4">Vendor</TableHead>
                    <TableHead className="py-2 px-4">Status</TableHead>
                    <TableHead className="py-2 px-4">Due Date</TableHead>
                    <TableHead className="py-2 px-4">Progress</TableHead>
                    <TableHead className="text-right py-2 px-4">Amount</TableHead>
                    <TableHead className="text-right py-2 px-4">
                        <span className="sr-only">Actions</span>
                    </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sortedReceivables.map(item => (
                         <ReceivableRow 
                            key={item.id} 
                            item={item} 
                            vendor={vendorsMap[item.vendorId]}
                            onRowClick={() => setOpenRow(openRow === item.id ? null : item.id)}
                        />
                    ))}
                </TableBody>
            </Table>
        ) : (
            <div className="text-center py-20 text-muted-foreground">
                <h3 className="text-lg font-semibold text-foreground">No Transactions Yet</h3>
                <p className="mb-4">Get started by recording your first transaction.</p>
                <Button asChild>
                    <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
                </Button>
            </div>
        )}
    </>
  );
}
