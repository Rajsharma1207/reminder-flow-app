
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import * as z from 'zod';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AppIcon } from '@/components/icons/AppIcon';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { useUser, useFirebase, useUserProfile } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';

const personalSchema = z.object({
  displayName: z.string().min(2, { message: 'Full name must be at least 2 characters.' }),
  dateOfBirth: z.date().optional(),
});

const businessSchema = z.object({
  businessName: z.string().min(2, { message: 'Business name must be at least 2 characters.' }),
  hasGst: z.boolean().default(false),
  gstNumber: z.string().optional(),
}).refine(data => {
  if (data.hasGst) {
    return data.gstNumber && data.gstNumber.length > 0;
  }
  return true;
}, {
  message: 'GST Number is required when you have GST.',
  path: ['gstNumber'],
});


type PersonalData = z.infer<typeof personalSchema>;
type BusinessData = z.infer<typeof businessSchema>;

const steps = [
  { id: 1, title: 'Personal Information', schema: personalSchema },
  { id: 2, title: 'Business Information', schema: businessSchema },
];

export default function OnboardingClient({ step }: { step: number }) {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const { profile, loading: profileLoading } = useUserProfile();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [onboardingData, setOnboardingData] = useState<Partial<PersonalData & BusinessData>>({});
  
  const currentStepConfig = steps.find(s => s.id === step);

  const { control, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(currentStepConfig?.schema || z.object({})),
    defaultValues: {
      displayName: profile?.displayName || user?.displayName || '',
      dateOfBirth: undefined,
      businessName: '',
      hasGst: false,
      gstNumber: '',
    },
  });

  const hasGst = watch('hasGst');

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login');
    }
  }, [user, userLoading, router]);

  const handleNext = (data: any) => {
    setOnboardingData(prev => ({ ...prev, ...data }));
    router.push(`/onboarding/${step + 1}`);
  };

  const handleFinish = async (data: any) => {
    const finalData = { ...onboardingData, ...data };
    if (!user || !firestore) {
      toast({ title: 'An error occurred.', description: 'User not found.', variant: 'destructive' });
      return;
    }
    
    setIsLoading(true);
    const userRef = doc(firestore, 'users', user.uid);
    
    try {
        await updateDoc(userRef, {
            displayName: finalData.displayName,
            dateOfBirth: finalData.dateOfBirth ? finalData.dateOfBirth.toISOString() : null,
            businessName: finalData.businessName,
            hasGst: finalData.hasGst,
            gstNumber: finalData.hasGst ? finalData.gstNumber : null,
            onboardingCompleted: true,
        });
        toast({ title: 'Setup Complete!', description: 'Welcome to ReminderFlow.' });
        router.push('/dashboard');
    } catch (error) {
        console.error("Failed to save onboarding data:", error);
        toast({ title: 'Save failed.', description: 'Could not save your information. Please try again.', variant: 'destructive' });
    } finally {
        setIsLoading(false);
    }
  };

  const onSubmit = step === 1 ? handleNext : handleFinish;

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <>
            <Controller
              name="displayName"
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                  <Label htmlFor="displayName">Full Name</Label>
                  <Input id="displayName" placeholder="e.g., John Doe" {...field} />
                  {errors.displayName && <p className="text-sm text-destructive">{String(errors.displayName.message)}</p>}
                </div>
              )}
            />
             <Controller
              name="dateOfBirth"
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date of Birth (Optional)</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            id="dateOfBirth"
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                captionLayout="dropdown-buttons"
                                fromYear={1950}
                                toYear={new Date().getFullYear() - 18}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    {errors.dateOfBirth && <p className="text-sm text-destructive">{String(errors.dateOfBirth.message)}</p>}
                </div>
              )}
            />
          </>
        );
      case 2:
        return (
          <>
            <Controller
              name="businessName"
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input id="businessName" placeholder="e.g., Acme Inc." {...field} />
                  {errors.businessName && <p className="text-sm text-destructive">{String(errors.businessName.message)}</p>}
                </div>
              )}
            />
            <Controller
              name="hasGst"
              control={control}
              render={({ field }) => (
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <Label htmlFor="hasGst" className="flex flex-col space-y-1">
                      <span>Do you have GST?</span>
                      <span className="font-normal leading-snug text-muted-foreground">
                        Select if your business is registered for GST.
                      </span>
                    </Label>
                    <Switch
                      id="hasGst"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </div>
              )}
            />
            {hasGst && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
              <Controller
                name="gstNumber"
                control={control}
                render={({ field }) => (
                    <div className="space-y-2">
                      <Label htmlFor="gstNumber">GST Number</Label>
                      <Input id="gstNumber" placeholder="e.g., 22AAAAA0000A1Z5" {...field} />
                      {errors.gstNumber && <p className="text-sm text-destructive">{String(errors.gstNumber.message)}</p>}
                    </div>
                )}
              />
              </motion.div>
            )}
          </>
        );
      default:
        return null;
    }
  };

  if (userLoading || profileLoading) {
      return (
           <div className="flex min-h-screen w-full items-center justify-center bg-background">
              <div className="flex flex-col items-center gap-4">
                <AppIcon className="h-12 w-12 text-primary animate-pulse" />
                <p className="text-muted-foreground">Loading...</p>
              </div>
           </div>
      );
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2">
          <AppIcon className="h-10 w-10 text-primary" />
          <h1 className="text-3xl font-headline font-bold">Welcome to ReminderFlow</h1>
          <p className="text-muted-foreground">Let's get your account set up.</p>
        </div>
        
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <Progress value={(step / steps.length) * 100} className="w-full mb-4 h-2" />
              <CardTitle>{currentStepConfig?.title}</CardTitle>
              <CardDescription>Step {step} of {steps.length}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  {renderStepContent()}
                </motion.div>
              </AnimatePresence>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full mt-6" size="lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (step === 1 ? 'Continue' : 'Finish Setup')}
          </Button>
        </form>
      </div>
    </div>
  );
}
