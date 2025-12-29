
'use client';
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  List,
  LayoutGrid,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Users,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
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
import { useVendor } from '@/contexts/VendorContext';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirebase, useCollection } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import type { Vendor, Receivable } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AddVendorButton } from './AddVendorButton';
import { parseISO } from 'date-fns';

type ViewMode = 'table' | 'card';

type VendorStatus = 'Verified' | 'Unregistered' | 'Incomplete';

const statusStyles: { [key in VendorStatus]: string } = {
    Verified: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Unregistered: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Incomplete: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
};

const statusIcons: { [key in VendorStatus]: React.ElementType } = {
    Verified: CheckCircle,
    Unregistered: AlertCircle,
    Incomplete: XCircle,
}

type VendorLedgerEntry = {
    vendor: Vendor;
    netPosition: number;
    totalInflow: number; // receivables
    totalOutflow: number; // payables
    status: VendorStatus;
};

export function VendorPageSkeleton() {
    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div className="h-8 w-48 rounded bg-muted/50 animate-pulse"></div>
                    <div className="h-8 w-24 rounded bg-muted/50 animate-pulse"></div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Total Receivable</TableHead>
                            <TableHead>Total Payable</TableHead>
                            <TableHead>Net Position</TableHead>
                            <TableHead>Status</TableHead>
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
                                <TableCell><div className="h-5 w-24 rounded bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell><div className="h-5 w-20 rounded-full bg-muted/50 animate-pulse" /></TableCell>
                                <TableCell className="text-right"><div className="h-8 w-8 ml-auto rounded bg-muted/50 animate-pulse" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

export default function VendorsPageClient() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const router = useRouter();
  const { vendors, deleteVendor, loading: vendorContextLoading } = useVendor();
  const { toast } = useToast();

  const receivablesQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid));
  }, [firestore, user?.uid]);
  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(receivablesQuery);

  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [vendorToDelete, setVendorToDelete] = useState<{id: string, name: string} | null>(null);

  const isLoading = vendorContextLoading || receivablesLoading;
  
  const vendorLedger = useMemo<VendorLedgerEntry[]>(() => {
    if (!receivables || !vendors) return [];
    
    const ledgerMap: Record<string, VendorLedgerEntry> = {};

    vendors.forEach(vendor => {
        let status: VendorStatus;
        if (vendor.gstStatus === 'Verified') {
            status = 'Verified';
        } else if (vendor.businessName) {
            status = 'Unregistered';
        } else {
            status = 'Incomplete';
        }

        ledgerMap[vendor.id] = {
            vendor,
            netPosition: 0,
            totalInflow: 0,
            totalOutflow: 0,
            status,
        };
    });

    receivables.forEach(item => {
        if (!ledgerMap[item.vendorId]) return;
        if (item.type === 'RECEIVABLE') {
            ledgerMap[item.vendorId].totalInflow += item.amount;
        } else if (item.type === 'PAYABLE') {
            ledgerMap[item.vendorId].totalOutflow += item.amount;
        }
    });

    return Object.values(ledgerMap).map(entry => ({
        ...entry,
        netPosition: entry.totalInflow - entry.totalOutflow,
    })).sort((a,b) => (a.vendor.name || '').localeCompare(b.vendor.name || ''));

  }, [receivables, vendors]);
  
  const filteredVendors = useMemo(() => {
    if (!vendorLedger) return [];
    return vendorLedger.filter(entry => 
        entry.vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.vendor.email && entry.vendor.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (entry.vendor.phone && entry.vendor.phone.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [vendorLedger, searchTerm]);

  const handleDeleteRequest = (vendorId: string, vendorName: string) => {
    setVendorToDelete({ id: vendorId, name: vendorName });
  };

  const executeDelete = async () => {
    if (!vendorToDelete) return;
    try {
        await deleteVendor(vendorToDelete.id);
        toast({
            title: "Vendor Deleted",
            description: `"${vendorToDelete.name}" has been permanently removed.`,
        });
    } catch (error) {
        console.error("Failed to delete vendor:", error);
        toast({
            title: 'Deletion Failed',
            description: 'Could not delete the vendor. Please try again.',
            variant: 'destructive',
        });
    } finally {
        setVendorToDelete(null);
    }
  }

  const handleRowClick = (e: React.MouseEvent, vendorId: string) => {
    const target = e.target as HTMLElement;
    // Prevent navigation if the click was on an interactive element inside the row
    if (target.closest('button, a, [role="menuitem"]')) {
      return;
    }
    router.push(`/dashboard/vendors/${vendorId}`);
  };


  if (isLoading) {
    return <VendorPageSkeleton />;
  }
  
  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Search vendors..." 
                    className="pl-9"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex items-center gap-1 rounded-md bg-secondary p-1">
                <Button
                    variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode('table')}
                >
                    <List className="h-4 w-4" />
                </Button>
                 <Button
                    variant={viewMode === 'card' ? 'secondary' : 'ghost'}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode('card')}
                >
                    <LayoutGrid className="h-4 w-4" />
                </Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
         {filteredVendors.length > 0 ? (
            viewMode === 'table' ? (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead className="text-right">Total Receivable</TableHead>
                            <TableHead className="text-right">Total Payable</TableHead>
                            <TableHead className="text-right">Net Position</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredVendors.map(({vendor, totalInflow, totalOutflow, netPosition, status}) => {
                          const StatusIcon = statusIcons[status];
                          return (
                            <TableRow 
                                key={vendor.id} 
                                onClick={(e) => handleRowClick(e, vendor.id)}
                                className="cursor-pointer hover:bg-muted/50"
                            >
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
                                            <AvatarFallback>{vendor.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <div className="font-medium">{vendor.name}</div>
                                            <div className="text-xs text-muted-foreground">{vendor.email}</div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>{vendor.phone}</TableCell>
                                <TableCell className="text-right font-mono text-green-600">${totalInflow.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-mono text-red-600">${totalOutflow.toLocaleString()}</TableCell>
                                <TableCell className={cn('text-right font-mono font-semibold', netPosition >= 0 ? 'text-green-600' : 'text-red-600')}>
                                    {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline" className={cn("flex items-center gap-1.5", statusStyles[status])}>
                                      <StatusIcon className="h-3 w-3" />
                                      {status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                                <MoreVertical className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/vendors/${vendor.id}`)}}>
                                                <Eye className="mr-2 h-4 w-4" /> View Ledger
                                            </DropdownMenuItem>
                                            <DropdownMenuItem disabled>
                                                <Edit className="mr-2 h-4 w-4" /> Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={(e) => {e.stopPropagation(); handleDeleteRequest(vendor.id, vendor.name)}}>
                                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                          )
                        })}
                    </TableBody>
                </Table>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredVendors.map(({vendor, netPosition, status}) => {
                      const StatusIcon = statusIcons[status];
                      return (
                        <Card key={vendor.id} onClick={(e) => handleRowClick(e, vendor.id)} className="cursor-pointer hover:bg-muted/50">
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
                                        <AvatarFallback>{vendor.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <CardTitle className="text-base">{vendor.name}</CardTitle>
                                        <p className="text-sm text-muted-foreground">{vendor.phone}</p>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-baseline">
                                    <span className="text-sm text-muted-foreground">Net Balance</span>
                                     <span className={cn('font-mono font-semibold text-lg', netPosition >= 0 ? 'text-green-600' : 'text-red-600')}>
                                        {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
                                    </span>
                                </div>
                                 <div className="flex justify-between items-center">
                                    <Badge variant="outline" className={cn("flex items-center gap-1.5", statusStyles[status])}>
                                      <StatusIcon className="h-3 w-3" />
                                      {status}
                                    </Badge>
                                    <Button variant="outline" size="sm" asChild onClick={(e) => e.stopPropagation()}>
                                        <Link href={`/dashboard/vendors/${vendor.id}`}>View Ledger</Link>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                      )
                    })}
                </div>
            )
        ) : (
             <div className="text-center py-20 text-muted-foreground">
                <Users className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold text-foreground">No Vendors Found</h3>
                <p>Get started by adding your first vendor.</p>
                <div className="mt-4">
                <AddVendorButton />
                </div>
            </div>
        )}
      </CardContent>
    </Card>
    
    <AlertDialog open={!!vendorToDelete} onOpenChange={(open) => !open && setVendorToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the vendor <span className="font-semibold text-foreground">{vendorToDelete?.name}</span> and all associated transactions.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-destructive hover:bg-destructive/90">
                Delete Vendor
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
