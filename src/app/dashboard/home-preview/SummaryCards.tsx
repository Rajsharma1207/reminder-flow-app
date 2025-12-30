
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, TrendingDown, CircleDollarSign, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mocked data for preview purposes
const summaryData = {
  cashFlow: 1250,
  outstandingReceivables: 8400,
  pendingPayables: 1600,
  accountHealth: 92,
};

export function SummaryCards() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card className="shadow-sm">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Today's Cash Flow
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <p className="text-xl font-bold text-green-600">
            +${summaryData.cashFlow.toLocaleString()}
          </p>
        </CardContent>
      </Card>
      <Card className="shadow-sm">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Account Health
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
            <div className="flex items-center gap-2">
                 <p className="text-xl font-bold">{summaryData.accountHealth}%</p>
                 <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
        </CardContent>
      </Card>
       <Card className="shadow-sm">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
             <TrendingUp className="h-4 w-4" />
            Receivables
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <p className="text-lg font-semibold">
            ${summaryData.outstandingReceivables.toLocaleString()}
          </p>
        </CardContent>
      </Card>
       <Card className="shadow-sm">
        <CardHeader className="p-3 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <TrendingDown className="h-4 w-4" />
            Payables
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <p className="text-lg font-semibold">
            ${summaryData.pendingPayables.toLocaleString()}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
