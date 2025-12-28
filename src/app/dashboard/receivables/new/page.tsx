
'use server';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import NewReceivableClientPage from './NewReceivableClientPage';
import { Suspense } from 'react';

export default async function NewReceivablePage() {
    
    return (
        <div className="flex flex-col w-full max-w-2xl mx-auto pb-24">
            <header className="mb-8">
                <Button variant="ghost" asChild>
                    <Link href="/dashboard/receivables"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Accounting Hub</Link>
                </Button>
                <h1 className="text-3xl font-bold font-headline tracking-tight mt-2">New Transaction</h1>
                <p className="text-muted-foreground">Log a new invoice you're sending or a bill you're paying.</p>
            </header>

            <main>
                <Suspense fallback={<div>Loading form...</div>}>
                    <NewReceivableClientPage />
                </Suspense>
            </main>
        </div>
    );
}
