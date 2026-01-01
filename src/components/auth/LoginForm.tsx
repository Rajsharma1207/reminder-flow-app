
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState, useEffect, useRef } from 'react';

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
import { useToast } from '@/hooks/use-toast';
import {
  signInWithPhone,
  RecaptchaVerifier,
  getAuth,
} from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';

const phoneSchema = z.object({
    phoneNumber: z.string().regex(/^\d{10}$/, 'Please enter a valid 10-digit phone number.'),
});

const otpSchema = z.object({
    otp: z.string().length(6, 'OTP must be 6 digits.'),
});


export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  
  // Phone Auth State
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const auth = getAuth();

  useEffect(() => {
    // This effect ensures the reCAPTCHA verifier is cleaned up when the component unmounts.
    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);


  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phoneNumber: '' },
  });
  
  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });
  
  async function onPhoneSubmit(values: z.infer<typeof phoneSchema>) {
    setIsPhoneLoading(true);
    const fullPhoneNumber = `+91${values.phoneNumber}`;

    try {
        if (!recaptchaContainerRef.current) {
            throw new Error("reCAPTCHA container not found.");
        }
        
        // Safely clear previous instance if it exists, before creating a new one
        if (recaptchaVerifierRef.current) {
            recaptchaVerifierRef.current.clear();
        }
       
        // Create a new verifier instance for this attempt
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
            'size': 'invisible',
            'callback': () => {
                // reCAPTCHA solved, this callback is required but sign-in is triggered by the button click
            },
            'expired-callback': () => {
                // Response expired. Ask user to solve reCAPTCHA again.
                toast({ title: 'reCAPTCHA expired', description: 'Please try sending the code again.', variant: 'destructive' });
                setIsPhoneLoading(false);
            }
        });
       
        const appVerifier = recaptchaVerifierRef.current;
        const result = await signInWithPhone(fullPhoneNumber, appVerifier);

        setConfirmationResult(result);
        toast({ title: 'OTP Sent', description: `Check your phone at ${fullPhoneNumber} for the code.` });

    } catch (error: any) {
        console.error("Phone sign-in error:", error);
        toast({ title: 'Phone Sign-In Failed', description: error.message, variant: 'destructive' });
        // If there's an error, clear the verifier to allow a retry
        if (recaptchaVerifierRef.current) {
            recaptchaVerifierRef.current.clear();
            recaptchaVerifierRef.current = null;
        }
    } finally {
        // We keep isPhoneLoading true to prevent button re-clicks until OTP is entered
        // It will be set to false in the onOtpSubmit function
    }
  }

  async function onOtpSubmit(values: z.infer<typeof otpSchema>) {
    if (!confirmationResult) {
        toast({ title: 'Error', description: 'Please request an OTP first.', variant: 'destructive' });
        return;
    }
    setIsPhoneLoading(true);
    try {
        await confirmationResult.confirm(values.otp);
        router.push('/dashboard');
        // Clean up on success
        if (recaptchaVerifierRef.current) {
            recaptchaVerifierRef.current.clear();
            recaptchaVerifierRef.current = null;
        }
    } catch (error: any) {
        toast({ title: 'OTP Verification Failed', description: 'The code you entered is invalid. Please try again.', variant: 'destructive' });
    } finally {
        setIsPhoneLoading(false);
    }
  }

  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Sign In with Phone</CardTitle>
        <CardDescription>
            {confirmationResult ? 'Enter the OTP we sent to your phone.' : 'Enter your phone number to receive a verification code.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!confirmationResult ? (
            <Form {...phoneForm}>
                <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-6 pt-4">
                    <FormField
                    control={phoneForm.control}
                    name="phoneNumber"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                            <div className="flex items-center gap-2">
                                <div className="flex h-10 w-auto items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background">
                                    +91
                                </div>
                                <Input type="tel" placeholder="98765 43210" {...field} disabled={isPhoneLoading}/>
                            </div>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <div ref={recaptchaContainerRef}></div>
                    <Button type="submit" className="w-full" size="lg" disabled={isPhoneLoading}>
                        {isPhoneLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Send Verification Code
                    </Button>
                </form>
            </Form>
            ) : (
            <Form {...otpForm}>
                    <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-6 pt-4">
                    <FormField
                    control={otpForm.control}
                    name="otp"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Verification Code</FormLabel>
                        <FormControl>
                            <Input placeholder="123456" {...field} disabled={isPhoneLoading}/>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" className="w-full" size="lg" disabled={isPhoneLoading}>
                        {isPhoneLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Verify & Sign In
                    </Button>
                </form>
            </Form>
            )}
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
