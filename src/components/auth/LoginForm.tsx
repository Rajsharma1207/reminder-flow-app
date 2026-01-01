
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState, useEffect, useRef, useCallback } from 'react';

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
    createUserProfile,
} from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import { GoogleIcon } from '../icons/GoogleIcon';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { type ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';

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
    phoneNumber: z.string().min(10, {
        message: 'Please enter a valid 10-digit phone number.',
    }),
});

const codeSchema = z.object({
    code: z.string().min(6, {
        message: 'Please enter the 6-digit verification code.',
    }),
});


export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = getAuth(firebaseApp);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('email');

  // Phone Auth State
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const isRecaptchaReady = useRef(false);

  // We need a visible element for the invisible reCAPTCHA to bind to.
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);

  const setupRecaptcha = useCallback(() => {
    if (recaptchaVerifierRef.current || !recaptchaContainerRef.current) return;
    
    recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
        'size': 'invisible',
        'callback': (response: any) => {
            console.log("reCAPTCHA solved, proceeding with phone sign-in.");
            isRecaptchaReady.current = true;
        },
        'expired-callback': () => {
            console.log("reCAPTCHA expired, please solve it again.");
            isRecaptchaReady.current = false;
        }
    });
    recaptchaVerifierRef.current.render();
  }, [auth]);

  useEffect(() => {
    if (activeTab === 'phone') {
        // Delay setup to ensure the container is in the DOM
        const timeoutId = setTimeout(setupRecaptcha, 100);
        return () => clearTimeout(timeoutId);
    }
  }, [activeTab, setupRecaptcha]);
  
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

  const codeForm = useForm<z.infer<typeof codeSchema>>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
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
    setIsLoading(true);
    const fullPhoneNumber = `+91${values.phoneNumber}`;
    try {
      if (!recaptchaVerifierRef.current) {
          throw new Error("reCAPTCHA verifier not initialized. Please wait for it to load.");
      }
      const confirmation = await signInWithPhone(fullPhoneNumber, recaptchaVerifierRef.current);
      setConfirmationResult(confirmation);
      setIsCodeSent(true);
      toast({ title: 'Verification Code Sent', description: 'Check your phone for a 6-digit code.' });
    } catch (error: any) {
      console.error("Phone sign-in error:", error);
      toast({ title: 'Sign In Failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }

  async function onCodeSubmit(values: z.infer<typeof codeSchema>) {
    setIsLoading(true);
    if (!confirmationResult) {
      toast({ title: 'Sign In Failed', description: 'No confirmation result found. Please try sending the code again.', variant: 'destructive' });
      setIsLoading(false);
      return;
    }
    try {
        const result = await confirmationResult.confirm(values.code);
        const user = result.user;
        
        await createUserProfile({
            uid: user.uid,
            email: null,
            displayName: window.localStorage.getItem('displayNameForPhoneAuth') || `User ${user.phoneNumber?.slice(-4)}`,
            phoneNumber: user.phoneNumber,
            providerId: 'phone'
        });
        window.localStorage.removeItem('displayNameForPhoneAuth');
        router.push('/dashboard');
    } catch (error: any) {
      toast({ title: 'Invalid Code', description: 'The code you entered is incorrect. Please try again.', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }
  
  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      // Successful sign-in is handled by the auth state listener
    } catch (error: any) {
      // Don't show an error toast if the user simply closed the popup
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        console.log('Google sign-in popup closed by user.');
        return;
      }
      toast({
        title: 'Google Sign-In Failed',
        description:
          error.message || 'Could not sign in with Google. Please try again.',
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
        {/* This div is now used for the invisible reCAPTCHA */}
        <div ref={recaptchaContainerRef}></div>
        <Tabs defaultValue="email" className="w-full" onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email">Email</TabsTrigger>
                <TabsTrigger value="phone">Phone</TabsTrigger>
            </TabsList>
            <TabsContent value="email">
                <Tabs defaultValue="password">
                    <TabsList className="grid w-full grid-cols-2 mt-4">
                        <TabsTrigger value="password">Password</TabsTrigger>
                        <TabsTrigger value="link">Magic Link</TabsTrigger>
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
                </Tabs>
            </TabsContent>
            <TabsContent value="phone">
                 {!isCodeSent ? (
                     <Form {...phoneForm} key="phone-form">
                        <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-6 pt-4">
                             <FormField
                                control={phoneForm.control}
                                name="phoneNumber"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone Number</FormLabel>
                                        <div className="flex items-center">
                                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-background text-sm text-muted-foreground h-10">+91</span>
                                            <FormControl>
                                                <Input type="tel" placeholder="98765 43210" {...field} className="rounded-l-none" disabled={isLoading}/>
                                            </FormControl>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Send Verification Code'}
                            </Button>
                        </form>
                    </Form>
                ) : (
                    <Form {...codeForm} key="code-form">
                        <form onSubmit={codeForm.handleSubmit(onCodeSubmit)} className="space-y-6 pt-4">
                            <FormField
                                control={codeForm.control}
                                name="code"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Verification Code</FormLabel>
                                        <FormControl>
                                            <Input placeholder="123456" {...field} disabled={isLoading} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Verify & Sign In'}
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
