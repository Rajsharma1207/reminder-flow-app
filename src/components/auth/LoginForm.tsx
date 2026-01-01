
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
  signInWithEmail,
  signInWithGoogle,
  sendSignInLink,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signInWithPhone,
  RecaptchaVerifier,
  getAuth,
} from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import { GoogleIcon } from '../icons/GoogleIcon';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ConfirmationResult } from 'firebase/auth';

const emailPasswordSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }),
  password: z.string().min(6, {
    message: 'Password must be at least 6 characters.',
  }),
});

const emailLinkSchema = z.object({
    email: z.string().email({
        message: 'Please enter a valid email address.',
    })
});

const phoneSchema = z.object({
    phoneNumber: z.string().regex(/^\d{10}$/, 'Please enter a valid 10-digit phone number.'),
});

const otpSchema = z.object({
    otp: z.string().length(6, 'OTP must be 6 digits.'),
})


export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  
  // Phone Auth State
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const auth = getAuth();


  useEffect(() => {
    const handleEmailLinkSignIn = async () => {
        if (typeof window === 'undefined') return;
        const href = window.location.href;
        if (isSignInWithEmailLink(href)) {
            let email = window.localStorage.getItem('emailForSignIn');
            if (!email) {
                email = window.prompt('Please provide your email for confirmation');
            }
            if (!email) {
                 toast({ title: 'Sign In Failed', description: 'Email address is required to complete sign-in.', variant: 'destructive' });
                 return;
            }
            
            setIsLoading(true);
            try {
                await signInWithEmailLink(email, href);
                window.localStorage.removeItem('emailForSignIn');
                router.push('/dashboard');
            } catch (error: any) {
                 toast({ title: 'Sign In Failed', description: error.message, variant: 'destructive' });
            } finally {
                setIsLoading(false);
            }
        }
    };
    handleEmailLinkSignIn();
  }, [router, toast]);
  
  // Effect to clean up reCAPTCHA widget when component unmounts or flow completes
  useEffect(() => {
    return () => {
      if (recaptchaVerifierRef.current) {
        recaptchaVerifierRef.current.clear();
        recaptchaVerifierRef.current = null;
      }
    };
  }, []);


  const emailPasswordForm = useForm<z.infer<typeof emailPasswordSchema>>({
    resolver: zodResolver(emailPasswordSchema),
    defaultValues: { email: '', password: '' },
  });

  const emailLinkForm = useForm<z.infer<typeof emailLinkSchema>>({
    resolver: zodResolver(emailLinkSchema),
    defaultValues: { email: '' },
  });

  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phoneNumber: '' },
  });
  
  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });
  
  async function onEmailPasswordSubmit(values: z.infer<typeof emailPasswordSchema>) {
    setIsLoading(true);
    try {
      await signInWithEmail(values.email, values.password);
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Sign In Failed',
        description: error.message || 'An unexpected error occurred. Ensure Email/Password sign-in is enabled in your Firebase project.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

   async function onEmailLinkSubmit(values: z.infer<typeof emailLinkSchema>) {
    setIsLoading(true);
    try {
        await sendSignInLink(values.email);
        toast({
            title: 'Check your email',
            description: `A sign-in link has been sent to ${values.email}.`
        });
    } catch (error: any) {
         toast({ title: 'Sign In Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsLoading(false);
    }
  }
  
  async function onPhoneSubmit(values: z.infer<typeof phoneSchema>) {
    setIsPhoneLoading(true);
    const fullPhoneNumber = `+91${values.phoneNumber}`;

    try {
        if (!recaptchaContainerRef.current) {
            throw new Error("reCAPTCHA container not found.");
        }
        
        // Ensure reCAPTCHA is initialized only once.
        if (recaptchaVerifierRef.current) {
          recaptchaVerifierRef.current.clear();
        }
       
        recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
            'size': 'invisible',
            'callback': () => {
                // reCAPTCHA solved, allow signInWithPhoneNumber.
            },
            'expired-callback': () => {
                // Response expired. Ask user to solve reCAPTCHA again.
                toast({ title: 'reCAPTCHA expired', description: 'Please try sending the code again.', variant: 'destructive' });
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
        setIsPhoneLoading(false);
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
  
  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      // On successful sign-in, the useUser hook will trigger a redirect.
    } catch (error: any) {
      toast({
        title: 'Google Sign-In Failed',
        description: error.message || 'Could not sign in with Google. Please try again.',
        variant: 'destructive',
      });
    } finally {
        setIsGoogleLoading(false);
    }
  }

  if (typeof window !== 'undefined' && isSignInWithEmailLink(window.location.href)) {
      return (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
            <p className="text-muted-foreground">Signing you in...</p>
          </div>
      )
  }


  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Welcome Back</CardTitle>
        <CardDescription>Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="password">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="password">Password</TabsTrigger>
                <TabsTrigger value="link">Magic Link</TabsTrigger>
                <TabsTrigger value="phone">Phone</TabsTrigger>
            </TabsList>
            <TabsContent value="password">
                <Form {...emailPasswordForm}>
                    <form onSubmit={emailPasswordForm.handleSubmit(onEmailPasswordSubmit)} className="space-y-6 pt-4">
                        <FormField
                        control={emailPasswordForm.control}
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
                        control={emailPasswordForm.control}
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
                            Sign In with Password
                        </Button>
                    </form>
                </Form>
            </TabsContent>
            <TabsContent value="link">
                 <Form {...emailLinkForm}>
                    <form onSubmit={emailLinkForm.handleSubmit(onEmailLinkSubmit)} className="space-y-6 pt-4">
                        <FormField
                        control={emailLinkForm.control}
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
                        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Send Sign-In Link
                        </Button>
                    </form>
                 </Form>
            </TabsContent>
            <TabsContent value="phone">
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
            </TabsContent>
        </Tabs>
        
        <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
        </div>

        <Button variant="outline" className="w-full" size="lg" onClick={onGoogleSubmit} disabled={isGoogleLoading}>
            {isGoogleLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GoogleIcon className="mr-2 h-5 w-5" />}
            Google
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
