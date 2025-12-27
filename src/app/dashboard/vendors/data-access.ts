
'use server';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Vendor, Automation } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

// This file is no longer used for fetching data on the vendors list page.
// Data fetching has been moved to the client-side `VendorList` component
// using the `useVendor` and `useCollection` hooks to ensure real-time updates.
// This file is kept to avoid breaking imports but can be removed in a future cleanup.
