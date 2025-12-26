
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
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
import { useToast } from '@/hooks/use-toast';
import { useVendor } from '@/contexts/VendorContext';
import { useUser } from '@/firebase';

const formSchema = z.object({
  name: z.string().min(2, {
    message: 'Name must be at least 2 characters.',
  }),
  email: z.string().email({
    message: 'Please enter a valid email address.',
  }),
  phone: z.string()
    .regex(/^[0-9]{10}$/, {
        message: 'Phone number must be exactly 10 digits.',
    }),
});

type AddVendorFormValues = z.infer<typeof formSchema>;

interface AddVendorFormProps {
  onVendorAdded: (vendorId: string) => void;
}

export function AddVendorForm({ onVendorAdded }: AddVendorFormProps) {
  const { toast } = useToast();
  const { addVendor, vendors, loading } = useVendor();
  const { user, loading: userLoading } = useUser();

  const form = useForm<AddVendorFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
    },
  });

  async function onSubmit(values: AddVendorFormValues) {
    if (!user) {
        toast({
            title: 'Authentication Error',
            description: 'You must be logged in to add a vendor. Please wait a moment and try again.',
            variant: 'destructive',
        });
        return;
    }

    if (vendors.some(vendor => vendor.phone === values.phone)) {
        form.setError('phone', {
            type: 'manual',
            message: 'A vendor with this phone number already exists.',
        });
        return;
    }

    try {
        const newVendorId = await addVendor(values);
        toast({
          title: 'Vendor Created',
          description: `${values.name} has been added to your vendors.`,
        });
        form.reset();
        if (newVendorId) {
          onVendorAdded(newVendorId);
        }
    } catch(error) {
        console.error("Failed to add vendor:", error);
         toast({
          title: 'Error',
          description: 'Failed to add vendor. Please try again.',
          variant: 'destructive'
        });
    }
  }

  const isSubmitting = form.formState.isSubmitting || loading || userLoading;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Vendor Name</FormLabel>
              <FormControl>
                <Input placeholder="Acme Inc." {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email Address</FormLabel>
              <FormControl>
                <Input placeholder="contact@acme.com" {...field} disabled={isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number</FormLabel>
              <FormControl>
                <Input 
                    type="tel" 
                    placeholder="1234567890" 
                    maxLength={10}
                    {...field} 
                    onChange={(e) => {
                        const { value } = e.target;
                        // Allow only numeric input
                        if (/^[0-9]*$/.test(value)) {
                            field.onChange(value);
                        }
                    }}
                    disabled={isSubmitting} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Please wait...' : 'Add Vendor'}
        </Button>
      </form>
    </Form>
  );
}
