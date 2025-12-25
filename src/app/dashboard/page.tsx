'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Send,
  AlertTriangle,
  Clock,
  CreditCard,
  Bell,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock3,
  Mail,
  MessageCircle,
  PlusCircle,
  Users,
  Upload,
} from 'lucide-react';
import { useCollection, useUser, useFirebase } from '@/firebase';
import type { Automation, MessageLog, Vendor } from '@/lib/types';
import { isToday, format, isPast, isAfter, isBefore, add } from 'date-fns';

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


const statusStyles: { [key: string]: string } = {
  Sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
  Scheduled:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
  Delivered:
    'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
  Read: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
  Failed:
    'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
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
                {[...Array(10)].map((_, i) => (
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
                <CardTitle>Today's Priorities</CardTitle>
                <CardDescription>
                Upcoming automations scheduled for today.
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

  const { data: automations, loading: automationsLoading } =
    useCollection<Automation>(firestore, `/automations`, user?.uid);

  const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(
    firestore,
    `users/${user?.uid}/messageLogs`,
    user?.uid
  );
  
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(
    firestore,
    `users/${user?.uid}/vendors`,
    user?.uid
  );

  const now = new Date();
  const scheduledTodayCount = automations.filter(a => {
    if (!a.nextExecutionAt) return false;
    const nextExecution = new Date(a.nextExecutionAt);
    return isAfter(nextExecution, now) && isBefore(nextExecution, add(now, { hours: 24 }));
  }).length;
  
  const messagesSentToday = messageLogs.filter(
    log => log.sentAt && isToday(new Date(log.sentAt))
  ).length;

  const pendingPayments = vendors.filter(
    v => v.status === 'Pending' || v.status === 'Overdue'
  ).length;

  const failedAutomations = messageLogs.filter(log => log.status === 'Failed').length;

  const recentActivity = messageLogs
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10);
  
  const todaysPriorities = automations
    .filter(a => a.nextExecutionAt && isToday(new Date(a.nextExecutionAt)))
    .sort((a, b) => new Date(a.nextExecutionAt!).getTime() - new Date(b.nextExecutionAt!).getTime())
    .slice(0, 3);

  const summaryCards = [
    {
      label: 'Messages Scheduled Today',
      value: scheduledTodayCount.toString(),
      icon: Clock,
      description: 'Automations set to run in the next 24 hours.',
    },
    {
      label: 'Messages Sent Today',
      value: messagesSentToday.toString(),
      icon: Send,
      description: 'Total messages sent across all channels.',
    },
    {
      label: 'Pending Payments',
      value: pendingPayments.toString(),
      icon: CreditCard,
      description: 'Vendors with pending or overdue status.',
    },
    {
      label: 'Failed Automations',
      value: failedAutomations.toString(),
      icon: AlertTriangle,
      description: 'Messages that failed to send.',
    },
  ];

  const quickActions = [
      {
          label: 'Add New Vendor',
          icon: Users,
          href: '/dashboard/vendors',
          variant: 'outline' as const
      },
      {
        label: 'Create Automation',
        icon: PlusCircle,
        href: '/dashboard/flows/new',
        variant: 'default' as const
      },
      {
        label: 'Import Vendors',
        icon: Upload,
        href: '/dashboard/vendors',
        variant: 'outline' as const
      }
  ]

  const isLoading = automationsLoading || logsLoading || vendorsLoading;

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
                        An overview of the latest messages sent and scheduled.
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
                                        src={log.vendor.avatarUrl}
                                        alt={log.vendor.name}
                                        />
                                        <AvatarFallback>
                                        {log.vendor.name.charAt(0)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="font-medium">
                                        {log.vendor.name}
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
                                    {format(new Date(log.timestamp), 'h:mm a')}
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
                        Create an automation to get started.
                        </p>
                    </div>
                    )}
                </CardContent>
                </Card>

                 <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle>Today's Priorities</CardTitle>
                        <CardDescription>Upcoming automations scheduled for today.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {todaysPriorities.length > 0 ? (
                        <div className="space-y-4">
                            {todaysPriorities.map(auto => {
                                const automationVendors = vendors.filter(v => auto.vendors?.includes(v.id));
                                const isOverdue = automationVendors.some(v => v.status === 'Overdue');
                                const hasExecuted = isPast(new Date(auto.nextExecutionAt!));
                                return (
                                <div key={auto.id} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50">
                                    <div className={cn("mt-1 p-2 rounded-full", isOverdue ? 'bg-red-100 dark:bg-red-900/50' : 'bg-primary/10')}>
                                        <Bell className={cn("h-4 w-4", isOverdue ? 'text-red-600' : 'text-primary')} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium">{auto.name}</p>
                                        <p className="text-xs text-muted-foreground truncate max-w-xs">
                                        Vendors: {automationVendors.map(v => v.name).join(', ') || 'None'}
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
                                                    <p>One or more vendors are overdue.</p>
                                                </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                        <Badge variant={hasExecuted ? 'secondary' : 'outline'} className="font-normal">
                                            {format(new Date(auto.nextExecutionAt!), 'h:mm a')}
                                        </Badge>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                        ) : (
                        <div className="text-center py-12 text-muted-foreground">
                             <p>No automations scheduled for today.</p>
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
