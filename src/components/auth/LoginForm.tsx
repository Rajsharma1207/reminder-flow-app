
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  signInWithPhone,
  RecaptchaVerifier,
  getAuth,
  signInWithEmail,
  signInWithGoogle,
} from '@/firebase/auth/auth';
import { Loader2 } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GoogleIcon } from '../icons/GoogleIcon';

const emailSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const phoneSchema = z.object({
  phoneNumber: z
    .string()
    .regex(/^\d{10}$/, 'Please enter a valid 10-digit phone number.'),
});

const otpSchema = z.object({
  otp: z.string().length(6, 'OTP must be 6 digits.'),
});

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = getAuth();

  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (cooldown > 0) {
      timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);
  
  // This effect initializes the RecaptchaVerifier once on component mount.
  useEffect(() => {
    if (!recaptchaVerifierRef.current && recaptchaContainerRef.current) {
      // Create a new verifier instance and store it in the ref
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
        size: 'invisible',
      });
    }
  }, [auth]);

  const emailForm = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '', password: '' },
  });

  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phoneNumber: '' },
  });

  const otpForm = useForm<z.infer<typeof otpSchema>>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  async function onEmailSubmit(values: z.infer<typeof emailSchema>) {
    setIsEmailLoading(true);
    try {
      await signInWithEmail(values.email, values.password);
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Sign In Failed',
        description:
          error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsEmailLoading(false);
    }
  }

  async function onPhoneSubmit(values: z.infer<typeof phoneSchema>) {
    setIsPhoneLoading(true);
    const fullPhoneNumber = `+91${values.phoneNumber}`;
    
    // Ensure the verifier ref is current and has been initialized.
    if (!recaptchaVerifierRef.current) {
        toast({ title: "reCAPTCHA verifier not ready. Please try again.", variant: 'destructive'});
        setIsPhoneLoading(false);
        return;
    }

    try {
        // Use the verifier instance from the ref
        const result = await signInWithPhone(fullPhoneNumber, recaptchaVerifierRef.current);
        setConfirmationResult(result);
        setCooldown(60); 
        toast({
            title: 'OTP Sent',
            description: `Check your phone at ${fullPhoneNumber} for the code.`,
        });
    } catch (error: any) {
        console.error('Phone sign-in error:', error);
        // If an error occurs, explicitly clear and re-render the verifier to reset it.
        recaptchaVerifierRef.current.clear();
        if (recaptchaContainerRef.current) {
            recaptchaVerifierRef.current = new RecaptchaVerifier(auth, recaptchaContainerRef.current, {
            size: 'invisible',
            });
        }
        toast({
            title: 'Phone Sign-In Failed',
            description: error.message || 'Could not send OTP. Please check the phone number and try again.',
            variant: 'destructive',
        });
        setCooldown(10);
    } finally {
        setIsPhoneLoading(false);
    }
  }

  async function onOtpSubmit(values: z.infer<typeof otpSchema>) {
    if (!confirmationResult) {
      toast({
        title: 'Error',
        description: 'Please request an OTP first.',
        variant: 'destructive',
      });
      return;
    }
    setIsPhoneLoading(true);
    try {
      await confirmationResult.confirm(values.otp);
      router.push('/dashboard');
    } catch (error: any)      {
      toast({
        title: 'OTP Verification Failed',
        description: 'The code you entered is invalid. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsPhoneLoading(false);
    }
  }

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: 'Google Sign-In Failed',
        description: error.message || 'Could not sign in with Google.',
        variant: 'destructive',
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };
  
  const anyLoading = isEmailLoading || isGoogleLoading || isPhoneLoading;

  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Sign In</CardTitle>
        <CardDescription>
          Choose your preferred method to access your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
         <div ref={recaptchaContainerRef}></div>
        <Tabs defaultValue="email">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email">Email</TabsTrigger>
            <TabsTrigger value="phone">Phone</TabsTrigger>
          </TabsList>
          <TabsContent value="email" className="pt-4">
            <Form {...emailForm}>
              <form
                onSubmit={emailForm.handleSubmit(onEmailSubmit)}
                className="space-y-6"
              >
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="name@example.com"
                          {...field}
                          disabled={anyLoading}
                        />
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
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          {...field}
                           disabled={anyLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={anyLoading}
                >
                  {isEmailLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Sign In with Email
                </Button>
              </form>
            </Form>
          </TabsContent>
          <TabsContent value="phone" className="pt-4">
            {!confirmationResult ? (
              <Form {...phoneForm}>
                <form
                  onSubmit={phoneForm.handleSubmit(onPhoneSubmit)}
                  className="space-y-6"
                >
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
                            <Input
                              type="tel"
                              placeholder="98765 43210"
                              {...field}
                              disabled={isPhoneLoading || cooldown > 0}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isPhoneLoading || cooldown > 0}
                  >
                    {isPhoneLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : cooldown > 0 ? (
                      `Resend in ${cooldown}s`
                    ) : (
                      'Send Verification Code'
                    )}
                  </Button>
                </form>
              </Form>
            ) : (
              <Form {...otpForm}>
                <form
                  onSubmit={otpForm.handleSubmit(onOtpSubmit)}
                  className="space-y-6"
                >
                  <FormField
                    control={otpForm.control}
                    name="otp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Verification Code</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="123456"
                            {...field}
                            disabled={isPhoneLoading}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isPhoneLoading}
                  >
                    {isPhoneLoading && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Verify & Sign In
                  </Button>
                  <Button
                    variant="link"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                        setConfirmationResult(null);
                        setCooldown(0);
                    }}
                    disabled={isPhoneLoading}
                    type="button"
                  >
                    Back to phone number entry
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
            <span className="bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full"
          size="lg"
          onClick={handleGoogleSignIn}
          disabled={anyLoading}
        >
          {isGoogleLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <GoogleIcon className="mr-2 h-5 w-5" />
          )}
          Google
        </Button>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <Link
            href="/signup"
            className="font-semibold text-primary hover:underline"
          >
            Sign up
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
