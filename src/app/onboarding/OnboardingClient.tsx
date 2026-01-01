
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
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
import { AppIcon } from '@/components/icons/AppIcon';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Loader2, User, Building, Phone } from 'lucide-react';
import { useUser, useFirebase, useUserProfile } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';


const individualSchema = z.object({
    displayName: z.string().min(2, { message: 'Full name must be at least 2 characters.' }),
    phoneNumber: z.string().regex(/^\d{10}$/, { message: 'Phone number must be 10 digits.'}),
    dateOfBirth: z.date().optional(),
});

const businessSchema = z.object({
  businessName: z.string().min(2, { message: 'Business name must be at least 2 characters.' }),
  phoneNumber: z.string().regex(/^\d{10}$/, { message: 'Phone number must be 10 digits.'}),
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

const formSchema = z.union([individualSchema, businessSchema]);

type FormData = z.infer<typeof formSchema>;


function DateOfBirthSelector({ value, onChange }: { value?: Date, onChange: (date?: Date) => void }) {
    const currentYear = new Date().getFullYear();
    const [day, setDay] = useState<string>(value ? String(value.getDate()) : '');
    const [month, setMonth] = useState<string>(value ? String(value.getMonth()) : '');
    const [year, setYear] = useState<string>(value ? String(value.getFullYear()) : '');

    const years = Array.from({ length: 101 }, (_, i) => currentYear - i);
    const months = Array.from({ length: 12 }, (_, i) => ({
        value: String(i),
        label: new Date(0, i).toLocaleString('default', { month: 'long' }),
    }));
    
    const daysInMonth = useMemo(() => {
        if (month && year) {
            return new Date(Number(year), Number(month) + 1, 0).getDate();
        }
        return 31;
    }, [month, year]);
    
    useEffect(() => {
        if (Number(day) > daysInMonth) {
            setDay('');
        }
    }, [daysInMonth, day]);

    const handleDateChange = useCallback((part: 'day' | 'month' | 'year', partValue: string) => {
        let newDay = day, newMonth = month, newYear = year;

        if (part === 'day') {
            setDay(partValue);
            newDay = partValue;
        }
        if (part === 'month') {
            setMonth(partValue);
            newMonth = partValue;
        }
        if (part === 'year') {
            setYear(partValue);
            newYear = partValue;
        }

        if (newDay && newMonth && newYear) {
            onChange(new Date(Number(newYear), Number(newMonth), Number(newDay)));
        } else {
            onChange(undefined);
        }
    }, [day, month, year, onChange]);

    return (
        <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
                <Label htmlFor="dob-month">Month</Label>
                <Select value={month} onValueChange={(v) => handleDateChange('month', v)}>
                    <SelectTrigger id="dob-month">
                        <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent>
                        {months.map(m => (
                            <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="dob-day">Day</Label>
                <Select value={day} onValueChange={(v) => handleDateChange('day', v)} disabled={!month || !year}>
                    <SelectTrigger id="dob-day">
                        <SelectValue placeholder="Day" />
                    </SelectTrigger>
                    <SelectContent>
                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => (
                            <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label htmlFor="dob-year">Year</Label>
                 <Select value={year} onValueChange={(v) => handleDateChange('year', v)}>
                    <SelectTrigger id="dob-year">
                        <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent>
                        {years.map(y => (
                            <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}

export default function OnboardingClient() {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const { profile, loading: profileLoading } = useUserProfile();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<'INDIVIDUAL' | 'BUSINESS' | null>(null);

  const currentSchema = accountType === 'BUSINESS' ? businessSchema : individualSchema;

  const { control, handleSubmit, watch, formState: { errors }, setValue } = useForm({
    resolver: zodResolver(currentSchema),
    defaultValues: {
      displayName: profile?.displayName || user?.displayName || '',
      phoneNumber: '',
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
  
  useEffect(() => {
    if (!profileLoading && profile?.onboardingCompleted) {
        router.push('/dashboard');
    }
  }, [profile, profileLoading, router]);

  const handleFinish = async (data: any) => {
    if (!user || !firestore || !accountType) {
      toast({ title: 'An error occurred.', description: 'User or account type not found.', variant: 'destructive' });
      return;
    }
    
    setIsLoading(true);
    const userRef = doc(firestore, 'users', user.uid);
    
    const finalData: any = {
        accountType: accountType,
        onboardingCompleted: true,
        phoneNumber: data.phoneNumber,
    };
    
    if (accountType === 'INDIVIDUAL') {
        finalData.displayName = data.displayName;
        if (data.dateOfBirth) {
            finalData.dateOfBirth = data.dateOfBirth.toISOString();
        }
    } else { // BUSINESS
        finalData.businessName = data.businessName;
        finalData.hasGst = data.hasGst;
        if (data.hasGst) {
            finalData.gstNumber = data.gstNumber;
        }
    }

    try {
        await setDoc(userRef, finalData, { merge: true });
        toast({ title: 'Setup Complete!', description: 'Welcome to ReminderFlow.' });
        router.push('/dashboard');
    } catch (error) {
        console.error("Failed to save onboarding data:", error);
        toast({ title: 'Save failed.', description: 'Could not save your information. Please try again.', variant: 'destructive' });
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleTypeSelect = (type: 'INDIVIDUAL' | 'BUSINESS') => {
      setAccountType(type);
      setStep(2);
  }

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
             <div className="space-y-4">
                <Button variant="outline" className="w-full h-auto flex flex-col items-start p-4 text-left" onClick={() => handleTypeSelect('INDIVIDUAL')}>
                    <div className="flex items-center gap-3">
                        <User className="h-6 w-6 text-primary" />
                        <span className="text-lg font-semibold">Individual</span>
                    </div>
                    <p className="text-muted-foreground text-sm mt-1 whitespace-normal">For personal freelancers, landlords, and individuals managing their own finances.</p>
                </Button>
                <Button variant="outline" className="w-full h-auto flex flex-col items-start p-4 text-left" onClick={() => handleTypeSelect('BUSINESS')}>
                     <div className="flex items-center gap-3">
                        <Building className="h-6 w-6 text-primary" />
                        <span className="text-lg font-semibold">Business</span>
                    </div>
                     <p className="text-muted-foreground text-sm mt-1 whitespace-normal">For registered businesses, agencies, and companies with formal accounting.</p>
                </Button>
            </div>
        );
      case 2:
        return (
            <AnimatePresence mode="wait">
                <motion.div
                  key={accountType}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                {accountType === 'INDIVIDUAL' ? (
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
                            name="phoneNumber"
                            control={control}
                            render={({ field }) => (
                                <div className="space-y-2">
                                    <Label htmlFor="phoneNumber">Phone Number</Label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input id="phoneNumber" type="tel" placeholder="e.g., 9876543210" className="pl-10" {...field} />
                                    </div>
                                    {errors.phoneNumber && <p className="text-sm text-destructive">{String(errors.phoneNumber.message)}</p>}
                                </div>
                            )}
                        />
                         <Controller
                            name="dateOfBirth"
                            control={control}
                            render={({ field }) => (
                                <div className="space-y-2">
                                <Label>Date of Birth (Optional)</Label>
                                <DateOfBirthSelector 
                                    value={field.value}
                                    onChange={field.onChange}
                                />
                                {errors.dateOfBirth && <p className="text-sm text-destructive">{String(errors.dateOfBirth.message)}</p>}
                                </div>
                            )}
                        />
                    </>
                ) : (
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
                            name="phoneNumber"
                            control={control}
                            render={({ field }) => (
                                <div className="space-y-2">
                                    <Label htmlFor="phoneNumber">Business Phone Number</Label>
                                     <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input id="phoneNumber" type="tel" placeholder="e.g., 9876543210" className="pl-10" {...field} />
                                    </div>
                                    {errors.phoneNumber && <p className="text-sm text-destructive">{String(errors.phoneNumber.message)}</p>}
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
                )}
                 </motion.div>
            </AnimatePresence>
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
        
        <form onSubmit={handleSubmit(handleFinish)}>
          <Card>
            <CardHeader>
              <Progress value={(step / 2) * 100} className="w-full mb-4 h-2" />
               <CardTitle>
                    {step === 1 ? 'Select Account Type' : `Step 2: ${accountType === 'INDIVIDUAL' ? 'Personal' : 'Business'} Information`}
                </CardTitle>
              <CardDescription>Step {step} of 2</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {renderStepContent()}
            </CardContent>
          </Card>

        {step === 2 && (
            <Button type="submit" className="w-full mt-6" size="lg" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Finish Setup'}
          </Button>
        )}
        </form>
         {step === 2 && (
             <Button variant="link" onClick={() => setStep(1)} className="w-full mt-2 text-muted-foreground">
                Back
             </Button>
         )}
      </div>
    </div>
  );
}
