
'use client';

import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import type { Vendor } from '@/lib/types';
import { indianStates } from '@/lib/indian-states';
import { verifyGst } from '@/services/gstService';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// India GST Number Regex
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;


const businessInfoSchema = z.object({
  businessName: z.string().min(2, { message: "Business name must be at least 2 characters." }),
  businessType: z.enum(['Individual', 'Proprietorship', 'Partnership', 'LLP', 'Pvt Ltd']),
  gstNumber: z.string().optional(),
  state: z.string().min(2, { message: "Please select a state." }),
  billingAddress: z.string().min(10, { message: "Billing address must be at least 10 characters." }),
});

type BusinessInfoFormData = z.infer<typeof businessInfoSchema>;

interface EditBusinessInfoFormProps {
  vendor: Vendor;
  onSave: (data: Partial<Vendor>) => Promise<void>;
}

export function EditBusinessInfoForm({ vendor, onSave }: EditBusinessInfoFormProps) {
  const { toast } = useToast();
  const [isVerifyingGst, setIsVerifyingGst] = useState(false);
  const [gstStatus, setGstStatus] = useState<'Verified' | 'Invalid' | 'Unregistered' | 'Idle'>(vendor.gstStatus || 'Idle');
  const [isGstLocked, setIsGstLocked] = useState(vendor.gstStatus === 'Verified');

  const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<BusinessInfoFormData>({
    resolver: zodResolver(businessInfoSchema),
    defaultValues: {
      businessName: vendor.businessName || '',
      businessType: vendor.businessType || 'Individual',
      gstNumber: vendor.gstNumber || '',
      state: vendor.state || '',
      billingAddress: vendor.billingAddress || '',
    },
  });

  const gstNumberValue = watch('gstNumber');

  useEffect(() => {
    const handleGstVerification = async () => {
      if (gstNumberValue && GST_REGEX.test(gstNumberValue)) {
        setIsVerifyingGst(true);
        setGstStatus('Idle');
        try {
          const result = await verifyGst(gstNumberValue);
          if (result.valid) {
            toast({ title: 'GST Verified!', description: `Legal Name: ${result.legalName}` });
            setValue('businessName', result.legalName, { shouldValidate: true });
            setValue('state', result.state, { shouldValidate: true });
            setGstStatus('Verified');
            setIsGstLocked(true);
          } else {
            toast({ title: 'GST Verification Failed', description: result.message, variant: 'destructive' });
            setGstStatus('Invalid');
          }
        } catch (error) {
          toast({ title: 'Error', description: 'Could not verify GST number.', variant: 'destructive' });
          setGstStatus('Invalid');
        } finally {
          setIsVerifyingGst(false);
        }
      } else if (!gstNumberValue) {
        setGstStatus('Unregistered');
      } else {
        setGstStatus('Idle');
      }
    };

    const timeoutId = setTimeout(() => {
      if (gstNumberValue !== vendor.gstNumber) {
        handleGstVerification();
      }
    }, 1000); // Debounce for 1 second

    return () => clearTimeout(timeoutId);
  }, [gstNumberValue, setValue, toast, vendor.gstNumber]);


  const processSave = async (data: BusinessInfoFormData) => {
    const finalData: Partial<Vendor> = {
      ...data,
      gstStatus: gstStatus,
    };
    await onSave(finalData);
  };

  return (
    <form onSubmit={handleSubmit(processSave)} className="grid gap-4 py-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Controller
          name="businessName"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <Label htmlFor="businessName">Legal Business Name</Label>
              <Input id="businessName" placeholder="e.g., Acme Innovations Pvt. Ltd." {...field} disabled={isGstLocked} />
              {errors.businessName && <p className="text-sm text-destructive">{errors.businessName.message}</p>}
            </div>
          )}
        />
        <Controller
          name="businessType"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <Label htmlFor="businessType">Business Type</Label>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger id="businessType">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {['Individual', 'Proprietorship', 'Partnership', 'LLP', 'Pvt Ltd'].map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.businessType && <p className="text-sm text-destructive">{errors.businessType.message}</p>}
            </div>
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Controller
          name="gstNumber"
          control={control}
          render={({ field }) => (
            <div className="space-y-2 relative">
              <Label htmlFor="gstNumber">GST Number (Optional)</Label>
              <Input id="gstNumber" placeholder="e.g., 22AAAAA0000A1Z5" {...field} disabled={isGstLocked} />
              <div className="absolute top-[26px] right-2 flex items-center gap-2">
                  {isVerifyingGst && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                  {gstStatus === 'Verified' && <CheckCircle className="h-4 w-4 text-green-500" />}
                  {gstStatus === 'Invalid' && <AlertTriangle className="h-4 w-4 text-red-500" />}
              </div>
            </div>
          )}
        />
        <Controller
          name="state"
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Select onValueChange={field.onChange} value={field.value} disabled={isGstLocked}>
                <SelectTrigger id="state">
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {indianStates.map(state => (
                    <SelectItem key={state} value={state}>{state}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.state && <p className="text-sm text-destructive">{errors.state.message}</p>}
            </div>
          )}
        />
      </div>

      <Controller
        name="billingAddress"
        control={control}
        render={({ field }) => (
          <div className="space-y-2">
            <Label htmlFor="billingAddress">Billing Address</Label>
            <Textarea id="billingAddress" placeholder="Enter full billing address..." {...field} rows={4} />
            {errors.billingAddress && <p className="text-sm text-destructive">{errors.billingAddress.message}</p>}
          </div>
        )}
      />

      <Button type="submit" disabled={isSubmitting || isVerifyingGst}>
        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Changes'}
      </Button>
    </form>
  );
}
