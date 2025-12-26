
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Send,
  AlertTriangle,
  Clock,
  PlusCircle,
  Users,
  Upload,
  Receipt,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock3,
  Mail,
  MessageCircle,
  Bell
} from 'lucide-react';
import { useCollection, useUser, useFirebase } from '@/firebase';
import type { Automation, MessageLog, Vendor, Receivable } from '@/lib/types';
import { isToday, format, isPast, add, isThisWeek, parseISO } from 'date-fns';
import { useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { collection, query, where, orderBy } from 'firebase/firestore';


const statusStyles: { [key: string]: string } = {
  Sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
  Scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
  Delivered: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
  Read: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
  Failed: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
};

const statusIcons: { [key: string]: React.ElementType } = {
    Sent: Send,
    Scheduled: Clock3,
    Delivered: CheckCircle2,
    Read: CheckCircle2,
    Failed: XCircle,
};

const channelIcons: { [key: string]: React.ElementType } = {
    Email: Mail,
    SMS: MessageCircle,
    WhatsApp: MessageCircle,
}


function DashboardSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4 md:gap-8">
       <Card>
        <CardHeader>
            <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="flex gap-4">
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-40" />
        </CardContent>
       </Card>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-1/4 mt-2" />
              <Skeleton className="h-3 w-full mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
        <Card>
            <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                An overview of the latest messages.
                </CardDescription>
            </CardHeader>
            <CardContent>
            <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-2 rounded-md">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="flex-1">
                    <Skeleton className="h-4 w-1/3" />
                    </div>
                    <Skeleton className="h-4 w-1/6" />
                    <Skeleton className="h-4 w-1/6" />
                    <Skeleton className="h-4 w-1/6" />
                </div>
                ))}
            </div>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Upcoming Receivables</CardTitle>
                <CardDescription>
                Payments you are expecting to receive soon.
                </CardDescription>
            </CardHeader>
             <CardContent>
                <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <div className="flex-1">
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-3 w-1/3 mt-1" />
                        </div>
                        <Skeleton className="h-4 w-1/4" />
                    </div>
                ))}
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { firestore } = useFirebase();
  const { user } = useUser();
  const router = useRouter();

  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    return query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid));
  }, [user, firestore]);
  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, 'receivables', user?.uid, receivablesQuery);
  
  const messageLogsQuery = useMemo(() => {
    if (!user) return null;
    return query(collection(firestore, 'messageLogs'), where('ownerUid', '==', user.uid));
  }, [user, firestore]);
  const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(firestore, `messageLogs`, user?.uid, messageLogsQuery);
  
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`, user?.uid);

  const isLoading = receivablesLoading || logsLoading || vendorsLoading;

  const vendorsMap = useMemo(() => {
    if (isLoading) return {};
    return vendors.reduce((acc, vendor) => {
      acc[vendor.id] = vendor;
      return acc;
    }, {} as Record<string, Vendor>);
  }, [vendors, isLoading]);

  const upcomingReceivables = useMemo(() => {
    if (isLoading) return [];
    return receivables
      .filter(r => r.status === 'Pending' && !isPast(new Date(r.dueDate)))
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5)
  }, [receivables, isLoading]);

  const stats = useMemo(() => {
    if (isLoading) {
      return { totalOverdue: 0, expectedThisWeek: 0, messagesSentToday: 0, failedMessages: 0 };
    }
    const totalOverdue = receivables.reduce((acc, r) => {
        if (r.status === 'Overdue') {
            return acc + (r.remainingAmount || 0);
        }
        return acc;
    }, 0);

    const expectedThisWeek = receivables.reduce((acc, r) => {
        if (r.status === 'Pending' && isThisWeek(new Date(r.dueDate), { weekStartsOn: 1 })) {
            return acc + (r.amount || 0);
        }
        return acc;
    }, 0);
    
    const messagesSentToday = messageLogs.filter(
        log => log.sentAt && isToday(parseISO(log.sentAt))
    ).length;

    const failedMessages = messageLogs.filter(log => log.status === 'Failed').length;

    return { totalOverdue, expectedThisWeek, messagesSentToday, failedMessages };
  }, [receivables, messageLogs, isLoading]);

  const recentActivity = useMemo(() => {
    if (isLoading) return [];
    return messageLogs
      .sort((a, b) => {
          const timeA = a.sentAt ? parseISO(a.sentAt).getTime() : 0;
          const timeB = b.sentAt ? parseISO(b.sentAt).getTime() : 0;
          return timeB - timeA;
      })
      .slice(0, 5)
      .map(log => ({
          ...log,
          vendor: vendorsMap[log.vendorId]
      }))
  }, [messageLogs, vendorsMap, isLoading]);
  

  const summaryCards = [
    {
      label: 'Expected This Week',
      value: `$${(stats.expectedThisWeek || 0).toLocaleString()}`,
      icon: Receipt,
      description: 'Pending payments due this week.',
    },
    {
      label: 'Total Overdue',
      value: `$${(stats.totalOverdue || 0).toLocaleString()}`,
      icon: AlertTriangle,
      description: 'Total amount of all overdue payments.',
    },
    {
      label: 'Messages Sent Today',
      value: (stats.messagesSentToday || 0).toString(),
      icon: Send,
      description: 'Total messages sent across all channels.',
    },
    {
      label: 'Failed Messages',
      value: (stats.failedMessages || 0).toString(),
      icon: AlertCircle,
      description: 'Messages that failed to send.',
    },
  ];

  const quickActions = [
      {
          label: 'Add Receivable',
          icon: Receipt,
          href: '/dashboard/receivables/new',
          variant: 'default' as const
      },
      {
          label: 'Add New Vendor',
          icon: Users,
          href: '/dashboard/vendors',
          variant: 'outline' as const
      },
      {
        label: 'Create Template',
        icon: PlusCircle,
        href: '/dashboard/flows/new',
        variant: 'outline' as const
      },
  ]

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-headline tracking-tight">
          Good morning, {user?.displayName || 'User'}!
        </h1>
        <p className="text-muted-foreground">
          Here's your sales and reminder summary for today.
        </p>
      </header>
      <main className="flex flex-1 flex-col gap-4 md:gap-8">
        {isLoading ? (
          <DashboardSkeleton />
        ) : (
          <>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {quickActions.map(action => (
                            <Link key={action.label} href={action.href} passHref>
                                <div className={cn(
                                    'p-4 rounded-lg flex flex-col items-center justify-center text-center transition-colors h-full',
                                    action.variant === 'default' ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-background hover:bg-muted border'
                                )}>
                                    <action.icon className="h-6 w-6 mb-2" />
                                    <span className="text-sm font-medium">{action.label}</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {summaryCards.map(card => (
                <Card
                  key={card.label}
                  className="shadow-sm hover:shadow-md transition-shadow"
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      {card.label}
                    </CardTitle>
                    <card.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{card.value}</div>
                    <p className="text-xs text-muted-foreground">
                      {card.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
                <Card className="shadow-sm">
                <CardHeader className="flex flex-row items-center">
                    <div className="grid gap-2">
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>
                        An overview of the latest messages sent.
                    </CardDescription>
                    </div>
                    <Button asChild size="sm" className="ml-auto gap-1">
                    <Link href="/dashboard/activity">
                        View All
                        <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {recentActivity.length > 0 ? (
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Channel</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Time</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {recentActivity.map(log => {
                            const StatusIcon = statusIcons[log.status];
                            const ChannelIcon = channelIcons[log.channel];
                            return (
                                <TableRow key={log.id} className="cursor-pointer" onClick={() => router.push('/dashboard/activity')}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage
                                        src={log.vendor?.avatarUrl}
                                        alt={log.vendor?.name}
                                        />
                                        <AvatarFallback>
                                        {log.vendor?.name?.charAt(0) || '?'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="font-medium">
                                        {log.vendor?.name || 'Unknown'}
                                    </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {ChannelIcon && <ChannelIcon className="h-4 w-4 text-muted-foreground" />}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                    className={cn('border-none flex items-center gap-1.5', statusStyles[log.status])}
                                    >
                                    {StatusIcon && <StatusIcon className="h-3 w-3" />}
                                    {log.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right text-muted-foreground">
                                    {log.sentAt ? format(parseISO(log.sentAt), 'h:mm a') : ''}
                                </TableCell>
                                </TableRow>
                            );
                        })}
                        </TableBody>
                    </Table>
                    ) : (
                    <div className="text-center py-12 text-muted-foreground">
                        <p>No recent activity yet.</p>
                        <p className="text-sm">
                        Sent messages will appear here.
                        </p>
                    </div>
                    )}
                </CardContent>
                </Card>

                 <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle>Upcoming Receivables</CardTitle>
                        <CardDescription>Payments you are expecting to receive soon.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {upcomingReceivables.length > 0 ? (
                        <div className="space-y-4">
                            {upcomingReceivables.map(item => {
                                const vendor = vendorsMap[item.vendorId];
                                const isOverdue = isPast(new Date(item.dueDate));
                                return (
                                <div key={item.id} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50">
                                    <div className={cn("mt-1 p-2 rounded-full", isOverdue ? 'bg-red-100 dark:bg-red-900/50' : 'bg-primary/10')}>
                                        <Bell className={cn("h-4 w-4", isOverdue ? 'text-red-600' : 'text-primary')} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium">${(item.amount || 0).toLocaleString()}</p>
                                        <p className="text-xs text-muted-foreground truncate max-w-xs">
                                        From: {vendor?.name || 'Unknown'}
                                        </p>
                                    </div>
                                    <div className="text-right text-sm flex items-center gap-2">
                                        {isOverdue && (
                                            <TooltipProvider>
                                                <Tooltip>
                                                <TooltipTrigger>
                                                    <AlertCircle className="h-4 w-4 text-red-500" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>This payment is overdue.</p>
                                                </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                        <Badge variant={'outline'} className="font-normal">
                                            {format(new Date(item.dueDate), 'MMM d')}
                                        </Badge>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                        ) : (
                        <div className="text-center py-12 text-muted-foreground">
                             <p>No upcoming receivables.</p>
                             <p className="text-sm">Add a receivable to track it here.</p>
                        </div>
                        )}
                    </CardContent>
                </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
