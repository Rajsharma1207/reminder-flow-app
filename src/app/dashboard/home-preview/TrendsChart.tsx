
'use client';
import { useState } from 'react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// Mocked data for preview purposes
const data = {
  day: [
    { time: '12AM', income: 0, expenses: 0 },
    { time: '4AM', income: 0, expenses: 150 },
    { time: '8AM', income: 800, expenses: 200 },
    { time: '12PM', income: 1000, expenses: 300 },
    { time: '4PM', income: 1200, expenses: 400 },
    { time: '8PM', income: 1800, expenses: 500 },
  ],
  week: [
    { day: 'Mon', income: 2000, expenses: 1500 },
    { day: 'Tue', income: 2500, expenses: 1800 },
    { day: 'Wed', income: 2200, expenses: 2000 },
    { day: 'Thu', income: 3000, expenses: 2200 },
    { day: 'Fri', income: 4500, expenses: 2500 },
    { day: 'Sat', income: 1500, expenses: 1000 },
    { day: 'Sun', income: 1000, expenses: 800 },
  ],
  month: [
    { week: 'Week 1', income: 12000, expenses: 8000 },
    { week: 'Week 2', income: 15000, expenses: 10000 },
    { week: 'Week 3', income: 13000, expenses: 9000 },
    { week: 'Week 4', income: 18000, expenses: 11000 },
  ],
};

const chartConfig = {
  income: {
    label: 'Income',
    color: 'hsl(var(--primary))',
  },
  expenses: {
    label: 'Expenses',
    color: 'hsl(var(--destructive))',
  },
};

type Period = 'day' | 'week' | 'month';

export function TrendsChart() {
  const [period, setPeriod] = useState<Period>('week');
  const chartData = data[period];
  const dataKey = period === 'day' ? 'time' : period === 'week' ? 'day' : 'week';

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold">Trends</CardTitle>
          <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5">
            <Button
              variant={period === 'day' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setPeriod('day')}
            >
              Day
            </Button>
            <Button
              variant={period === 'week' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setPeriod('week')}
            >
              Week
            </Button>
            <Button
              variant={period === 'month' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setPeriod('month')}
            >
              Month
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-48 w-full">
          <LineChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey={dataKey}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
              tickFormatter={(value) => `$${value / 1000}k`}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Line
              dataKey="income"
              type="natural"
              stroke="var(--color-income)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              dataKey="expenses"
              type="natural"
              stroke="var(--color-expenses)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
