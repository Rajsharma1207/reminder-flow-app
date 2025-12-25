'use client';
import Link from 'next/link';
import { ArrowUpRight, Hourglass, Send, AlertTriangle } from 'lucide-react';
import { useCollection, useUser, useFirestore } from '@/firebase';
import type { Automation, MessageLog } from '@/lib/types';
import { sub, isAfter, isToday } from 'date-fns';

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


const statusStyles: { [key: string]: string } = {
  Sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
  Scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300',
  Delivered: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
  Read: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
  Failed: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300',
};

function DashboardSkeleton() {
    return (
        <div className="flex flex-1 flex-col gap-4 md:gap-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-1/2" /></CardHeader><CardContent><Skeleton className="h-8 w-1/4" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-1/2" /></CardHeader><CardContent><Skeleton className="h-8 w-1/4" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-1/2" /></CardHeader><CardContent><Skeleton className="h-8 w-1/4" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
            </div>
            <Card>
                <CardHeader className="flex flex-row items-center">
                    <div className="grid gap-2"><CardTitle>Recent Activity</CardTitle><CardDescription>An overview of the latest messages sent and scheduled.</CardDescription></div>
                    <Button asChild size="sm" className="ml-auto gap-1"><Link href="/dashboard/activity">View All<ArrowUpRight className="h-4 w-4" /></Link></Button>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="flex items-center gap-4">
                                <Skeleton className="h-8 w-8 rounded-full" />
                                <div className="flex-1"><Skeleton className="h-4 w-1/3" /></div>
                                <Skeleton className="h-4 w-1/6" />
                                <Skeleton className="h-4 w-1/6" />
                                <Skeleton className="h-4 w-1/6" />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user } = useUser();

  const { data: automations, loading: automationsLoading } = useCollection<Automation>(
    firestore,
    'automations',
     // We query all automations, then filter by ownerUid on the client.
     // In a larger app, this would be a server-side query.
    ' ' // Pass a non-empty string to trigger the hook
  );
  
  const { data: messageLogs, loading: logsLoading } = useCollection<MessageLog>(
    firestore,
    `users/${user?.uid}/messageLogs`,
    user?.uid
  );
  
  const userAutomations = automations.filter(a => a.ownerUid === user?.uid);

  const now = new Date();
  const twentyFourHoursFromNow = sub(now, { hours: -24 });

  const pendingTasks = userAutomations.filter(a =>
    a.nextExecutionAt && isAfter(new Date(a.nextExecutionAt), now) && isAfter(twentyFourHoursFromNow, new Date(a.nextExecutionAt))
  ).length;
  
  const messagesSentToday = messageLogs.filter(log => log.sentAt && isToday(new Date(log.sentAt))).length;
  const automationsWithErrors = messageLogs.filter(log => log.status === 'Failed').length;

  const recentActivity = messageLogs
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  const summaryCards = [
    { label: 'Pending Tasks', value: pendingTasks.toString(), icon: Hourglass, change: 'in the next 24 hours' },
    { label: 'Messages Sent Today', value: messagesSentToday.toString(), icon: Send, change: '' },
    { label: 'Automations with Errors', value: automationsWithErrors.toString(), icon: AlertTriangle, change: '' },
  ];
  
  const isLoading = automationsLoading || logsLoading;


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
       {isLoading ? <DashboardSkeleton /> : (
        <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summaryCards.map((card) => (
                <Card key={card.label} className="shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{card.label}</CardTitle>
                    <card.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{card.value}</div>
                    {card.change && <p className="text-xs text-muted-foreground">{card.change}</p>}
                </CardContent>
                </Card>
            ))}
            </div>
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
                    {recentActivity.map(log => (
                        <TableRow key={log.id}>
                        <TableCell>
                            <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={log.vendor.avatarUrl} alt={log.vendor.name} />
                                <AvatarFallback>{log.vendor.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="font-medium">{log.vendor.name}</div>
                            </div>
                        </TableCell>
                        <TableCell>{log.channel}</TableCell>
                        <TableCell>
                            <Badge className={cn("border-none", statusStyles[log.status])}>
                            {log.status}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">{new Date(log.timestamp).toLocaleTimeString()}</TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
                ) : (
                <div className="text-center py-12 text-muted-foreground">
                    <p>No recent activity yet.</p>
                    <p className="text-sm">Create an automation to get started.</p>
                </div>
                )}
            </CardContent>
            </Card>
        </>
       )}
      </main>
    </div>
  );
}
