
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Send,
  AlertTriangle,
  Users,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock3,
  Mail,
  MessageCircle,
  Bot,
  TrendingUp,
  HeartPulse,
  Trophy,
} from 'lucide-react';
import { useCollection, useUser, useFirebase } from '@/firebase';
import type { MessageLog, Vendor, Receivable, Payment } from '@/lib/types';
import { isToday, format, isPast, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, startOfDay } from 'date-fns';
import React, { useState, useMemo, useEffect } from 'react';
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
import { collection, query, where } from 'firebase/firestore';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { forecastRevenue } from '@/ai/flows/forecast-revenue';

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

type LeaderboardPeriod = 'day' | 'month' | 'year';

function DashboardSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4 md:gap-8">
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

  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>('month');
  const [forecast, setForecast] = useState<{amount: number, reasoning: string} | null>(null);
  const [isForecastLoading, setIsForecastLoading] = useState(true);

  // Memoized queries
  const receivablesQuery = useMemo(() => user ? query(collection(firestore, 'receivables'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
  const paymentsQuery = useMemo(() => user ? query(collection(firestore, 'payments'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
  const messageLogsQuery = useMemo(() => user ? query(collection(firestore, 'messageLogs'), where('ownerUid', '==', user.uid)) : null, [user, firestore]);
  const vendorsQuery = useMemo(() => user ? query(collection(firestore, `users/${user.uid}/vendors`)) : null, [user, firestore]);

  // Data fetching hooks
  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(firestore, 'receivables', user?.uid, receivablesQuery);
  const { data: payments, loading: paymentsLoading } = useCollection<Payment>(firestore, 'payments', user?.uid, paymentsQuery);
  const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(firestore, 'messageLogs', user?.uid, messageLogsQuery);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user.uid}/vendors`, user?.uid, vendorsQuery);

  const isLoading = receivablesLoading || paymentsLoading || logsLoading || vendorsLoading;

  const vendorsMap = useMemo(() => vendors.reduce((acc, v) => ({ ...acc, [v.id]: v }), {} as Record<string, Vendor>), [vendors]);

  useEffect(() => {
    if (!isLoading && payments.length > 0) {
      setIsForecastLoading(true);
      const historicalData = payments.map(p => ({
        date: p.paymentDate,
        amount: p.amount,
      }));
      forecastRevenue({ historicalPayments: historicalData })
        .then(setForecast)
        .catch(console.error)
        .finally(() => setIsForecastLoading(false));
    } else if (!isLoading) {
      setIsForecastLoading(false);
    }
  }, [isLoading, payments]);

  const stats = useMemo(() => {
    if (isLoading) return { dailyCashFlow: 0, accountHealth: 0 };
    
    // Inflows from dedicated payments collection
    const paymentInflows = payments
      .filter(p => isToday(parseISO(p.paymentDate)))
      .reduce((sum, p) => sum + p.amount, 0);

    // Inflows from receivables created today with an initial payment
    const receivableInflows = receivables
      .filter(r => r.type === 'RECEIVABLE' && r.createdAt && isToday(r.createdAt.toDate()) && r.receivedAmount > 0)
      .reduce((sum, r) => sum + r.receivedAmount, 0);

    const inflows = paymentInflows + receivableInflows;

    // Outflows for payables due today
    const dueOutflows = receivables
        .filter(r => r.type === 'PAYABLE' && r.dueDate && isToday(parseISO(r.dueDate)))
        .reduce((sum, r) => sum + r.amount, 0);

    // Outflows for payables created and paid today
    const paidTodayOutflows = receivables
        .filter(r => r.type === 'PAYABLE' && r.createdAt && isToday(r.createdAt.toDate()) && r.status === 'Paid')
        .reduce((sum,r) => sum + r.amount, 0);
    
    // Prevent double counting if a payable is created and due on the same day
    const uniquePaidTodayOutflows = receivables
        .filter(r => r.type === 'PAYABLE' && r.createdAt && isToday(r.createdAt.toDate()) && r.status === 'Paid' && !isToday(parseISO(r.dueDate)))
        .reduce((sum,r) => sum + r.amount, 0);

    const outflows = dueOutflows + uniquePaidTodayOutflows;

    const dailyCashFlow = inflows - outflows;

    const paidReceivables = receivables.filter(r => r.status === 'Received');
    if (paidReceivables.length === 0) return { dailyCashFlow, accountHealth: 100 };

    const totalDaysToPay = paidReceivables.reduce((sum, receivable) => {
        const dueDate = parseISO(receivable.dueDate);
        const finalPayment = payments
            .filter(p => p.receivableId === receivable.id)
            .sort((a,b) => parseISO(b.paymentDate).getTime() - parseISO(a.paymentDate).getTime())[0];

        if (!finalPayment) return sum; // Should not happen if status is Received
        
        const paymentDate = parseISO(finalPayment.paymentDate);
        const diffDays = (paymentDate.getTime() - dueDate.getTime()) / (1000 * 3600 * 24);
        return sum + diffDays;
    }, 0);
    
    const avgDaysToPay = totalDaysToPay / paidReceivables.length;
    // Simple scoring: 100 for on-time/early, decreases for every day late. Capped at 0.
    const accountHealth = Math.max(0, Math.min(100, 100 - avgDaysToPay * 2));

    return { dailyCashFlow, accountHealth };
  }, [isLoading, payments, receivables]);

  const vendorLeaderboard = useMemo(() => {
    if (isLoading) return [];

    const now = new Date();
    let startDate: Date;

    if (leaderboardPeriod === 'day') {
        startDate = startOfDay(now);
    } else if (leaderboardPeriod === 'month') {
        startDate = startOfMonth(now);
    } else { // year
        startDate = startOfYear(now);
    }
    
    const endDate = new Date();


    const salesByVendor = payments.reduce((acc, payment) => {
      const paymentDate = parseISO(payment.paymentDate);
      if (paymentDate >= startDate && paymentDate <= endDate) {
        const receivable = receivables.find(r => r.id === payment.receivableId);
        if (receivable) {
          const vendorId = receivable.vendorId;
          acc[vendorId] = (acc[vendorId] || 0) + payment.amount;
        }
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(salesByVendor)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([vendorId, total]) => ({
            vendor: vendorsMap[vendorId],
            total,
        }));
  }, [isLoading, payments, receivables, vendorsMap, leaderboardPeriod]);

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
      label: 'Forecasted Sales (Today)',
      value: isForecastLoading ? <Skeleton className="h-8 w-24" /> : `$${forecast?.amount.toLocaleString() ?? 'N/A'}`,
      icon: Bot,
      description: isForecastLoading ? <Skeleton className="h-3 w-full" /> : (forecast?.reasoning ?? 'Not enough data.'),
      badge: "AI Predicted",
      href: '/dashboard/activity'
    },
    {
      label: 'Daily Cash Flow',
      value: `${stats.dailyCashFlow < 0 ? '-' : ''}$${Math.abs(stats.dailyCashFlow).toLocaleString()}`,
      icon: TrendingUp,
      description: 'Net inflow for today.',
      href: '/dashboard/activity'
    },
    {
      label: 'Account Health',
      value: `${Math.round(stats.accountHealth)}%`,
      icon: HeartPulse,
      description: 'Based on avg. vendor payment speed.',
      href: '/dashboard/activity'
    },
  ];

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
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {summaryCards.map(card => (
                <Link key={card.label} href={card.href} className="block">
                  <Card
                    className="shadow-sm hover:shadow-md transition-shadow h-full"
                  >
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        {card.label}
                      </CardTitle>
                      <card.icon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold flex items-center gap-2">{card.value} {card.badge && <Badge variant="outline" className="text-xs border-primary/50 text-primary">{card.badge}</Badge>}</div>
                      <div className="text-xs text-muted-foreground truncate h-4">
                        {card.description}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
               <Card
                  className="shadow-sm hover:shadow-md transition-shadow lg:col-span-2"
                >
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Top Vendors
                    </CardTitle>
                     <ToggleGroup type="single" size="sm" value={leaderboardPeriod} onValueChange={(v: LeaderboardPeriod) => v && setLeaderboardPeriod(v)}>
                        <ToggleGroupItem value="day">D</ToggleGroupItem>
                        <ToggleGroupItem value="month">M</ToggleGroupItem>
                        <ToggleGroupItem value="year">Y</ToggleGroupItem>
                    </ToggleGroup>
                  </CardHeader>
                  <CardContent>
                  <Link href="/dashboard/vendors" className="block">
                    {vendorLeaderboard.length > 0 ? (
                        <Table>
                            <TableBody>
                                {vendorLeaderboard.map(({vendor, total}) => vendor && (
                                    <TableRow key={vendor.id} className='border-none'>
                                        <TableCell className="p-1">
                                            <div className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                                <AvatarImage src={vendor.avatarUrl} alt={vendor.name} />
                                                <AvatarFallback>{vendor.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{vendor.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="p-1 text-right font-mono">${total.toLocaleString()}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="flex items-center justify-center h-full text-sm text-muted-foreground pt-4">No sales recorded for this period.</div>
                    )}
                    </Link>
                  </CardContent>
                </Card>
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
                        <CardTitle>Top Performing Automations</CardTitle>
                        <CardDescription>Templates that are driving the most revenue.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       <div className="text-center py-12 text-muted-foreground">
                             <p>Coming Soon</p>
                             <p className="text-sm">Automation performance analytics will appear here.</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

    