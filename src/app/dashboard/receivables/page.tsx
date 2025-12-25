
'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { PlusCircle, MoreVertical, AlertTriangle, Edit, Trash2, CheckCircle, Clock } from 'lucide-react';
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
import { query, collection, where, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { format, isPast, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const statusStyles: { [key: string]: string } = {
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};


export default function ReceivablesPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const { toast } = useToast();

  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    // Query only by ownerUid to avoid needing a composite index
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

  // Sort on the client-side
  const sortedReceivables = useMemo(() => {
    return [...receivables].sort((a, b) => parseISO(b.dueDate).getTime() - parseISO(a.dueDate).getTime());
  }, [receivables]);


  const handleUpdateStatus = (id: string, status: 'Pending' | 'Received') => {
    if (!user) return;
    const receivableRef = doc(firestore, 'receivables', id);
    const dataToUpdate = { status };

    updateDoc(receivableRef, dataToUpdate)
      .then(() => {
        toast({ title: 'Status Updated', description: `Receivable marked as ${status}.`})
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: receivableRef.path,
          operation: 'update',
          requestResourceData: dataToUpdate,
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({ title: 'Error', description: 'Failed to update status.', variant: 'destructive'});
    });
  };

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

  const isLoading = receivablesLoading || vendorsLoading;

  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Receivables
            </h1>
            <p className="text-muted-foreground">
            Track and manage all your expected income.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Receivable</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Receivables</CardTitle>
                <CardDescription>
                A list of all receivables, sorted by due date.
                </CardDescription>
            </CardHeader>
            <CardContent>
            {isLoading && <p>Loading receivables...</p>}
            {!isLoading && receivables.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Payer</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Income Type</TableHead>
                        <TableHead>
                            <span className="sr-only">Actions</span>
                        </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedReceivables.map(item => {
                            const vendor = vendorsMap[item.vendorId];
                            const isOverdue = isPast(new Date(item.dueDate)) && item.status === 'Pending';
                            const status = isOverdue ? 'Overdue' : item.status;
                            return (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{vendor?.name || 'Unknown'}</TableCell>
                                <TableCell>${item.amount.toLocaleString()}</TableCell>
                                <TableCell>{format(new Date(item.dueDate), 'PPP')}</TableCell>
                                <TableCell>
                                    <Badge variant="outline" className={cn("font-semibold", statusStyles[status])}>
                                        {status === 'Overdue' && <AlertTriangle className="mr-1 h-3 w-3" />}
                                        {status}
                                    </Badge>
                                </TableCell>
                                <TableCell>{item.incomeType}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                            <MoreVertical className="h-4 w-4" />
                                            <span className="sr-only">Toggle menu</span>
                                        </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'Received')}>
                                            <CheckCircle className="mr-2 h-4 w-4" /> Mark as Received
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleUpdateStatus(item.id, 'Pending')}>
                                            <Clock className="mr-2 h-4 w-4" /> Mark as Pending
                                        </DropdownMenuItem>
                                        <DropdownMenuItem disabled>
                                            <Edit className="mr-2 h-4 w-4" /> Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => handleDelete(item.id)}>
                                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                                        </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        )})}
                    </TableBody>
                </Table>
            ) : (
             !isLoading && (
              <div className="text-center py-12 text-muted-foreground">
                <h3 className="text-lg font-semibold text-foreground">No Receivables Found</h3>
                <p>Get started by adding your first receivable.</p>
                <Button asChild className="mt-4">
                  <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Receivable</Link>
                </Button>
              </div>
              )
            )}
            </CardContent>
        </Card>
      </main>
    </div>
  );
}

    