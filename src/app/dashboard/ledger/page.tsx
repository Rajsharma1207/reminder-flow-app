
'use server';
import React, { Suspense } from 'react';
import LedgerPageClient from './LedgerPageClient';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PlusCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

function LedgerSkeleton() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Vendor Statements</CardTitle>
                <CardDescription>
                Click on a vendor to see their detailed transaction history.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Vendor</TableHead>
                            <TableHead>Total Inflow</TableHead>
                            <TableHead>Total Outflow</TableHead>
                            <TableHead>Net Position</TableHead>
                            <TableHead className="w-[80px] text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                <div className="flex items-center justify-center">
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Loading vendor statements...
                                </div>
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}

export default async function LedgerPage() {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <header className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline tracking-tight">
                    Vendor Ledger
                    </h1>
                    <p className="text-muted-foreground">
                    A vendor-wise breakdown of all your inflows and outflows.
                    </p>
                </div>
                <Button asChild>
                    <Link href="/dashboard/receivables/new"><PlusCircle className="mr-2 h-4 w-4" /> Add Transaction</Link>
                </Button>
            </header>
            <main>
                <Suspense fallback={<LedgerSkeleton />}>
                    <LedgerPageClient />
                </Suspense>
            </main>
        </div>
    );
}
