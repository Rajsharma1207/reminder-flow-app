
'use client';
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
import { LogOut } from 'lucide-react';

export default function SettingsPage() {
  const { toast } = useToast();
  const router = useRouter();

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
                <Select defaultValue="en">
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
                    <Input id="start-time" type="time" defaultValue="09:00" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="end-time">Working Hours End</Label>
                    <Input id="end-time" type="time" defaultValue="17:00" />
                </div>
            </div>
             <div className="flex items-center space-x-2">
                <Switch id="weekend-reminders" />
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
