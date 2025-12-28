
'use client';
import { useState, useMemo, useEffect } from 'react';
import type { Receivable, Payment, Vendor, MessageLog } from '@/lib/types';
import { format, parseISO, isToday } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, DollarSign, MessageSquare, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';
import { useFirebase, useUser, useCollection } from '@/firebase';
import { useVendor } from '@/contexts/VendorContext';
import { collection, query, where } from 'firebase/firestore';

const statusStyles: { [key: string]: string } = {
    // Receivable/Payable Statuses
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',

    // Standalone Transaction Types for Badges
    'Payment Receipt': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    'Payment Made': 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',

    // Message Log Statuses
    Sent: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Scheduled: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    Delivered: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Read: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
    Failed: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};


const typeIcons: { [key: string]: React.ElementType } = {
    Receivable: DollarSign,
    Payable: DollarSign,
    'Payment Receipt': DollarSign,
    'Payment Made': DollarSign,
    Message: MessageSquare,
};

type ActivityItem = {
    id: string;
    type: 'Receivable' | 'Payable' | 'Payment Receipt' | 'Payment Made' | 'Message';
    date: string;
    vendorName: string;
    description: string;
    amount?: number;
    status: string;
    original: Receivable | Payment | MessageLog;
    direction: 'inflow' | 'outflow' | 'settlement' | 'none';
};

export function ActivitySkeleton() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Activity Feed</CardTitle>
                <CardDescription>Browse and filter all events in the system.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                        placeholder="Search by vendor, description, or status..."
                        className="pl-9 w-full"
                        disabled
                        />
                    </div>
                        <Select disabled>
                        <SelectTrigger>
                        <SelectValue placeholder="Filter by type" />
                        </SelectTrigger>
                    </Select>
                </div>
                <div className="space-y-4 pt-4">
                    {[...Array(10)].map((_, i) => (
                        <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                            <Skeleton className="h-8 w-8 rounded-full" />
                            <div className="flex-1"><Skeleton className="h-4 w-3/4" /></div>
                            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
                            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
                            <div className="w-24 text-right"><Skeleton className="h-4 w-12 ml-auto" /></div>
                            <div className="w-32 text-right"><Skeleton className="h-4 w-full" /></div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

export default function ActivityPageClient() {
    const searchParams = useSearchParams();
    const { firestore } = useFirebase();
    const { user, loading: userLoading } = useUser();
    const { vendors, loading: vendorsLoading } = useVendor();
    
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
    
    const messageLogsQuery = useMemo(() => {
        if (!firestore || !user?.uid) return null;
        return query(collection(firestore, 'messageLogs'), where('ownerUid', '==', user.uid));
    }, [firestore, user?.uid]);
    const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(messageLogsQuery);


    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('');
    
    const isLoading = userLoading || vendorsLoading || receivablesLoading || paymentsLoading || logsLoading;

    useEffect(() => {
        const filter = searchParams.get('filter');
        if (filter === 'today') {
            setDateFilter('today');
        }
    }, [searchParams]);

    const vendorsMap = useMemo(() => vendors?.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>) || {}, [vendors]);
    const receivablesMap = useMemo(() => receivables?.reduce((acc, r) => ({ ...acc, [r.id]: r }), {} as Record<string, Receivable>) || {}, [receivables]);

    const combinedActivity = useMemo<ActivityItem[]>(() => {
        if (!receivables || !allPayments || !messageLogs || !vendors) return [];
        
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
            
            // Correctly determine direction and type based on parent
            const direction = parentType === 'RECEIVABLE' ? 'settlement' : 'outflow';
            const type = parentType === 'RECEIVABLE' ? 'Payment Receipt' : 'Payment Made';

            return {
                id: p.id,
                type: type,
                date: p.paymentDate,
                vendorName: vendorsMap[parentReceivable?.vendorId]?.name || 'Unknown',
                description: type === 'Payment Receipt' ? 'Payment received against invoice' : 'Bill payment made',
                amount: p.amount,
                status: type, // Use the corrected type for status display
                original: p,
                direction: direction,
            };
        });

        const messageItems: ActivityItem[] = messageLogs.map(m => ({
            id: m.id,
            type: 'Message',
            date: m.sentAt || new Date().toISOString(),
            vendorName: vendorsMap[m.vendorId]?.name || 'Unknown',
            description: m.content,
            status: m.status,
            original: m,
            direction: 'none',
        }));

        return [...receivableItems, ...paymentItems, ...messageItems]
            .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());

    }, [receivables, allPayments, messageLogs, vendorsMap, receivablesMap, vendors]);

    const filteredActivity = useMemo(() => {
        return combinedActivity.filter(item => {
            const lowerCaseType = item.type.toLowerCase();
            const matchesType = typeFilter === 'all' || 
                (typeFilter === 'receivable' && (item.type === 'Receivable' || item.type === 'Payable')) ||
                (typeFilter === 'payment' && (item.type === 'Payment Receipt' || item.type === 'Payment Made')) ||
                (typeFilter === 'message' && item.type === 'Message');
            
            const matchesSearch = searchTerm === '' || 
                item.vendorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.status.toLowerCase().includes(searchTerm.toLowerCase());

            const itemDate = parseISO(item.date);
            const matchesDate = !dateFilter || 
                (dateFilter === 'today' && isToday(itemDate));

            return matchesType && matchesSearch && matchesDate;
        });
    }, [combinedActivity, searchTerm, typeFilter, dateFilter]);
    
    if (isLoading) {
        return <ActivitySkeleton />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Activity Feed</CardTitle>
                <CardDescription>Browse and filter all events in the system.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                        placeholder="Search by vendor, description, or status..."
                        className="pl-9 w-full"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                        <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger>
                        <SelectValue placeholder="Filter by type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="receivable">Receivables/Payables</SelectItem>
                            <SelectItem value="payment">Payments</SelectItem>
                            <SelectItem value="message">Messages</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Date</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                    {filteredActivity.length > 0 ? filteredActivity.map(item => {
                        const TypeIcon = typeIcons[item.type];
                        
                        return (
                            <TableRow key={`${item.type}-${item.id}`}>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        {TypeIcon && <TypeIcon className="h-4 w-4 text-muted-foreground" />}
                                        <span className="font-medium">{item.type}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="font-medium">{item.vendorName}</TableCell>
                                <TableCell className="text-muted-foreground truncate max-w-xs">{item.description}</TableCell>
                                <TableCell className="text-right font-mono">
                                    {item.amount !== undefined ? (
                                        <span className={cn(
                                            item.direction === 'inflow' && 'text-green-600',
                                            item.direction === 'outflow' && 'text-red-600',
                                            item.direction === 'settlement' && 'text-blue-600'
                                        )}>
                                            {item.direction === 'inflow' ? '+' : (item.direction === 'outflow' ? '-' : '')}${item.amount.toLocaleString()}
                                        </span>
                                    ) : '-'}
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline" className={cn("font-semibold", statusStyles[item.status])}>
                                        {item.status === 'Overdue' && <AlertTriangle className="mr-1 h-3 w-3" />}
                                        {item.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right text-muted-foreground">{format(parseISO(item.date), 'PP p')}</TableCell>
                            </TableRow>
                        )
                    }) : (
                        <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center">No activity found.</TableCell>
                        </TableRow>
                    )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}

    