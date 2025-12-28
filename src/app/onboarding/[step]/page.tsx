
'use client';
import { Suspense } from 'react';
import OnboardingClient from '../OnboardingClient';

function OnboardingSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
            <div className="w-full max-w-md animate-pulse">
                <div className="mb-8 flex flex-col items-center gap-2">
                    <div className="h-10 w-10 rounded-full bg-muted"></div>
                    <div className="h-8 w-48 rounded-md bg-muted"></div>
                    <div className="h-4 w-64 rounded-md bg-muted"></div>
                </div>
                <div className="space-y-8 rounded-lg border bg-card p-8">
                    <div className="h-4 w-24 rounded-md bg-muted"></div>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <div className="h-4 w-20 rounded-md bg-muted"></div>
                            <div className="h-10 w-full rounded-md bg-muted"></div>
                        </div>
                         <div className="space-y-2">
                            <div className="h-4 w-20 rounded-md bg-muted"></div>
                            <div className="h-10 w-full rounded-md bg-muted"></div>
                        </div>
                    </div>
                    <div className="h-10 w-full rounded-md bg-muted"></div>
                </div>
            </div>
        </div>
    )
}

export default function OnboardingPage({ params }: { params: { step: string } }) {
    const step = parseInt(params.step, 10);

    return (
        <Suspense fallback={<OnboardingSkeleton />}>
            <OnboardingClient step={step} />
        </Suspense>
    );
}
