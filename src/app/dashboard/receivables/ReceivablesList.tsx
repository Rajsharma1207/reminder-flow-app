
'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, Eye, ArrowUpRight, ArrowDownLeft, ChevronDown, Loader2 } from 'lucide-react';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { where, query, collection, writeBatch, getDocs, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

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

function ReceivableRow({ item, vendor, onDelete }: { item: Receivable, vendor?: Vendor, onDelete: (item: Receivable) => void }) {
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);

    const isOverdue = isPast(parseISO(item.dueDate)) && item.status !== 'Received' && item.status !== 'Paid';
    const status = isOverdue ? 'Overdue' : item.status;
    const progress = item.amount > 0 ? (item.receivedAmount / item.amount) * 100 : 0;
    
    const handleRowClick = (e: React.MouseEvent) => {
        // Prevent navigation if the click was on an interactive element
        const target = e.target as HTMLElement;
        if (target.closest('button, a, [role="menuitem"], [data-radix-dropdown-menu-trigger], [data-radix-collapsible-trigger]')) {
          return;
        }
        router.push(`/dashboard/receivables/detail?id=${item.id}`);
    };


    return (
        <Collapsible asChild>
        <TableBody>
            <TableRow className="cursor-pointer" data-state={isOpen ? 'open' : 'closed'} onClick={handleRowClick}>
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
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}>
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
                                <DropdownMenuItem onClick={(e) => {e.stopPropagation(); router.push(`/dashboard/receivables/detail?id=${item.id}`)}}>
                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem disabled><Edit className="mr-2 h-4 w-4" /> Edit</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={(e) => {e.stopPropagation(); onDelete(item)}}>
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
        </TableBody>
        </Collapsible>
    )
}


export default function ReceivablesList() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { vendors, loading: vendorsLoading } = useVendor();
  const { toast } = useToast();
  const [itemToDelete, setItemToDelete] = useState<Receivable | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
  
  const handleDeleteRequest = (item: Receivable) => {
      setItemToDelete(item);
  }

  const handleConfirmDelete = async () => {
    if (!itemToDelete || !firestore) return;
    setIsDeleting(true);

    const batch = writeBatch(firestore);
    
    // 1. Delete the receivable document
    const receivableRef = doc(firestore, 'receivables', itemToDelete.id);
    batch.delete(receivableRef);

    try {
        // 2. Find and delete all payments associated with this receivable
        const paymentsQuery = query(collection(firestore, 'payments'), where('receivableId', '==', itemToDelete.id));
        const paymentsSnapshot = await getDocs(paymentsQuery);
        paymentsSnapshot.forEach(doc => {
            batch.delete(doc.ref);
        });

        // Commit the batch
        await batch.commit();

        toast({
            title: 'Transaction Deleted',
            description: `The transaction with ID ${itemToDelete.invoiceId} has been successfully deleted.`
        });

    } catch (error) {
        console.error("Error deleting transaction and associated payments: ", error);
        toast({
            title: 'Error',
            description: 'Could not delete the transaction. Please try again.',
            variant: 'destructive',
        });
    } finally {
        setItemToDelete(null);
        setIsDeleting(false);
    }
  };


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
                <>
                    {sortedReceivables.map(item => (
                         <ReceivableRow 
                            key={item.id} 
                            item={item} 
                            vendor={vendorsMap[item.vendorId]}
                            onDelete={handleDeleteRequest}
                        />
                    ))}
                </>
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
        
        <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the transaction with ID <span className="font-semibold text-foreground">{itemToDelete?.invoiceId}</span> and all of its associated payments.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                    {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isDeleting ? 'Deleting...' : 'Delete Transaction'}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
