
'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { PlusCircle, MoreVertical, Play, Archive, Trash2, AlertCircle, Workflow } from 'lucide-react';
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
import type { Automation } from '@/lib/types';
import { useCollection, useUser, useFirebase } from '@/firebase';
import { deleteAutomation, updateAutomationStatus } from '@/firebase/firestore/automations';
import { query, collection, where } from 'firebase/firestore';


const statusStyles: { [key in Automation['status']]: string } = {
    Active: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-500/50',
    Archived: 'bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300 border-gray-500/50',
};


export default function AutomationsPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();

  const automationsQuery = useMemo(() => {
    if (!user) return null;
    // Query only by ownerUid to avoid needing a composite index
    return query(
      collection(firestore, `automations`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const { data: automations, loading, error } = useCollection<Automation>(firestore, `automations`, user?.uid, automationsQuery);

  // Sort on the client-side
  const sortedAutomations = useMemo(() => {
    return [...automations].sort((a, b) => {
        if (a.createdAt && b.createdAt) {
            // Firestore timestamps can be converted to milliseconds
            return b.createdAt.toMillis() - a.createdAt.toMillis();
        }
        return 0;
    });
  }, [automations]);


  const toggleStatus = (id: string, currentStatus: Automation['status']) => {
    if (!user) return;
    const newStatus = currentStatus === 'Active' ? 'Archived' : 'Active';
    updateAutomationStatus(firestore, id, newStatus);
  };

  const handleDelete = (id: string) => {
    if (!user) return;
    deleteAutomation(firestore, id);
  };


  return (
    <div className="flex min-h-screen w-full flex-col">
       <header className="mb-8 flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">
            Automation Templates
            </h1>
            <p className="text-muted-foreground">
            Create and manage your reusable reminder templates.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Template</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Templates</CardTitle>
                <CardDescription>
                These templates can be attached to receivables to send automated reminders.
                </CardDescription>
            </CardHeader>
            <CardContent>
            {loading && <p>Loading templates...</p>}
            {error && <p className='text-destructive'>Error loading templates: {error.message}</p>}
            {!loading && sortedAutomations.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Template Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Channels</TableHead>
                        <TableHead>Message Preview</TableHead>
                        <TableHead>
                            <span className="sr-only">Actions</span>
                        </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedAutomations.map(flow => (
                            <TableRow key={flow.id}>
                                <TableCell className="font-medium">{flow.name}</TableCell>
                                <TableCell>
                                    <Badge variant="outline" className={cn("font-semibold", statusStyles[flow.status])}>
                                        {flow.status}
                                    </Badge>
                                </TableCell>
                                <TableCell>{flow.channels?.join(', ') ?? ''}</TableCell>
                                <TableCell className="text-muted-foreground truncate max-w-sm">{flow.message}</TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                            <MoreVertical className="h-4 w-4" />
                                            <span className="sr-only">Toggle menu</span>
                                        </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => toggleStatus(flow.id, flow.status)}>
                                            {flow.status === 'Active' ? (
                                                <><Archive className="mr-2 h-4 w-4" /> Archive</>
                                            ) : (
                                                <><Play className="mr-2 h-4 w-4" /> Activate</>
                                            )}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => handleDelete(flow.id)}>
                                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                                        </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            ) : (
             !loading && (
              <div className="text-center py-12 text-muted-foreground">
                <Workflow className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold text-foreground">No Automation Templates Found</h3>
                <p>Get started by creating your first template.</p>
                <Button asChild className="mt-4">
                  <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Template</Link>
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
