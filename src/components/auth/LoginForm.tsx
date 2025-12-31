
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState, useEffect } from 'react';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';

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
import { signInWithEmail, signInWithGoogle, setUpRecaptcha, signInWithPhone, confirmPhoneCode } from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import { GoogleIcon } from '../icons/GoogleIcon';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const emailFormSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }),
  password: z.string().min(6, {
    message: 'Password must be at least 6 characters.',
  }),
});

const phoneFormSchema = z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, {
        message: 'Please enter a valid 10-digit Indian mobile number.'
    })
});

const codeFormSchema = z.object({
    code: z.string().length(6, {
        message: 'Verification code must be 6 digits.'
    })
})


export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  
  // Phone auth state
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isCodeSent, setIsCodeSent] = useState(false);

  useEffect(() => {
    // Initialize reCAPTCHA as soon as the component is mounted and the container is in the DOM.
    // This ensures the verifier is ready before the user submits the form.
    if (!window.recaptchaVerifier) {
      setUpRecaptcha();
    }
  }, []);

  const emailForm = useForm<z.infer<typeof emailFormSchema>>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const phoneForm = useForm<z.infer<typeof phoneFormSchema>>({
    resolver: zodResolver(phoneFormSchema),
    defaultValues: { phone: '' },
  });

  const codeForm = useForm<z.infer<typeof codeFormSchema>>({
    resolver: zodResolver(codeFormSchema),
    defaultValues: { code: '' },
  });


  async function onEmailSubmit(values: z.infer<typeof emailFormSchema>) {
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
  
  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      router.push('/dashboard');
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

  async function onPhoneSubmit(values: z.infer<typeof phoneFormSchema>) {
      setIsPhoneLoading(true);
      const fullPhoneNumber = `+91${values.phone}`;
      try {
          const appVerifier = window.recaptchaVerifier!;
          const confirmation = await signInWithPhone(fullPhoneNumber, appVerifier);
          setConfirmationResult(confirmation);
          setIsCodeSent(true);
          toast({ title: 'Verification Code Sent', description: 'Check your phone for a 6-digit code.' });
      } catch (error: any) {
          console.error("Phone sign-in error", error);
          toast({ title: 'Sign In Failed', description: error.message, variant: 'destructive'});
      } finally {
          setIsPhoneLoading(false);
      }
  }
  
  async function onCodeSubmit(values: z.infer<typeof codeFormSchema>) {
    if (!confirmationResult) {
        toast({ title: 'Error', description: 'Something went wrong. Please try sending the code again.', variant: 'destructive'});
        return;
    }
    setIsPhoneLoading(true);
    try {
        await confirmPhoneCode(confirmationResult, values.code);
        router.push('/dashboard');
    } catch(error: any) {
        toast({ title: 'Invalid Code', description: 'The code you entered is incorrect. Please try again.', variant: 'destructive'});
    } finally {
        setIsPhoneLoading(false);
    }
  }


  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Welcome Back</CardTitle>
        <CardDescription>Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent>
        <div id="recaptcha-container"></div>
        <Tabs defaultValue="email" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email">Email</TabsTrigger>
                <TabsTrigger value="phone">Phone</TabsTrigger>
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
                {!isCodeSent ? (
                     <Form {...phoneForm}>
                        <form onSubmit={phoneForm.handleSubmit(onPhoneSubmit)} className="space-y-6 pt-4">
                             <FormField
                                control={phoneForm.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Phone Number</FormLabel>
                                    <FormControl>
                                        <div className="flex items-center gap-2">
                                            <div className="flex h-10 w-auto items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm">
                                                +91
                                            </div>
                                            <Input placeholder="9876543210" {...field} disabled={isPhoneLoading} type="tel" />
                                        </div>
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <Button type="submit" className="w-full" size="lg" disabled={isPhoneLoading}>
                                {isPhoneLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send Verification Code
                            </Button>
                        </form>
                    </Form>
                ) : (
                    <Form {...codeForm}>
                        <form onSubmit={codeForm.handleSubmit(onCodeSubmit)} className="space-y-6 pt-4">
                             <FormField
                                control={codeForm.control}
                                name="code"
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
                             <Button variant="link" size="sm" className="w-full" onClick={() => setIsCodeSent(false)}>
                                Use a different phone number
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
