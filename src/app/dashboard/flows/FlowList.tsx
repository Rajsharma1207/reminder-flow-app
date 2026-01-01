
'use client';
import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { PlusCircle, MoreVertical, Play, Archive, Trash2, Workflow, Loader2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import type { Automation } from '@/lib/types';
import { useUser, useFirebase, useCollection } from '@/firebase';
import { deleteAutomation, updateAutomationStatus } from '@/firebase/firestore/automations';
import { collection, query, where } from 'firebase/firestore';


const statusStyles: { [key in Automation['status']]: string } = {
    Active: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-500/50',
    Archived: 'bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300 border-gray-500/50',
};


function FlowSkeleton() {
    return (
        <div className="text-center py-12 text-muted-foreground">
            <Workflow className="mx-auto h-12 w-12 mb-4 animate-pulse" />
            <h3 className="text-lg font-semibold text-foreground">Loading Automations...</h3>
            <p>Please wait while we fetch your templates.</p>
        </div>
    )
}

export default function FlowList() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const automationsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'automations'), where('ownerUid', '==', user.uid));
  }, [firestore, user]);
  const { data: automations, loading } = useCollection<Automation>(automationsQuery);

  const sortedAutomations = useMemo(() => {
    if (!automations) return [];
    return [...automations].sort((a, b) => {
        if (a.createdAt && b.createdAt) {
            const timeA = a.createdAt.seconds ? a.createdAt.toMillis() : new Date(a.createdAt).getTime();
            const timeB = b.createdAt.seconds ? b.createdAt.toMillis() : new Date(b.createdAt).getTime();
            return timeB - timeA;
        }
        return 0;
    });
  }, [automations]);


  const toggleStatus = async (id: string, currentStatus: Automation['status']) => {
    if (!user) return;
    const newStatus = currentStatus === 'Active' ? 'Archived' : 'Active';
    // The useCollection hook will update the UI automatically
    await updateAutomationStatus(firestore, id, newStatus);
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    setIsDeleting(id);
    try {
        await deleteAutomation(firestore, id);
        // The UI will update automatically via the useCollection hook.
    } catch (error) {
        console.error("Failed to delete automation:", error);
    } finally {
        setIsDeleting(null);
    }
  };

  if (loading) {
      return <FlowSkeleton />;
  }

  return (
    <>
    {sortedAutomations.length > 0 ? (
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
                                <Button aria-haspopup="true" size="icon" variant="ghost" disabled={isDeleting === flow.id}>
                                    {isDeleting === flow.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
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
        <div className="text-center py-12 text-muted-foreground">
        <Workflow className="mx-auto h-12 w-12 mb-4" />
        <h3 className="text-lg font-semibold text-foreground">No Automation Templates Found</h3>
        <p>Get started by creating your first template.</p>
        <Button asChild className="mt-4">
            <Link href="/dashboard/flows/new"><PlusCircle className="mr-2 h-4 w-4" /> Create Template</Link>
        </Button>
        </div>
    )}
    </>
  );
}
