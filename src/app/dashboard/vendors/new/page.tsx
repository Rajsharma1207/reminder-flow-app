
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { AddVendorForm } from '@/components/vendors/AddVendorForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function NewVendorPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectUrl = searchParams.get('redirect');

    const handleVendorAdded = (newVendorId: string) => {
        if (redirectUrl) {
            const url = new URL(redirectUrl, window.location.origin);
            url.searchParams.set('newVendorId', newVendorId);
            router.push(url.toString());
        } else {
            router.push('/dashboard/vendors');
        }
    };

    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                 <Button variant="ghost" asChild>
                    <Link href={redirectUrl || '/dashboard/vendors'}>
                        <ChevronLeft className="h-4 w-4 mr-2" /> 
                        Back
                    </Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">Add New Vendor</h1>
                <p className="text-muted-foreground">Create a new payer or client to track transactions.</p>
            </header>
            <main>
                <Card>
                    <CardHeader>
                        <CardTitle>Vendor Details</CardTitle>
                        <CardDescription>
                            Fill in the details below to add a new vendor to your list.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <AddVendorForm onVendorAdded={handleVendorAdded} />
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
