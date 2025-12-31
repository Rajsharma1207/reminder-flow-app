
'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Send,
  Users,
  CheckCircle2,
  XCircle,
  Clock3,
  Mail,
  MessageCircle,
  Bot,
  TrendingUp,
  HeartPulse,
} from 'lucide-react';
import type { MessageLog, Vendor, Receivable, Payment } from '@/lib/types';
import { isToday, format, parseISO, subDays } from 'date-fns';
import React, { useState, useMemo, useEffect, useRef } from 'react';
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
import { forecastRevenue } from '@/ai/flows/forecast-revenue';
import { useFirebase, useUser, useCollection } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';

type LeaderboardPeriod = 'day' | 'month' | 'year';

export function DashboardSkeleton() {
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
            </Header>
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

const statusStyles: { [key: string]: string } = {
  Sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
  Scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
  Delivered: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300',
  Read: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
  Failed: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300',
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


export default function DashboardPageClient() {
  const router = useRouter();
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();

  const [leaderboardPeriod, setLeaderboardPeriod] = useState<LeaderboardPeriod>('month');
  const [forecast, setForecast] = useState<{amount: number, reasoning: string} | null>(null);
  const [isForecastLoading, setIsForecastLoading] = useState(true);
  const [isAiEnabled, setIsAiEnabled] = useState(false);
  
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

  const vendorsQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, `users/${user.uid}/vendors`));
  }, [firestore, user?.uid]);
  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(vendorsQuery);

  const messageLogsQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(collection(firestore, `messageLogs`), where('ownerUid', '==', user.uid), limit(5));
  }, [firestore, user?.uid]);
  const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(messageLogsQuery);
  
  const isLoading = userLoading || receivablesLoading || paymentsLoading || vendorsLoading || logsLoading;

  const paymentsRef = useRef(allPayments);
  paymentsRef.current = allPayments;

  useEffect(() => {
    // We can't use process.env.GEMINI_API_KEY on the client,
    // so we'll pass a flag from the server component or use a different method.
    // For this example, let's assume we have a way to know this.
    // A simple (but not perfectly secure) way is to check if it was set during build.
    const geminiKeyExists = process.env.NEXT_PUBLIC_GEMINI_API_KEY_EXISTS === 'true';
    setIsAiEnabled(geminiKeyExists);

    const fetchForecast = async () => {
      if (!geminiKeyExists) {
        setForecast({ amount: 0, reasoning: 'AI features disabled. Add GEMINI_API_KEY to .env file.' });
        setIsForecastLoading(false);
        return;
      }
      
      const payments = paymentsRef.current;
      if (!payments) {
        setForecast({ amount: 0, reasoning: 'No payment data available.' });
        setIsForecastLoading(false);
        return;
      }
      setIsForecastLoading(true);
      try {
        const historicalPayments = payments.map(p => ({
          date: p.paymentDate,
          amount: p.amount,
        }));
        const result = await forecastRevenue({ historicalPayments });
        setForecast(result);
      } catch (e: any) {
        console.error('Error fetching revenue forecast:', e);
        setForecast({
          amount: 0,
          reasoning: e.message || 'Could not fetch forecast.',
        });
      } finally {
        setIsForecastLoading(false);
      }
    };
    fetchForecast();
  }, []);


  const vendorsMap = useMemo(() => {
    if (!vendors) return new Map<string, Vendor>();
    return new Map(vendors.map(v => [v.id, v]));
  }, [vendors]);

  const receivablesMap = useMemo(() => {
    if (!receivables) return {};
    return receivables.reduce((acc, r) => ({...acc, [r.id]: r}), {} as Record<string, Receivable>);
  }, [receivables]);

  const recentActivity = useMemo(() => {
    if (!messageLogs) return [];
    return [...messageLogs]
      .sort((a, b) => {
        if (!a.sentAt || !b.sentAt) return 0;
        return parseISO(b.sentAt).getTime() - parseISO(a.sentAt).getTime();
      })
      .map(log => ({
        ...log,
        vendor: vendorsMap.get(log.vendorId)
      }));
  }, [messageLogs, vendorsMap]);

  const stats = useMemo(() => {
    const defaultStats = { dailyCashFlow: 0, accountHealth: 100 };
    if (!receivables || !allPayments) return defaultStats;

    const todayPayments = allPayments.filter(p => isToday(parseISO(p.paymentDate)));

    const dailyInflows = todayPayments
      .filter(p => receivablesMap[p.receivableId]?.type === 'RECEIVABLE')
      .reduce((sum, p) => sum + p.amount, 0);

    const dailyOutflows = todayPayments
      .filter(p => receivablesMap[p.receivableId]?.type === 'PAYABLE')
      .reduce((sum, p) => sum + p.amount, 0);

    const dailyCashFlow = dailyInflows - dailyOutflows;
    
    const paidReceivables = receivables.filter(r => (r.status === 'Received' || r.status === 'Paid') && r.type === 'RECEIVABLE' && r.dueDate);
    
    if (paidReceivables.length === 0) {
        return { dailyCashFlow, accountHealth: 100 };
    }

    const totalDaysToPay = paidReceivables.reduce((sum, receivable) => {
        const dueDate = parseISO(receivable.dueDate!);
        const finalPayment = allPayments
            .filter(p => p.receivableId === receivable.id)
            .sort((a,b) => parseISO(b.paymentDate).getTime() - parseISO(a.paymentDate).getTime())[0];

        if (!finalPayment || !finalPayment.paymentDate) return sum; 
        
        const paymentDate = parseISO(finalPayment.paymentDate);
        const diffDays = (paymentDate.getTime() - dueDate.getTime()) / (1000 * 3600 * 24);
        return sum + Math.max(0, diffDays);
    }, 0);
    
    const avgOverdueDays = totalDaysToPay / paidReceivables.length;
    const accountHealth = Math.max(0, Math.min(100, 100 - avgOverdueDays * 5));

    return { dailyCashFlow, accountHealth };
  }, [allPayments, receivables, receivablesMap]);

  const vendorLeaderboard = useMemo(() => {
    if (!vendors || !receivables) {
        return [];
    }

    const now = new Date();
    let startDate: Date;

    if (leaderboardPeriod === 'day') {
        startDate = subDays(now, 1);
    } else if (leaderboardPeriod === 'month') {
        startDate = subDays(now, 30);
    } else { // year
        startDate = subDays(now, 365);
    }

    const netValueByVendor = receivables.reduce((acc, transaction) => {
        if (!transaction.dueDate) return acc;
        const transactionDate = parseISO(transaction.dueDate);
        if (transactionDate >= startDate && transactionDate <= now) {
            const vendorId = transaction.vendorId;
            const amount = transaction.type === 'RECEIVABLE' ? transaction.amount : -transaction.amount;
            acc[vendorId] = (acc[vendorId] || 0) + amount;
        }
        return acc;
    }, {} as Record<string, number>);

    return Object.entries(netValueByVendor)
        .map(([vendorId, total]) => ({
            vendor: vendorsMap.get(vendorId),
            total,
        }))
        .filter(item => item.vendor && item.total > 0) // Show only vendors with a positive net value
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);
  }, [receivables, vendorsMap, leaderboardPeriod, vendors]);


  if (isLoading) {
      return <DashboardSkeleton />;
  }

  const summaryCards = [
    {
      label: 'AI Sales Forecast',
      value: isForecastLoading ? <Skeleton className="h-8 w-24" /> : `$${forecast?.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) ?? '0'}`,
      icon: Bot,
      description: isForecastLoading ? <Skeleton className="h-3 w-full" /> : (forecast?.reasoning ?? 'Not enough data.'),
      badge: !isAiEnabled ? "Disabled" : "AI Predicted",
      href: '/dashboard/activity'
    },
    {
      label: 'Daily Cash Flow',
      value: `$${stats.dailyCashFlow.toLocaleString()}`,
      icon: TrendingUp,
      description: (allPayments?.filter(r => r.paymentDate && isToday(parseISO(r.paymentDate))).length ?? 0) > 0 ? 'Net of payments received & sent today.' : 'No payments recorded today.',
      href: '/dashboard/activity?filter=today'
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
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map(card => (
          <Link key={card.label} href={card.href} className="block">
            <Card
              className="h-full"
            >
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {card.label}
                </CardTitle>
                <card.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold flex items-center gap-2">{card.value} {card.badge && <Badge variant={card.badge === 'Disabled' ? 'destructive' : 'outline'} className={cn(card.badge !== 'Disabled' && "border-primary/50 text-primary")}>{card.badge}</Badge>}</div>
                <div className="text-xs text-muted-foreground truncate h-4">
                  {card.description}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
          <Card
            className="lg:col-span-2"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Top Vendors
              </CardTitle>
              <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5">
                  <Button
                    variant={leaderboardPeriod === 'day' ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setLeaderboardPeriod('day')}
                  >
                    Daily
                  </Button>
                  <Button
                    variant={leaderboardPeriod === 'month' ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setLeaderboardPeriod('month')}
                  >
                    Monthly
                  </Button>
                  <Button
                    variant={leaderboardPeriod === 'year' ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setLeaderboardPeriod('year')}
                  >
                    Yearly
                  </Button>
              </div>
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
                                          <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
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
          <Card className="">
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
                      const StatusIcon = log.status ? statusIcons[log.status] : null;
                      const ChannelIcon = log.channel ? channelIcons[log.channel] : null;
                      return (
                          <TableRow key={log.id} className="cursor-pointer" onClick={() => router.push('/dashboard/activity')}>
                          <TableCell>
                              <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                  <AvatarImage
                                  src={`https://i.pravatar.cc/150?u=${log.vendor?.name}`}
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
                              variant="outline"
                              className={cn('border flex items-center gap-1.5', log.status && statusStyles[log.status])}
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
            <Card className="">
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
  );
}
