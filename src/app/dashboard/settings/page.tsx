
'use server';

import { Suspense } from "react";
import SettingsPageClient, { SettingsSkeleton } from "./SettingsPageClient";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getSettingsData } from "./data-access";


export default async function SettingsPage() {
    const { initialProfile, activityLogs, vendors } = await getSettingsData();

    return (
        <div className="w-full max-w-4xl mx-auto pb-24">
            <header className="mb-8 flex items-center justify-between">
                <div className="flex-1">
                <h1 className="text-3xl font-bold font-headline tracking-tight">Account Settings</h1>
                <p className="text-muted-foreground">
                    Manage your account and application settings.
                </p>
                </div>
                <ThemeToggle />
            </header>

            <Suspense fallback={<SettingsSkeleton />}>
                <SettingsPageClient 
                    initialProfile={initialProfile}
                    activityLogs={activityLogs}
                    vendors={vendors}
                />
            </Suspense>
        </div>
    )
}
