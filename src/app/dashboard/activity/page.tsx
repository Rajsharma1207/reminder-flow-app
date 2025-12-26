
'use client';
import { useState, useMemo, useEffect } from 'react';
import { useUser, useFirebase, useCollection } from '@/firebase';
import type { Receivable, Payment, Vendor, MessageLog } from '@/lib/types';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { format, parseISO, isPast, isToday, startOfDay, endOfDay } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Search, DollarSign, MessageSquare, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';

const statusStyles: { [key: string]: string } = {
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Payment: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Sent: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Scheduled: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    Delivered: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Read: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
    Failed: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};

const typeIcons: { [key: string]: React.ElementType } = {
    Receivable: DollarSign,
    Payment: DollarSign,
    Message: MessageSquare,
};

type ActivityItem = {
    id: string;
    type: 'Receivable' | 'Payment' | 'Message';
    date: string;
    vendorName: string;
    description: string;
    amount?: number;
    status: string;
    original: Receivable | Payment | MessageLog;
};

function ActivitySkeleton() {
    return (
        <div className="space-y-4">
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
    );
}

export default function ActivityPage() {
    const { firestore } = useFirebase();
    const { user } = useUser();
    const searchParams = useSearchParams();

    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('');

    useEffect(() => {
        const filter = searchParams.get('filter');
        if (filter === 'today') {
            setDateFilter('today');
        }
    }, [searchParams]);

    const receivablesQuery = useMemo(() => user ? query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
    const paymentsQuery = useMemo(() => user ? query(collection(firestore, 'payments'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
    const messageLogsQuery = useMemo(() => user ? query(collection(firestore, 'messageLogs'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
    const vendorsQuery = useMemo(() => user ? query(collection(firestore, `users/${user.uid}/vendors`)) : null, [user, firestore]);
    
    const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, 'receivables', user?.uid, receivablesQuery);
    const { data: allPayments, loading: paymentsLoading } = useCollection<Payment>(firestore, 'payments', user?.uid, paymentsQuery);
    const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(firestore, 'messageLogs', user?.uid, messageLogsQuery);
    const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, user?.uid ? `users/${user.uid}/vendors` : '', user?.uid, vendorsQuery);

    const isLoading = receivablesLoading || paymentsLoading || logsLoading || vendorsLoading;

    const vendorsMap = useMemo(() => vendors.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>), [vendors]);
    const receivablesMap = useMemo(() => receivables.reduce((acc, r) => ({ ...acc, [r.id]: r }), {} as Record<string, Receivable>), [receivables]);

    const combinedActivity = useMemo<ActivityItem[]>(() => {
        if (isLoading) return [];

        const receivableItems: ActivityItem[] = receivables.map(r => {
            const isOverdue = isPast(parseISO(r.dueDate)) && (r.remainingAmount > 0);
            return {
                id: r.id,
                type: 'Receivable',
                date: r.createdAt?.toDate?.() ? r.createdAt.toDate().toISOString() : r.dueDate,
                vendorName: vendorsMap[r.vendorId]?.name || 'Unknown',
                description: r.type === 'PAYABLE' ? `Payable of $${r.amount.toLocaleString()} created.` : `Receivable of $${r.amount.toLocaleString()} created.`,
                amount: r.amount,
                status: isOverdue ? 'Overdue' : r.status,
                original: r,
            }
        });
        
        const paymentItems: ActivityItem[] = allPayments.map(p => ({
            id: p.id,
            type: 'Payment',
            date: p.paymentDate,
            vendorName: vendorsMap[receivablesMap[p.receivableId]?.vendorId]?.name || 'Unknown',
            description: 'Payment recorded.',
            amount: p.amount,
            status: 'Payment',
            original: p,
        }));

        const messageItems: ActivityItem[] = messageLogs.map(m => ({
            id: m.id,
            type: 'Message',
            date: m.sentAt || m.timestamp,
            vendorName: vendorsMap[m.vendorId]?.name || 'Unknown',
            description: m.content,
            status: m.status,
            original: m,
        }));

        return [...receivableItems, ...paymentItems, ...messageItems]
            .sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());

    }, [isLoading, receivables, allPayments, messageLogs, vendorsMap, receivablesMap]);

    const filteredActivity = useMemo(() => {
        return combinedActivity.filter(item => {
            const matchesType = typeFilter === 'all' || item.type.toLowerCase() === typeFilter;
            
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

    return (
        <div className="flex w-full flex-col">
            <header className="mb-8">
                <h1 className="text-3xl font-bold font-headline tracking-tight">All Activity</h1>
                <p className="text-muted-foreground">A unified log of all receivables, payments, and messages.</p>
            </header>
            <main>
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
                        
                        {isLoading ? <ActivitySkeleton /> : (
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
                                                    <span className={cn(item.type === 'Payment' ? 'text-green-600' : '')}>
                                                        {item.type === 'Payment' ? '+' : ''}${item.amount.toLocaleString()}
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
                        )}
                    </CardContent>
                </Card>
            </main>
        </div>
    )
}
