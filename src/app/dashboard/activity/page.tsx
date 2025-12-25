'use client';
import { useState } from 'react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { activityLogs } from '@/lib/placeholder-data';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { History, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
};

const processChartData = (
  logs: typeof activityLogs,
  filter: 'day' | 'month' | 'year'
) => {
  const dataMap = new Map<string, number>();

  logs.forEach(log => {
    if (log.amount) {
      const date = new Date(log.timestamp);
      let key: string;

      if (filter === 'day') {
        key = date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });
      } else if (filter === 'month') {
        key = date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
        });
      } else {
        key = date.getFullYear().toString();
      }

      dataMap.set(key, (dataMap.get(key) || 0) + log.amount);
    }
  });

  return Array.from(dataMap.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

const chartConfig = {
  total: {
    label: 'Total Amount',
    color: 'hsl(var(--primary))',
  },
};

export default function ActivityPage() {
  const [filter, setFilter] = useState<'day' | 'month' | 'year'>('month');
  const chartData = processChartData(activityLogs, filter);

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">
            Activity Log
          </h1>
          <p className="text-muted-foreground">
            Track the status and deal amounts of all your automated messages.
          </p>
        </div>
      </header>
      <main className="flex flex-col gap-8">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Sales Activity</CardTitle>
                <CardDescription>
                  A summary of total deal amounts over time.
                </CardDescription>
              </div>
              <Select
                value={filter}
                onValueChange={(value: 'day' | 'month' | 'year') =>
                  setFilter(value)
                }
              >
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Filter by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="day">Day</SelectItem>
                  <SelectItem value="month">Month</SelectItem>
                  <SelectItem value="year">Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                <BarChart data={chartData} accessibilityLayer>
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={value => {
                      const date = new Date(value);
                      if (filter === 'day')
                        return date.toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        });
                      if (filter === 'month')
                        return date.toLocaleDateString('en-US', {
                          month: 'short',
                        });
                      return value;
                    }}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={value => `$${value / 1000}k`}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsla(var(--muted))' }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="total" fill="var(--color-total)" radius={4} />
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No sales data to display yet.</p>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>All Messages</CardTitle>
            <CardDescription>
              A complete log of every message sent, scheduled, or failed.
            </CardDescription>
            <div className="relative pt-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                className="pl-9 w-full md:w-1/3"
              />
            </div>
          </CardHeader>
          <CardContent>
            {activityLogs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Message Preview</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activityLogs.map(log => (
                    <TableRow key={log.id}>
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
                          <span className="font-medium">{log.vendor.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-xs truncate">
                        {log.message}
                      </TableCell>
                      <TableCell>{log.channel}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn('font-normal', statusStyles[log.status])}
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {log.amount
                          ? `$${log.amount.toLocaleString()}`
                          : '-'}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
               <div className="text-center py-20 text-muted-foreground">
                <History className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold text-foreground">No Message Logs</h3>
                <p>Sent messages will appear here.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
