
'use client';
import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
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
  Building,
  Briefcase,
  Hash,
  MapPin,
  FileText,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Download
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
import { parseISO, format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useDoc, useCollection, useUser, useFirebase } from '@/firebase';
import { notFound, useRouter, useSearchParams } from 'next/navigation';
import { query, collection, where, doc, updateDoc } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { EditBusinessInfoForm } from './EditBusinessInfoForm';
import { useToast } from '@/hooks/use-toast';
import { generateVendorStatementPDF } from '@/services/pdfService';
import type { DateRange } from 'react-day-picker';


const statusStyles: { [key: string]: string } = {
    // Receivable/Payable Statuses
    Pending: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    'Partially Received': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Received: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Overdue: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
    Paid: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    
    // Payment Types
    'Payment Receipt': 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Payment: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',

    // Message Log Statuses
    Sent: 'border-blue-500/50 bg-blue-50 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300',
    Scheduled: 'border-yellow-500/50 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300',
    Delivered: 'border-green-500/50 bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300',
    Read: 'border-purple-500/50 bg-purple-50 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300',
    Failed: 'border-red-500/50 bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300',
};

const gstStatusStyles: { [key: string]: string } = {
  Verified: 'text-green-600',
  Invalid: 'text-red-600',
  Unregistered: 'text-muted-foreground',
};

const gstStatusIcons: { [key: string]: React.ElementType } = {
  Verified: CheckCircle,
  Invalid: AlertTriangle,
  Unregistered: FileText,
};

const channelIcons = {
    'WhatsApp': MessageCircle,
    'SMS': MessageCircle,
    'Email': Mail,
}

export type ActivityItem = {
    id: string;
    type: 'Receivable' | 'Payable' | 'Payment Receipt' | 'Payment';
    date: string;
    description: string;
    amount: number;
    status: string;
    notes?: string;
    receivableId: string; // The parent receivable/invoice ID
};

function DetailItem({ icon: Icon, label, value, children }: { icon: React.ElementType, label: string, value?: string | React.ReactNode, children?: React.ReactNode }) {
    if (!value && !children) return null;
    return (
        <div className="flex items-start gap-4">
            <Icon className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <div className="flex-grow">
                <p className="text-sm text-muted-foreground">{label}</p>
                <div className="font-medium">{value || children}</div>
            </div>
        </div>
    )
}

function VendorDetailSkeleton() {
    return (
        <div className="flex flex-col gap-8">
            <Skeleton className="h-40 w-full" />
            <div className="grid md:grid-cols-3 gap-8">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-96 w-full" />
        </div>
    )
}

const SalesActivityChart = dynamic(() => import('./SalesActivityChart'), {
  ssr: false,
  loading: () => <Skeleton className="h-[200px] w-full" />,
});

export default function VendorDetailClient({ vendorId }: { vendorId: string }) {
  const { firestore } = useFirebase();
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const tabFromUrl = searchParams.get('tab');
  const editFromUrl = searchParams.get('edit');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  useEffect(() => {
    if (editFromUrl === 'true') {
        setIsEditModalOpen(true);
    }
  }, [editFromUrl]);

  const vendorRef = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, `users/${user.uid}/vendors/${vendorId}`);
  }, [firestore, user?.uid, vendorId]);
  const { data: vendor, loading: vendorLoading } = useDoc<Vendor>(vendorRef);
  
  const allReceivablesQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(
        collection(firestore, 'receivables'),
        where('ownerUid', '==', user.uid),
        where('vendorId', '==', vendorId)
    );
  }, [firestore, user?.uid, vendorId]);
  const { data: allReceivables, loading: receivablesLoading } = useCollection<Receivable>(allReceivablesQuery);

  const receivableIds = useMemo(() => allReceivables?.map(r => r.id) || [], [allReceivables]);
  
  const allPaymentsQuery = useMemo(() => {
    if (!firestore || !user?.uid || receivableIds.length === 0) return null;
    const limitedReceivableIds = receivableIds.length > 30 ? receivableIds.slice(0, 30) : receivableIds;
    return query(
        collection(firestore, 'payments'),
        where('ownerUid', '==', user.uid),
        where('receivableId', 'in', limitedReceivableIds)
    );
  }, [firestore, user?.uid, receivableIds]);
  const { data: allPayments, loading: paymentsLoading } = useCollection<Payment>(allPaymentsQuery);

  const isLoading = userLoading || vendorLoading || receivablesLoading || paymentsLoading;
  
  if (isLoading) {
    return <VendorDetailSkeleton />;
  }

  if (!vendor) {
      notFound();
  }

  const onBusinessInfoSave = async (updatedData: Partial<Vendor>) => {
    if (!vendorRef) return;
    try {
      await updateDoc(vendorRef, updatedData);
      toast({
        title: 'Business Info Updated',
        description: `Details for ${vendor.name} have been saved.`
      });
      setIsEditModalOpen(false);
    } catch (error) {
      console.error("Failed to update vendor:", error);
      toast({
        title: 'Update Failed',
        description: 'Could not save business information. Please try again.',
        variant: 'destructive',
      });
    }
  }
  
  const { totalInflow, totalOutflow, netPosition } = (() => {
      if (!allReceivables) return { totalInflow: 0, totalOutflow: 0, netPosition: 0 };
      
      const inflow = allReceivables
          .filter(r => r.type === 'RECEIVABLE')
          .reduce((acc, item) => acc + item.amount, 0);

      const outflow = allReceivables
            .filter(r => r.type === 'PAYABLE')
            .reduce((acc, item) => acc + item.amount, 0);

      return {
          totalInflow: inflow,
          totalOutflow: outflow,
          netPosition: inflow - outflow
      };
  })();

  const activityItems = ((): ActivityItem[] => {
    if (!allReceivables) return [];
    const receivables = allReceivables || [];
    const payments = allPayments || [];

    const receivableItems: ActivityItem[] = receivables.map(r => ({
        id: r.id,
        type: r.type,
        date: r.dueDate,
        description: `${r.type === 'RECEIVABLE' ? 'Invoice' : 'Bill'} #${r.invoiceId}`,
        amount: r.amount,
        status: r.status,
        notes: r.notes,
        receivableId: r.id,
    }));

    const paymentItems: ActivityItem[] = payments.map(p => {
        const parentReceivable = receivables.find(r => r.id === p.receivableId);
        const type = parentReceivable?.type === 'RECEIVABLE' ? 'Payment Receipt' : 'Payment';
        return {
            id: p.id,
            type: type,
            date: p.paymentDate,
            description: `Payment for Invoice #${parentReceivable?.invoiceId || 'N/A'}`,
            amount: p.amount,
            status: type, 
            notes: p.notes,
            receivableId: p.receivableId,
        };
    });

    return [...receivableItems, ...paymentItems].sort((a,b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
  })();

  const handleDownload = (range?: DateRange) => {
    if (!vendor || activityItems.length === 0) {
      toast({
        title: 'No Data to Export',
        description: 'This vendor has no transactions to generate a statement.',
        variant: 'destructive',
      });
      return;
    }
    
    const filteredActivities = range?.from && range.to
    ? activityItems.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= range.from! && itemDate <= range.to!;
      })
    : activityItems;
    
    generateVendorStatementPDF(vendor, filteredActivities, range);
  };
  
  const chartData = ((): { month: string; sales: number }[] => {
    if (!allPayments || !allReceivables) return [];
    const salesByMonth: { [key: string]: number } = {};
    
    allPayments
        .filter(p => allReceivables.find(r => r.id === p.receivableId)?.type === 'RECEIVABLE')
        .forEach(payment => {
            const month = format(parseISO(payment.paymentDate), 'MMM yyyy');
            salesByMonth[month] = (salesByMonth[month] || 0) + payment.amount;
    });

    return Object.entries(salesByMonth).map(([month, sales]) => ({
        month: month.split(' ')[0],
        sales,
    })).reverse();

  })();
  
  const ChannelIcon = vendor.preferredChannel ? channelIcons[vendor.preferredChannel] : MessageCircle;
  const GstStatusIcon = (vendor.gstStatus && gstStatusIcons[vendor.gstStatus]) ? gstStatusIcons[vendor.gstStatus] : FileText;

  return (
    <>
      <Card>
          <CardHeader className='flex-row items-start justify-between'>
            <div className='flex gap-4 items-center'>
                 <Avatar className="h-20 w-20 border-4 border-background shadow-lg">
                    <AvatarImage src={`https://i.pravatar.cc/150?u=${vendor.name}`} alt={vendor.name} />
                    <AvatarFallback className="text-2xl">{vendor.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <CardTitle className="text-3xl font-headline tracking-tight">{vendor.name}</CardTitle>
                    <div className="flex gap-4 text-muted-foreground mt-2">
                        <div className='flex items-center gap-2'><Mail className='h-4 w-4'/> {vendor.email || '-'}</div>
                        <div className='flex items-center gap-2'><Phone className='h-4 w-4'/> {vendor.phone || '-'}</div>
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => handleDownload()}>
                  <Download className="mr-2 h-4 w-4"/> Download Statement
              </Button>
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                          <MoreVertical className="h-4 w-4" />
                      </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                      <DropdownMenuItem><Send className="mr-2 h-4 w-4" /> Send Message</DropdownMenuItem>
                      <DropdownMenuItem><AlarmClock className="mr-2 h-4 w-4" /> Snooze Reminder</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setIsEditModalOpen(true)}><Edit className="mr-2 h-4 w-4" /> Edit Vendor</DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
      </Card>
      
        <Tabs defaultValue={tabFromUrl || "overview"} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="ledger">Ledger</TabsTrigger>
                <TabsTrigger value="business-info">Business Info</TabsTrigger>
                <TabsTrigger value="settings">Automations</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="mt-6">
                 <div className="space-y-8">
                     <div className="grid md:grid-cols-3 gap-8">
                        <Card>
                            <CardHeader className='flex-row justify-between items-center pb-2'>
                                <CardTitle className='text-sm font-medium'>Total Receivables</CardTitle>
                                <TrendingUp className='h-4 w-4 text-green-500' />
                            </CardHeader>
                            <CardContent>
                                <p className="text-4xl font-bold">${totalInflow.toLocaleString()}</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className='flex-row justify-between items-center pb-2'>
                                <CardTitle className='text-sm font-medium'>Total Payables</CardTitle>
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
                            <CardTitle>Sales Activity</CardTitle>
                            <CardDescription>
                            A summary of total payments received over time for {vendor.name}.
                            </CardDescription>
                        </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <SalesActivityChart data={chartData} />
                    </CardContent>
                    </Card>
                 </div>
            </TabsContent>
            <TabsContent value="ledger" className="mt-6">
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
                            {activityItems.length > 0 ? activityItems.map(item => {
                            const isSettlement = item.type === 'Payment Receipt';
                            const isInflow = item.type === 'Receivable';
                            const isOutflow = item.type === 'Payable' || item.type === 'Payment';
                            return (
                            <TableRow key={`${item.type}-${item.id}`} onClick={() => router.push(`/dashboard/receivables/detail?id=${item.receivableId}`)} className="cursor-pointer">
                                <TableCell className="text-muted-foreground whitespace-nowrap">{format(parseISO(item.date), 'PP')}</TableCell>
                                <TableCell>
                                    <Badge variant="outline" className={cn(statusStyles[item.type])}>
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
                                <TableCell className={cn(
                                    "text-right font-mono font-medium",
                                    isInflow && 'text-green-600 dark:text-green-400',
                                    isOutflow && 'text-red-600 dark:text-red-400',
                                    isSettlement && 'text-blue-600 dark:text-blue-400',
                                )}>
                                {isInflow ? '+' : isOutflow ? '-' : ''}${item.amount.toLocaleString()}
                                </TableCell>
                            </TableRow>
                            )}) : (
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
            </TabsContent>
             <TabsContent value="business-info" className="mt-6">
                <Card>
                     <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Business Information</CardTitle>
                            <CardDescription>
                            Official business and tax details for {vendor.name}.
                            </CardDescription>
                        </div>
                        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Edit</Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                             <DialogHeader>
                                <DialogTitle>Edit Business Information</DialogTitle>
                                <DialogDescription>Update the legal and tax details for {vendor.name}.</DialogDescription>
                              </DialogHeader>
                              <EditBusinessInfoForm vendor={vendor} onSave={onBusinessInfoSave} onCancel={() => setIsEditModalOpen(false)} />
                          </DialogContent>
                        </Dialog>

                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 pt-6">
                        <DetailItem icon={Briefcase} label="Legal Business Name" value={vendor.businessName || '-'} />
                        <DetailItem icon={Building} label="Business Type" value={vendor.businessType || '-'} />
                        <DetailItem icon={Hash} label="GST Number">
                           <div className="flex items-center gap-2 font-medium">
                                {vendor.gstStatus && <GstStatusIcon className={cn("h-5 w-5", gstStatusStyles[vendor.gstStatus])} />}
                                <span>{vendor.gstNumber || 'Not Provided'}</span>
                                {vendor.gstStatus && vendor.gstStatus !== 'Unregistered' && (
                                    <Badge variant={vendor.gstStatus === 'Verified' ? 'default' : 'destructive'} className={cn(vendor.gstStatus === 'Verified' && "bg-green-600")}>
                                        {vendor.gstStatus}
                                    </Badge>
                                )}
                            </div>
                        </DetailItem>
                        <DetailItem icon={MapPin} label="State" value={vendor.state || '-'} />
                        <DetailItem icon={FileText} label="Billing Address">
                          <span className="whitespace-pre-wrap font-medium">{vendor.billingAddress || '-'}</span>
                        </DetailItem>
                    </CardContent>
                </Card>
            </TabsContent>
            <TabsContent value="settings" className="mt-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Automations & Settings</CardTitle>
                        <CardDescription>
                        Manage reminder automations and communication settings for {vendor.name}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center py-12 text-muted-foreground">
                            <p>Coming Soon</p>
                            <p className="text-sm">Automation controls will appear here.</p>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
    </>
  );
}
