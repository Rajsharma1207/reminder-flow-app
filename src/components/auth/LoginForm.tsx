'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React from 'react';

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
  const [showOtpInput, setShowOtpInput] = React.useState(false);
  const [phoneNumber, setPhoneNumber] = React.useState('');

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

  function onEmailSubmit(values: z.infer<typeof emailFormSchema>) {
    console.log('Email login:', values);
    router.push('/dashboard');
  }

  function onPhoneSubmit(values: z.infer<typeof phoneFormSchema>) {
    if (!showOtpInput) {
        // Simulate sending OTP
        console.log(`OTP for ${values.phone} is 123456`);
        toast({
            title: 'OTP Sent',
            description: 'A one-time code has been sent (check console).',
        });
        setPhoneNumber(values.phone);
        setShowOtpInput(true);
    } else {
        // Simulate OTP verification
        if (values.otp === '123456') {
            console.log('Phone login successful:', values);
            router.push('/dashboard');
        } else {
            phoneForm.setError('otp', {
                type: 'manual',
                message: 'Invalid OTP. Please try again.',
            });
            toast({
                title: 'Invalid OTP',
                description: 'The code you entered is incorrect.',
                variant: 'destructive',
            });
        }
    }
  }


  return (
    <Card className="w-full shadow-2xl shadow-primary/10">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Welcome Back</CardTitle>
        <CardDescription>Enter your credentials to access your account</CardDescription>
      </CardHeader>
      <CardContent>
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
                            <Input placeholder="name@example.com" {...field} />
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
                            <Input type="password" placeholder="••••••••" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" className="w-full" size="lg">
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
                                        <Input type="tel" placeholder="+1 (555) 123-4567" {...field} />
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
                                    <FormLabel>One-Time Code for {phoneNumber}</FormLabel>
                                    <FormControl>
                                        <Input type="text" placeholder="123456" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                        <Button type="submit" className="w-full" size="lg">
                            {showOtpInput ? 'Verify Code' : 'Send One-Time Code'}
                        </Button>
                         {showOtpInput && (
                            <Button variant="link" size="sm" className="w-full" onClick={() => setShowOtpInput(false)}>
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
        <Button variant="outline" className="w-full" size="lg">
            <GoogleIcon className="mr-2 h-5 w-5" />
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
