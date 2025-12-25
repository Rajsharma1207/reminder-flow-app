'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { GoogleIcon } from '@/components/icons/GoogleIcon';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { signInWithEmail, signInWithGoogle, sendPhoneOtp, verifyPhoneOtp } from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import { useFirebase } from '@/firebase';
import { RecaptchaVerifier, type ConfirmationResult } from 'firebase/auth';

const emailFormSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }),
  password: z.string().min(6, {
    message: 'Password must be at least 6 characters.',
  }),
});

const phoneFormSchema = z.object({
    phone: z.string().min(10, {
        message: 'Please enter a valid phone number.',
    }),
    otp: z.string().optional(),
});

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const { auth } = useFirebase();
  
  const [activeTab, setActiveTab] = useState('email');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);


  const emailForm = useForm<z.infer<typeof emailFormSchema>>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const phoneForm = useForm<z.infer<typeof phoneFormSchema>>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: {
      phone: '',
      otp: '',
    },
  });

  const setupRecaptcha = () => {
    if (!auth) return;
    // It's important that 'recaptcha-container' is visible.
    // Firebase will handle rendering the widget.
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
          console.log("reCAPTCHA solved");
        },
        'expired-callback': () => {
            // Response expired. Ask user to solve reCAPTCHA again.
             toast({
                title: 'reCAPTCHA Expired',
                description: 'Please try sending the code again.',
                variant: 'destructive',
            });
        }
      });
    }
  }

  async function onEmailSubmit(values: z.infer<typeof emailFormSchema>) {
    setIsLoading(true);
    try {
      await signInWithEmail(values.email, values.password);
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Sign In Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Google Sign In Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsGoogleLoading(false);
    }
  }

  async function onPhoneSubmit(values: z.infer<typeof phoneFormSchema>) {
    setIsPhoneLoading(true);
    setupRecaptcha();
    const appVerifier = (window as any).recaptchaVerifier;

    if (!showOtpInput) {
      try {
        const result = await sendPhoneOtp(values.phone, appVerifier);
        setConfirmationResult(result);
        setShowOtpInput(true);
        toast({
            title: 'OTP Sent',
            description: 'A one-time code has been sent to your phone.',
        });
      } catch (error: any) {
         toast({
            title: 'Failed to Send OTP',
            description: error.message || 'Please check the phone number and try again.',
            variant: 'destructive',
        });
      } finally {
        setIsPhoneLoading(false);
      }
    } else {
      if (!confirmationResult || !values.otp) {
        toast({ title: 'Please enter the OTP.', variant: 'destructive' });
        setIsPhoneLoading(false);
        return;
      }
      try {
        await verifyPhoneOtp(confirmationResult, values.otp);
        router.push('/dashboard');
      } catch (error: any) {
        phoneForm.setError('otp', {
            type: 'manual',
            message: 'Invalid OTP. Please try again.',
        });
        toast({
            title: 'Invalid OTP',
            description: 'The code you entered is incorrect.',
            variant: 'destructive',
        });
      } finally {
        setIsPhoneLoading(false);
      }
    }
  }

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setShowOtpInput(false);
    setConfirmationResult(null);
    phoneForm.reset();
    emailForm.reset();
  }

  const anyLoading = isLoading || isGoogleLoading || isPhoneLoading;

  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Welcome Back</CardTitle>
        <CardDescription>Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        {/* This container is required for Firebase reCAPTCHA */}
        <div id="recaptcha-container"></div>
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email" disabled={anyLoading}>Email</TabsTrigger>
                <TabsTrigger value="phone" disabled={anyLoading}>Phone</TabsTrigger>
            </TabsList>
            <TabsContent value="email">
                <Form {...emailForm}>
                <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-6 pt-4">
                    <FormField
                    control={emailForm.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                            <Input placeholder="name@example.com" {...field} disabled={isLoading}/>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={emailForm.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                        <div className="flex justify-between items-baseline">
                            <FormLabel>Password</FormLabel>
                            <Link href="#" className="text-sm text-muted-foreground hover:text-primary transition-colors">Forgot password?</Link>
                        </div>
                        <FormControl>
                            <Input type="password" placeholder="••••••••" {...field} disabled={isLoading}/>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Sign In
                    </Button>
                </form>
                </Form>
            </TabsContent>
            <TabsContent value="phone">
                 <Form {...phoneForm}>
                    <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-6 pt-4">
                        {!showOtpInput ? (
                            <FormField
                                control={phoneForm.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Phone Number</FormLabel>
                                    <FormControl>
                                        <Input type="tel" placeholder="+1 (555) 123-4567" {...field} disabled={isPhoneLoading}/>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        ) : (
                            <FormField
                                control={phoneForm.control}
                                name="otp"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>One-Time Code for {phoneForm.getValues('phone')}</FormLabel>
                                    <FormControl>
                                        <Input type="text" placeholder="123456" {...field} disabled={isPhoneLoading}/>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                        <Button type="submit" className="w-full" size="lg" disabled={isPhoneLoading}>
                             {isPhoneLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            {showOtpInput ? 'Verify Code' : 'Send One-Time Code'}
                        </Button>
                         {showOtpInput && (
                            <Button variant="link" size="sm" className="w-full" onClick={() => setShowOtpInput(false)} disabled={isPhoneLoading}>
                                Back to phone number entry
                            </Button>
                        )}
                    </form>
                </Form>
            </TabsContent>
        </Tabs>
        <div className="my-6 flex items-center">
            <Separator className="flex-1" />
            <span className="mx-4 text-xs text-muted-foreground">OR CONTINUE WITH</span>
            <Separator className="flex-1" />
        </div>
        <Button variant="outline" className="w-full" size="lg" onClick={onGoogleSubmit} disabled={anyLoading}>
            {isGoogleLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
            Sign in with Google
        </Button>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
