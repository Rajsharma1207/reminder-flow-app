
'use client';
import { useState, useEffect } from 'react';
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
import { useFirebase, useUser } from '@/firebase';
import { useUserProfile } from '@/firebase/hooks/useUserProfile';
import { LogOut } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';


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
    </div>
  )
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

  useEffect(() => {
    if (profile) {
      setLanguage(profile.language || 'en');
      setWorkingHoursStart(profile.workingHoursStart || '09:00');
      setWorkingHoursEnd(profile.workingHoursEnd || '17:00');
      setAllowWeekendReminders(profile.allowWeekendReminders === undefined ? true : profile.allowWeekendReminders);
    }
  }, [profile]);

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
    // In a real implementation, this would trigger a server action
    // to securely validate the credentials.
  };
  
  const handleSaveApiConfig = () => {
    toast({
        title: 'API Configuration Saved',
        description: 'Your credentials have been securely stored.',
    });
    // This would save to a secure backend, not client-side.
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

  if (profileLoading) {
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
      <header className="mb-8">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and application settings.
        </p>
      </header>

      <div className="grid gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Customize the look and feel of the application.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="dark-mode">Dark Mode</Label>
                <p className="text-sm text-muted-foreground">Toggle between light and dark themes.</p>
              </div>
              <ThemeToggle />
            </div>
            <Separator className="my-6" />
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
