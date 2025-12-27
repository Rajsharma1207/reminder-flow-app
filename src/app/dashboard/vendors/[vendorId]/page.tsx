
'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import {
  ChevronLeft,
  Mail,
  Phone,
  Clock,
  Languages,
  Repeat,
  MessageCircle,
  MoreVertical,
  Send,
  AlarmClock,
  Edit,
  DollarSign,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import type { Vendor, Receivable, Payment } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
  } from "@/components/ui/dropdown-menu"
import { useCollection, useDoc, useFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { parseISO, format, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';


const statusStyles: { [key: string]: string } = {
  Sent: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
  Scheduled:
    'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
  Delivered:
    'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
  Read: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
  Failed:
    'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Payment: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
};

const channelIcons = {
    'WhatsApp': MessageCircle,
    'SMS': MessageCircle,
    'Email': Mail,
}

type ActivityItem = {
    id: string;
    type: 'Invoice' | 'Payment' | 'Bill';
    date: string;
    description: string;
    amount: number;
    status: string;
    notes?: string;
    receivableId: string; // The parent receivable/invoice ID
};


function VendorDetailSkeleton() {
    return (
        <div className="flex w-full flex-col gap-8">
            <Card>
                <CardHeader className='flex-row items-start justify-between'>
                    <div className='flex gap-4 items-center'>
                        <Skeleton className="h-20 w-20 rounded-full" />
                        <div>
                            <Skeleton className="h-8 w-48 mb-2" />
                            <Skeleton className="h-4 w-64" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-2">
                        <Skeleton className="h-6 w-24 rounded-full" />
                        <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                </CardContent>
            </Card>
            <div className="grid md:grid-cols-3 gap-8">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="pb-2"><Skeleton className="h-5 w-24" /></CardHeader>
                        <CardContent><Skeleton className="h-10 w-32" /></CardContent>
                    </Card>
                ))}
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-64" />
                </CardHeader>
                <CardContent>
                    <div className="h-[200px] w-full flex items-center justify-center text-muted-foreground">
                        <Skeleton className="h-full w-full" />
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-4 w-72" />
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

function VendorDetail({ vendor }: { vendor: Vendor }) {
  const { firestore } = useFirebase();
  const { user } = useUser();

  const receivablesQuery = useMemo(() => {
    if (!user) return null;
    return query(
        collection(firestore, 'receivables'),
        where('ownerUid', '==', user.uid),
        where('vendorId', '==', vendor.id)
    );
  }, [firestore, user, vendor.id]);

  const { data: receivables, loading: receivablesLoading } = useCollection<Receivable>(
    firestore,
    'receivables',
    user?.uid,
    receivablesQuery
  );

  const receivableIds = useMemo(() => receivables.map(r => r.id), [receivables]);
  
  const paymentsQuery = useMemo(() => {
    if (!user || receivableIds.length === 0) return null;
    const chunks = [];
    for (let i = 0; i < receivableIds.length; i += 30) {
        chunks.push(receivableIds.slice(i, i + 30));
    }
    // This example only supports querying the first 30 related invoices.
    // For a full implementation, you would need to merge results from multiple queries.
    return receivableIds.length > 0 ? query(collection(firestore, 'payments'), where('receivableId', 'in', chunks[0])) : null;
  }, [firestore, user, receivableIds]);
  
  const { data: payments, loading: paymentsLoading } = useCollection<Payment>(firestore, `payments`, user?.uid, paymentsQuery, vendor.id);

  
  const { totalInflow, totalOutflow, netPosition } = useMemo(() => {
      const inflow = receivables
          .filter(r => r.type === 'RECEIVABLE')
          .reduce((acc, item) => acc + item.receivedAmount, 0);

      const outflow = receivables
            .filter(r => r.type === 'PAYABLE' && r.status === 'Paid')
            .reduce((acc, item) => acc + item.amount, 0);

      return {
          totalInflow: inflow,
          totalOutflow: outflow,
          netPosition: inflow - outflow
      };
  }, [receivables]);

  const activityItems = useMemo<ActivityItem[]>(() => {
    const receivableItems: ActivityItem[] = receivables.map(r => ({
        id: r.id,
        type: r.type === 'RECEIVABLE' ? 'Invoice' : 'Bill',
        date: r.createdAt?.toDate ? r.createdAt.toDate().toISOString() : r.dueDate,
        description: `${r.type === 'RECEIVABLE' ? 'Invoice' : 'Bill'} #${r.invoiceId}`,
        amount: r.amount,
        status: r.status,
        notes: r.notes,
        receivableId: r.id,
    }));

    const paymentItems: ActivityItem[] = payments.map(p => {
        const parentReceivable = receivables.find(r => r.id === p.receivableId);
        return {
            id: p.id,
            type: 'Payment',
            date: p.paymentDate,
            description: `Payment for Invoice #${parentReceivable?.invoiceId || 'N/A'}`,
            amount: p.amount,
            status: 'Payment',
            notes: p.notes,
            receivableId: p.receivableId,
        };
    });

    return [...receivableItems, ...paymentItems].sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
  }, [receivables, payments])
  
  const chartData = useMemo(() => {
    const now = new Date();
    const yearStart = startOfYear(now);
    const months = eachMonthOfInterval({ start: yearStart, end: now });

    return months.map(month => {
        const monthStr = format(month, 'MMM');
        const monthlySales = payments
            .filter(p => format(parseISO(p.paymentDate), 'MMM') === monthStr)
            .reduce((sum, p) => sum + p.amount, 0);
        return { month: monthStr, sales: monthlySales };
    });
  }, [payments]);
  
  const chartConfig = {
    sales: {
      label: "Sales",
      color: "hsl(var(--primary))",
    },
  };
  
  const ChannelIcon = vendor.preferredChannel ? channelIcons[vendor.preferredChannel] : MessageCircle;

  const vendorInfo = [
      { icon: ChannelIcon, label: 'Preferred', value: vendor.preferredChannel },
      { icon: Clock, label: 'Hours', value: vendor.workingHours },
      { icon: Languages, label: 'Lang', value: vendor.language?.toUpperCase() },
      { icon: Repeat, label: 'Cycle', value: vendor.paymentCycle },
  ]
  
  const isLoading = receivablesLoading || paymentsLoading;
  
  if (isLoading) {
      return <VendorDetailSkeleton />
  }

  return (
    <>
      <Card>
          <CardHeader className='flex-row items-start justify-between'>
            <div className='flex gap-4 items-center'>
                 <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
                    <AvatarImage src={vendor.avatarUrl} alt={vendor.name} />
                    <AvatarFallback className="text-2xl">{vendor.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <CardTitle className="text-3xl font-headline tracking-tight">{vendor.name}</CardTitle>
                    <div className="flex gap-4 text-muted-foreground mt-2">
                        <div className='flex items-center gap-2'><Mail className='h-4 w-4'/> {vendor.email}</div>
                        <div className='flex items-center gap-2'><Phone className='h-4 w-4'/> {vendor.phone}</div>
                    </div>
                </div>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem><Send className="mr-2 h-4 w-4" /> Send Message</DropdownMenuItem>
                    <DropdownMenuItem><AlarmClock className="mr-2 h-4 w-4" /> Snooze Reminder</DropdownMenuItem>
                    <DropdownMenuItem><Edit className="mr-2 h-4 w-4" /> Edit Vendor</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
          </CardHeader>
          <CardContent className='pt-4'>
            <div className='flex flex-wrap gap-2 text-sm'>
                {vendorInfo.map(info => (
                    info.value && <div key={info.label} className="flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-muted-foreground">
                        <info.icon className="h-4 w-4 text-primary" />
                        <span>{info.value}</span>
                    </div>
                ))}
            </div>
          </CardContent>
        </Card>
        
        <div className="grid md:grid-cols-3 gap-8">
            <Card>
                <CardHeader className='flex-row justify-between items-center pb-2'>
                    <CardTitle className='text-sm font-medium'>Total Inflow</CardTitle>
                    <TrendingUp className='h-4 w-4 text-green-500' />
                </CardHeader>
                <CardContent>
                    <p className="text-4xl font-bold">${totalInflow.toLocaleString()}</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader className='flex-row justify-between items-center pb-2'>
                    <CardTitle className='text-sm font-medium'>Total Outflow</CardTitle>
                    <TrendingDown className='h-4 w-4 text-red-500' />
                </CardHeader>
                <CardContent>
                    <p className="text-4xl font-bold">${totalOutflow.toLocaleString()}</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className='flex-row justify-between items-center pb-2'>
                    <CardTitle className='text-sm font-medium'>Net Position</CardTitle>
                    <DollarSign className='h-4 w-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                    <p className={cn("text-4xl font-bold", netPosition >= 0 ? "text-green-600" : "text-red-600")}>
                      {netPosition < 0 ? '-' : ''}${Math.abs(netPosition).toLocaleString()}
                    </p>
                </CardContent>
            </Card>
        </div>


        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Sales Activity (YTD)</CardTitle>
                <CardDescription>
                  A summary of total payments received over time for {vendor.name}.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
             <ChartContainer config={chartConfig} className="h-[200px] w-full">
                <LineChart
                    accessibilityLayer
                    data={chartData}
                    margin={{
                    left: 12,
                    right: 12,
                    }}
                >
                    <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => value.slice(0, 3)}
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => `$${value / 1000}k`}
                    />
                    <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <Line
                        dataKey="sales"
                        type="natural"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={{
                            fill: "hsl(var(--primary))",
                        }}
                        activeDot={{
                            r: 6,
                        }}
                    />
                </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
            <CardDescription>
              A complete log of every transaction with {vendor.name}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activityItems.length > 0 ? activityItems.map(item => (
                  <TableRow key={`${item.type}-${item.id}`} onClick={() => window.location.href = `/dashboard/receivables/${item.receivableId}`} className="cursor-pointer">
                    <TableCell className="text-muted-foreground whitespace-nowrap">{format(parseISO(item.date), 'PP')}</TableCell>
                    <TableCell>
                        <Badge variant={item.type === 'Payment' ? 'secondary' : (item.type === 'Invoice' ? 'default' : 'destructive')} className="capitalize border-none">
                            {item.type}
                        </Badge>
                    </TableCell>
                    <TableCell className="font-medium max-w-xs truncate">{item.description}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn('font-normal', statusStyles[item.status])}
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className={cn("text-right font-mono font-medium", item.type === 'Payment' && 'text-green-600 dark:text-green-400')}>
                      {item.type === 'Payment' ? '+' : ''}${item.amount.toLocaleString()}
                    </TableCell>
                  </TableRow>
                )) : (
                    <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center">
                            No transactions found for this vendor.
                        </TableCell>
                    </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
    </>
  );
}


export default function VendorDetailPage() {
  const params = useParams();
  const vendorId = params.vendorId as string;
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  
  // AUTHENTICATION-FIRST: Only define path if user is loaded.
  const vendorPath = useMemo(() => user?.uid ? `users/${user.uid}/vendors` : undefined, [user]);
  const { data: vendor, loading: vendorLoading } = useDoc<Vendor>(firestore, vendorPath, vendorId);
  
  const isLoading = userLoading || vendorLoading;

  if (isLoading) {
      return (
        <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                <Link href="/dashboard/receivables">
                    <ChevronLeft className="mr-2 h-4 w-4" /> Back to Vendor Ledger
                </Link>
                </Button>
            </header>
            <main className="flex flex-col gap-8">
                <VendorDetailSkeleton />
            </main>
        </div>
      )
  }

  // POST-LOADING: Now we can safely check for existence.
  if (!vendor) {
      notFound();
      return null;
  }

  return (
    <div className="flex w-full flex-col max-w-4xl mx-auto pb-24">
      <header className="mb-8">
        <Button variant="ghost" asChild>
          <Link href="/dashboard/receivables">
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Vendor Ledger
          </Link>
        </Button>
      </header>
      <main className="flex flex-col gap-8">
        <VendorDetail vendor={vendor} />
      </main>
    </div>
  );
}
