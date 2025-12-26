
'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, Eye } from 'lucide-react';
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

  const sortedReceivables = useMemo(() => {
    if (!receivables) return [];
    return receivables
      .filter(r => r && r.dueDate) // Filter out null/undefined items
      .map(r => {
        const isOverdue = isPast(parseISO(r.dueDate)) && r.status !== 'Received';
        return {
            ...r,
            displayStatus: isOverdue ? 'Overdue' : r.status
        }
    })
    .sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime());
  }, [receivables]);


  const handleDelete = (id: string) => {
    if (!user) return;
    const receivableRef = doc(firestore, 'receivables', id);
    deleteDoc(receivableRef)
    .then(() => {
        toast({ title: 'Receivable Deleted', description: 'The receivable has been removed.'})
      })
    .catch(async (serverError) => {
      const permissionError = new FirestorePermissionError({
        path: receivableRef.path,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
      toast({ title: 'Error', description: 'Failed to delete receivable.', variant: 'destructive'});
    });
  };

  const handleRowClick = (receivable: Receivable) => {
    router.push(`/dashboard/receivables/${receivable.id}`);
  }

  const isLoading = receivablesLoading || vendorsLoading;

  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
              Daily Accounting Hub
            </h1>
            <p className="text-muted-foreground">
              Track and manage all your income and bills.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Transactions</CardTitle>
                <CardDescription>
                A list of all pending receivables, sorted by due date.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Payer</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-[250px]">Progress</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>
                            <span className="sr-only">Actions</span>
                        </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    Loading transactions...
                                </TableCell>
                           </TableRow>
                        ) : sortedReceivables.length > 0 ? (
                            sortedReceivables.map(item => {
                            const progress = item.amount > 0 ? (item.receivedAmount / item.amount) * 100 : 0;
                            return (
                                <TableRow key={item.id} className="cursor-pointer" onClick={() => handleRowClick(item)}>
                                    <TableCell className="font-medium">{vendorsMap[item.vendorId]?.name || 'Unknown'}</TableCell>
                                    <TableCell>{format(parseISO(item.dueDate), 'PPP')}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={cn("font-semibold", statusStyles[item.displayStatus])}>
                                            {item.displayStatus === 'Overdue' && <AlertTriangle className="mr-1 h-3 w-3" />}
                                            {item.displayStatus}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Progress value={progress} className="h-2" />
                                        <span className="text-xs text-muted-foreground font-mono">{Math.round(progress)}%</span>
                                    </div>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">${item.amount.toLocaleString()}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button aria-haspopup="true" size="icon" variant="ghost" onClick={(e) => e.stopPropagation()}>
                                                    <MoreVertical className="h-4 w-4" />
                                                    <span className="sr-only">Toggle menu</span>
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={(e) => {e.stopPropagation(); handleRowClick(item)}}>
                                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                                </DropdownMenuItem>
                                                <DropdownMenuItem disabled>
                                                    <Edit className="mr-2 h-4 w-4" /> Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={(e) => {e.stopPropagation(); handleDelete(item.id)}}>
                                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            )})
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="py-20 text-center text-muted-foreground">
                                    <h3 className="text-lg font-semibold text-foreground">No Pending Transactions</h3>
                                    <p className="mb-4">Get started by recording your first transaction.</p>
                                    <div className="flex justify-center gap-4">
                                        <Button asChild>
                                            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Record Money Received</Link>
                                        </Button>
                                        <Button variant="secondary" asChild>
                                            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Record Bill to Pay</Link>
                                        </Button>
                                    </div>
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
