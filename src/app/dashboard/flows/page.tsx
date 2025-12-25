
'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { PlusCircle, MoreVertical, Play, Pause, Trash2, AlertCircle, Workflow } from 'lucide-react';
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
import { query, collection, where, orderBy } from 'firebase/firestore';


const statusStyles: { [key in Automation['status']]: string } = {
    Active: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-500/50',
    Paused: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300 border-yellow-500/50',
    Error: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-500/50',
};


export default function AutomationsPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();

  const automationsQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `automations`),
      where('ownerUid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
  }, [firestore, user]);

  const { data: automations, loading, error } = useCollection<Automation>(firestore, `automations`, user?.uid, automationsQuery);

  const toggleStatus = (id: string, currentStatus: Automation['status']) => {
    if (!user) return;
    const newStatus = currentStatus === 'Active' ? 'Paused' : 'Active';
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
            Automations
            </h1>
            <p className="text-muted-foreground">
            Create and manage your automated messaging workflows.
            </p>
        </div>
        <Button asChild>
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Automation</Link>
        </Button>
      </header>
      <main>
        <Card>
            <CardHeader>
                <CardTitle>Your Automations</CardTitle>
                <CardDescription>
                A list of all automations in your account, sorted by the most recently created.
                </CardDescription>
            </CardHeader>
            <CardContent>
            {loading && <p>Loading automations...</p>}
            {error && <p className='text-destructive'>Error loading automations: {error.message}</p>}
            {!loading && automations.length > 0 ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="hidden md:table-cell">Status</TableHead>
                        <TableHead className="hidden md:table-cell">Trigger</TableHead>
                        <TableHead className="hidden lg:table-cell">Vendors</TableHead>
                        <TableHead className="hidden lg:table-cell">Last Run</TableHead>
                        <TableHead>
                            <span className="sr-only">Actions</span>
                        </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {automations.map(flow => (
                            <TableRow key={flow.id}>
                                <TableCell className="font-medium">{flow.name}</TableCell>
                                <TableCell className="hidden md:table-cell">
                                    <Badge variant="outline" className={cn("font-semibold", statusStyles[flow.status])}>
                                        {flow.status === 'Error' && <AlertCircle className="mr-1 h-3 w-3" />}
                                        {flow.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="hidden md:table-cell">{flow.triggerType}</TableCell>
                                <TableCell className="hidden lg:table-cell">{flow.vendorIds?.length || (flow.receivableId ? 1 : 0)}</TableCell>
                                <TableCell className="hidden lg:table-cell">{flow.lastExecutionAt ? new Date(flow.lastExecutionAt).toLocaleDateString() : 'N/A'}</TableCell>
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
                                                <><Pause className="mr-2 h-4 w-4" /> Pause</>
                                            ) : (
                                                <><Play className="mr-2 h-4 w-4" /> Resume</>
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
                <h3 className="text-lg font-semibold text-foreground">No Automations Found</h3>
                <p>Get started by creating your first automation.</p>
                <Button asChild className="mt-4">
                  <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Automation</Link>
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
