
'use client';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';

interface SalesActivityChartProps {
    data: { month: string; sales: number }[];
}

const chartConfig = {
    sales: {
      label: "Sales",
      color: "hsl(var(--primary))",
    },
};

export default function SalesActivityChart({ data }: SalesActivityChartProps) {
    if (!data || data.length === 0) {
        return (
            <div className="h-[200px] w-full flex items-center justify-center text-muted-foreground">
                Not enough payment data to display chart.
            </div>
        )
    }

    return (
        <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <LineChart
                accessibilityLayer
                data={data}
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
    );
}

    