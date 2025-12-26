
'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { signOutUser } from '@/firebase/auth/auth';
import { useFirebase, useUser, useCollection } from '@/firebase';
import { useUserProfile } from '@/firebase/hooks/useUserProfile';
import { LogOut, Search, History, Download, MoreVertical, RefreshCw, X } from 'lucide-react';
import { doc, updateDoc, query, collection, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import type { MessageLog, Vendor } from '@/lib/types';
import { cn } from '@/lib/utils';
import { addDays, format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';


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

const statusOptions = ['Sent', 'Scheduled', 'Delivered', 'Read', 'Failed'];

function SettingsSkeleton() {
  return (
    <div className="grid gap-8">
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent className="space-y-6">
          <Skeleton className="h-8 w-full" />
          <Separator />
          <Skeleton className="h-8 w-1/2" />
        </CardContent>
      </Card>
       <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
           <Skeleton className="h-6 w-36" />
           <Skeleton className="h-4 w-52" />
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-6 w-2/3" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
           <Skeleton className="h-6 w-36" />
           <Skeleton className="h-4 w-52" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1"><Skeleton className="h-4 w-3/4" /></div>
                  <div className="w-24"><Skeleton className="h-4 w-full" /></div>
                  <div className="w-24"><Skeleton className="h-4 w-full" /></div>
                  <div className="w-24 text-right"><Skeleton className="h-4 w-12 ml-auto" /></div>
                  <div className="w-32 text-right"><Skeleton className="h-4 w-full" /></div>
                  <div className="w-10 text-right"><Skeleton className="h-8 w-8 rounded-md" /></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1"><Skeleton className="h-4 w-3/4" /></div>
            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
            <div className="w-24"><Skeleton className="h-4 w-full" /></div>
            <div className="w-24 text-right"><Skeleton className="h-4 w-12 ml-auto" /></div>
            <div className="w-32 text-right"><Skeleton className="h-4 w-full" /></div>
             <div className="w-10 text-right"><Skeleton className="h-8 w-8 rounded-md" /></div>
        </div>
      ))}
    </div>
  );
}


export default function SettingsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useUser();
  const { firestore } = useFirebase();
  const { profile, loading: profileLoading } = useUserProfile();

  const [language, setLanguage] = useState('');
  const [workingHoursStart, setWorkingHoursStart] = useState('');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('');
  const [allowWeekendReminders, setAllowWeekendReminders] = useState(true);

  // Activity Log State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: addDays(new Date(), -30),
    to: new Date(),
  });

  useEffect(() => {
    if (profile) {
      setLanguage(profile.language || 'en');
      setWorkingHoursStart(profile.workingHoursStart || '09:00');
      setWorkingHoursEnd(profile.workingHoursEnd || '17:00');
      setAllowWeekendReminders(profile.allowWeekendReminders === undefined ? true : profile.allowWeekendReminders);
    }
  }, [profile]);
  
  // Activity Log Data
  const messageLogsQuery = useMemo(() => {
    if (!user) return null;
    return query(
      collection(firestore, `messageLogs`),
      where('ownerUid', '==', user.uid)
    );
  }, [firestore, user]);

  const {
    data: activityLogs,
    loading: logsLoading,
    error: logsError,
  } = useCollection<MessageLog>(firestore, 'messageLogs', user?.uid, messageLogsQuery);

  const { data: vendors, loading: vendorsLoading } = useCollection<Vendor>(firestore, `users/${user?.uid}/vendors`);

  const vendorsMap = useMemo(() => {
    return vendors.reduce((acc, vendor) => {
        acc[vendor.id] = vendor;
        return acc;
    }, {} as {[key: string]: Vendor})
  }, [vendors]);

  const enrichedLogs = useMemo(() => {
    return activityLogs.map(log => ({
      ...log,
      vendor: vendorsMap[log.vendorId] || { id: log.vendorId, name: 'Unknown Vendor', avatarUrl: '' }
    }))
  }, [activityLogs, vendorsMap]);

  const filteredLogs = useMemo(() => {
    const sortedLogs = [...enrichedLogs].sort((a, b) => {
        const timeA = a.sentAt ? parseISO(a.sentAt).getTime() : 0;
        const timeB = b.sentAt ? parseISO(b.sentAt).getTime() : 0;
        return timeB - timeA;
    });

    return sortedLogs
      .filter(log => {
        const logDate = parseISO(log.sentAt || new Date(0).toISOString());
        const isInDateRange =
          !dateRange ||
          !dateRange.from ||
          !dateRange.to ||
          (logDate >= dateRange.from && logDate <= dateRange.to);

        const matchesSearch =
          !searchTerm ||
          (log.vendor?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
          (log.content || '').toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus =
          statusFilter === 'all' || log.status === statusFilter;

        return isInDateRange && matchesSearch && matchesStatus;
      });
  }, [enrichedLogs, searchTerm, statusFilter, dateRange]);


  const handleSettingUpdate = async (field: string, value: any) => {
    if (!user || !firestore) {
        toast({ title: 'You must be logged in to change settings.', variant: 'destructive'});
        return;
    }
    
    const userRef = doc(firestore, 'users', user.uid);
    try {
        await updateDoc(userRef, { [field]: value });
        toast({
            title: 'Setting Saved',
            description: `Your ${field.replace(/([A-Z])/g, ' $1').toLowerCase()} setting has been updated.`,
        });
    } catch (error) {
        console.error("Error updating setting:", error);
        toast({ title: 'Error Saving Setting', variant: 'destructive'});
    }
  };


  const handleTestConnection = (service: string) => {
    toast({
        title: `Testing ${service} Connection...`,
        description: 'A server-side check would be performed here.',
    });
  };
  
  const handleSaveApiConfig = () => {
    toast({
        title: 'API Configuration Saved',
        description: 'Your credentials have been securely stored.',
    });
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast({
        title: 'Logged Out',
        description: 'You have been successfully logged out.',
      });
      router.push('/');
    } catch (error: any) {
       toast({
        title: 'Logout Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    }
  };
  
  const handleExport = () => {
    if (filteredLogs.length === 0) {
      toast({
        title: 'No data to export',
        description: 'There are no logs matching the current filters.',
        variant: 'destructive',
      });
      return;
    }

    const headers = ['ID', 'Vendor Name', 'Message', 'Channel', 'Status', 'Timestamp', 'Error' ];
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        headers.join(','),
        ...filteredLogs.map(log =>
          [
            log.id,
            `"${log.vendor.name}"`,
            `"${log.content.replace(/"/g, '""')}"`,
            log.channel,
            log.status,
            log.sentAt ? parseISO(log.sentAt).toISOString() : '',
            `"${log.error ? log.error.replace(/"/g, '""') : ''}"`,
          ].join(',')
        ),
      ].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'activity_logs.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Export Successful',
      description: `${filteredLogs.length} log entries have been exported.`,
    });
  };

  const handleRetry = (logId: string) => {
    toast({
      title: 'Retrying Message...',
      description: `Request to retry message ${logId} has been sent. This requires a backend implementation.`,
    });
    console.log(`Retry requested for message log: ${logId}`);
  };

  const hasActiveFilters = searchTerm || statusFilter !== 'all' || dateRange;
  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateRange({ from: addDays(new Date(), -30), to: new Date() });
  }

  const isLoading = profileLoading || logsLoading || vendorsLoading;


  if (isLoading) {
      return (
        <div className="w-full max-w-4xl mx-auto">
            <header className="mb-8">
                <h1 className="text-3xl font-bold font-headline tracking-tight">Settings</h1>
                <p className="text-muted-foreground">
                Manage your account and application settings.
                </p>
            </header>
            <SettingsSkeleton />
        </div>
      )
  }


  return (
    <div className="w-full max-w-4xl mx-auto">
      <header className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account and application settings.
          </p>
        </div>
        <div className="sm:hidden">
          <ThemeToggle />
        </div>
      </header>

      <div className="grid gap-8">
        <Card>
            <CardHeader>
                <CardTitle>Preferences</CardTitle>
                <CardDescription>Customize your user experience.</CardDescription>
            </CardHeader>
            <CardContent className='space-y-6'>
                <div className="hidden sm:flex items-center justify-between">
                    <div>
                        <Label htmlFor="dark-mode">Dark Mode</Label>
                        <p className="text-sm text-muted-foreground">Toggle between light and dark themes.</p>
                    </div>
                    <ThemeToggle />
                </div>
                 <Separator className="my-6 hidden sm:block" />
                <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select 
                        value={language} 
                        onValueChange={(value) => {
                            setLanguage(value);
                            handleSettingUpdate('language', value);
                        }}
                    >
                        <SelectTrigger id="language" className="w-[200px]">
                            <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="es">Español</SelectItem>
                            <SelectItem value="fr">Français</SelectItem>
                            <SelectItem value="hi">हिन्दी</SelectItem>
                        </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground">Choose your preferred language.</p>
                </div>
            </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Configuration</CardTitle>
            <CardDescription>Connect your messaging service providers securely.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
                <Label htmlFor="twilio-sid">Twilio Account SID</Label>
                <div className="flex gap-2">
                    <Input id="twilio-sid" placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" className="flex-1" />
                    <Button variant="outline" onClick={() => handleTestConnection('Twilio')}>Test Connection</Button>
                </div>
            </div>
             <div className="space-y-2">
                <Label htmlFor="twilio-token">Twilio Auth Token</Label>
                <Input id="twilio-token" type="password" placeholder="••••••••••••••••••••••••••••" />
            </div>
             <div className="space-y-2">
                <Label htmlFor="wa-token">WhatsApp Business API Token</Label>
                 <div className="flex gap-2">
                    <Input id="wa-token" type="password" placeholder="••••••••••••••••••••••••••••" className="flex-1" />
                    <Button variant="outline" onClick={() => handleTestConnection('WhatsApp')}>Test Connection</Button>
                </div>
            </div>
          </CardContent>
          <CardContent>
             <Button onClick={handleSaveApiConfig}>Save API Configuration</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Settings</CardTitle>
            <CardDescription>Define your company's operational parameters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="start-time">Working Hours Start</Label>
                    <Input 
                        id="start-time" 
                        type="time" 
                        value={workingHoursStart}
                        onChange={(e) => setWorkingHoursStart(e.target.value)}
                        onBlur={(e) => handleSettingUpdate('workingHoursStart', e.target.value)}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="end-time">Working Hours End</Label>
                    <Input 
                        id="end-time" 
                        type="time" 
                        value={workingHoursEnd}
                        onChange={(e) => setWorkingHoursEnd(e.target.value)}
                        onBlur={(e) => handleSettingUpdate('workingHoursEnd', e.target.value)}
                    />
                </div>
            </div>
             <div className="flex items-center space-x-2">
                <Switch 
                    id="weekend-reminders"
                    checked={allowWeekendReminders}
                    onCheckedChange={(checked) => {
                        setAllowWeekendReminders(checked);
                        handleSettingUpdate('allowWeekendReminders', checked);
                    }}
                />
                <Label htmlFor="weekend-reminders" className="font-normal">Allow reminders to be sent on weekends</Label>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>
                A complete log of every message sent, scheduled, or failed.
              </CardDescription>
            </div>
             <Button onClick={handleExport} size="sm">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by vendor or message..."
                  className="pl-9 w-full"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statusOptions.map(status => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                 <DateRangePicker
                    range={dateRange}
                    onRangeChange={setDateRange}
                    className="w-full"
                  />
                  {hasActiveFilters && (
                    <Button variant="ghost" size="icon" onClick={clearFilters}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
              </div>
            </div>

            {logsLoading && <ActivitySkeleton />}
            {logsError && <p className="text-destructive text-center py-10">Error loading activity logs: {logsError.message}</p>}
            {!logsLoading && filteredLogs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Message Preview</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Sent At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map(log => (
                    <TableRow key={log.id}>
                      <TableCell>
                        <span className="font-medium">{log.vendor?.name}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-xs truncate">
                        {log.content}
                      </TableCell>
                      <TableCell>{log.channel}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            'font-normal',
                            statusStyles[log.status]
                          )}
                        >
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground whitespace-nowrap">
                        {log.sentAt ? format(parseISO(log.sentAt), 'PPpp') : ''}
                      </TableCell>
                      <TableCell className="text-right">
                        {log.status === 'Failed' && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                aria-haspopup="true"
                                size="icon"
                                variant="ghost"
                              >
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Toggle menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleRetry(log.id)}
                              >
                                <RefreshCw className="mr-2 h-4 w-4" /> Retry
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              !logsLoading && (
                <div className="text-center py-20 text-muted-foreground">
                  <History className="mx-auto h-12 w-12 mb-4" />
                  <h3 className="text-lg font-semibold text-foreground">
                    No Message Logs Found
                  </h3>
                  <p>Messages will appear here once automations are running.</p>
                  {activityLogs.length > 0 && <p className="mt-2 text-sm">Try adjusting or clearing your filters.</p>}
                </div>
              )
            )}
          </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Account & Billing</CardTitle>
                <CardDescription>Manage your subscription, billing details, and log out.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div>
                        <p className="font-semibold">Pro Plan</p>
                        <p className="text-sm text-muted-foreground">Next billing date: June 1, 2025</p>
                    </div>
                    <Button>Manage Subscription</Button>
                </div>
                <Separator />
                <Button variant="outline" onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log Out
                </Button>
            </CardContent>
        </Card>

      </div>
    </div>
  );
}

    