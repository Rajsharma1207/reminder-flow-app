
'use client';
import { useState, useMemo, useEffect } from 'react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Search,
  History,
  Download,
  MoreVertical,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { useCollection, useUser, useFirebase } from '@/firebase';
import type { MessageLog, Vendor } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { addDays, format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { Skeleton } from '@/components/ui/skeleton';
import { query, collection, where } from 'firebase/firestore';


const statusStyles: { [key: string]: string } = {
  Sent: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
  Scheduled:
    'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
  Delivered:
    'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
  Read: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
  Failed:
    'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};

const statusOptions = ['Sent', 'Scheduled', 'Delivered', 'Read', 'Failed'];

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1"><Skeleton className="h-4 w-3/4" /></div>
            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
            <div className="w-24 text-right"><Skeleton className="h-4 w-12 ml-auto" /></div>
            <div className="w-32 text-right"><Skeleton className="h-4 w-full" /></div>
             <div className="w-10 text-right"><Skeleton className="h-8 w-8 rounded-md" /></div>
        </div>
      ))}
    </div>
  );
}


export default function ActivityPage() {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const { user } = useUser();

  const messageLogsQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `messageLogs`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const {
    data: activityLogs,
    loading: logsLoading,
    error,
  } = useCollection<MessageLog>(
    firestore,
    `messageLogs`,
    user?.uid,
    messageLogsQuery
  );

  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);

  const vendorsMap = useMemo(() => {
    return vendors.reduce((acc, vendor) => {
        acc[vendor.id] = vendor;
        return acc;
    }, {} as {[key: string]: Vendor})
  }, [vendors]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  const enrichedLogs = useMemo(() => {
    // Sort logs by date descending before further processing
    const sortedLogs = [...activityLogs].sort((a, b) => {
        const timeA = new Date(a.sentAt || a.timestamp).getTime();
        const timeB = new Date(b.sentAt || b.timestamp).getTime();
        return timeB - timeA;
    });

    return sortedLogs.map(log => ({
      ...log,
      vendor: vendorsMap[log.vendorId] || { id: log.vendorId, name: 'Unknown Vendor', avatarUrl: '' }
    }))
  }, [activityLogs, vendorsMap]);

  const filteredLogs = useMemo(() => {
    return enrichedLogs
      .filter(log => {
        const logDate = new Date(log.sentAt || log.timestamp);
        const isInDateRange =
          !dateRange ||
          !dateRange.from ||
          !dateRange.to ||
          (logDate >= dateRange.from && logDate <= dateRange.to);

        const matchesSearch =
          !searchTerm ||
          (log.vendor?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (log.message || '').toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus =
          statusFilter === 'all' || log.status === statusFilter;

        return isInDateRange && matchesSearch && matchesStatus;
      });
  }, [enrichedLogs, searchTerm, statusFilter, dateRange]);

  const handleExport = () => {
    if (filteredLogs.length === 0) {
      toast({
        title: 'No data to export',
        description: 'There are no logs matching the current filters.',
        variant: 'destructive',
      });
      return;
    }

    const headers = ['ID', 'Vendor Name', 'Message', 'Channel', 'Status', 'Timestamp', 'Error' ];
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        headers.join(','),
        ...filteredLogs.map(log =>
          [
            log.id,
            `"${log.vendor.name}"`,
            `"${log.message.replace(/"/g, '""')}"`,
            log.channel,
            log.status,
            new Date(log.sentAt || log.timestamp).toISOString(),
            `"${log.error ? log.error.replace(/"/g, '""') : ''}"`,
          ].join(',')
        ),
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'activity_logs.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Export Successful',
      description: `${filteredLogs.length} log entries have been exported.`,
    });
  };

  const handleRetry = (logId: string) => {
    // Placeholder for future implementation with Cloud Functions
    toast({
      title: 'Retrying Message...',
      description: `Request to retry message ${logId} has been sent. This requires a backend implementation.`,
    });
    console.log(`Retry requested for message log: ${logId}`);
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || dateRange;
  const loading = logsLoading || vendorsLoading;

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateRange({ from: addDays(new Date(), -30), to: new Date() });
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">
            Activity Log
          </h1>
          <p className="text-muted-foreground">
            Track the status and details of all your automated messages.
          </p>
        </div>
        <Button onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </header>
      <main className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <CardTitle>All Messages</CardTitle>
            <CardDescription>
              A complete log of every message sent, scheduled, or failed.
            </CardDescription>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by vendor or message..."
                  className="pl-9 w-full"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statusOptions.map(status => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                 <DateRangePicker
                    range={dateRange}
                    onRangeChange={setDateRange}
                    className="w-full"
                  />
                  {hasActiveFilters && (
                    <Button variant="ghost" size="icon" onClick={clearFilters}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading && <ActivitySkeleton />}
            {error && <p className="text-destructive text-center py-10">Error loading activity logs: {error.message}</p>}
            {!loading && filteredLogs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Message Preview</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sent At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <span className="font-medium">{log.vendor?.name}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-xs truncate">
                        {log.message}
                      </TableCell>
                      <TableCell>{log.channel}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            'font-normal',
                            statusStyles[log.status]
                          )}
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                        {format(new Date(log.sentAt || log.timestamp), 'PPpp')}
                      </TableCell>
                      <TableCell className="text-right">
                        {log.status === 'Failed' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                aria-haspopup="true"
                                size="icon"
                                variant="ghost"
                              >
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleRetry(log.id)}
                              >
                                <RefreshCw className="mr-2 h-4 w-4" /> Retry
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              !loading && (
                <div className="text-center py-20 text-muted-foreground">
                  <History className="mx-auto h-12 w-12 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground">
                    No Message Logs Found
                  </h3>
                  <p>Messages will appear here once automations are running.</p>
                  {activityLogs.length > 0 && <p className="mt-2 text-sm">Try adjusting or clearing your filters.</p>}
                </div>
              )
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
