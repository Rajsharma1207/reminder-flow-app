
'use server';
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor, Payment } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';
import { getAuthenticatedUser } from '@/firebase/auth/auth-helpers';


// This file is no longer used for fetching data on the receivable detail page.
// Data fetching has been moved to the client-side `ReceivableDetailClient` component
// to ensure it runs with proper, real-time user authentication.
// This prevents 404 errors caused by unreliable server-side auth checks.
// This file can be removed in a future cleanup.
export async function getReceivable(receivableId: string) {
    return {
        receivable: null,
        vendor: null,
        payments: []
    }
}
