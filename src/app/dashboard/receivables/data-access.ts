
'use server';

import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { firebaseApp } from '@/firebase/config';
import type { Receivable, Vendor } from '@/lib/types';
import { unstable_noStore as noStore } from 'next/cache';

// This file is no longer used for fetching data on the receivables list page.
// Data fetching has been moved to the client-side `ReceivablesList` component
// to ensure real-time updates after a new transaction is created.
// This file is kept to avoid breaking imports but can be removed in a future cleanup.
