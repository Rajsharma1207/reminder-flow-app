
'use server'

// This file previously contained getDashboardData, which used an unreliable
// server-side auth check (getAuth().currentUser). This was causing the dashboard
// to get stuck in a loading state because the user was never found.
//
// The logic has been moved to DashboardPageClient.tsx, which uses the reliable
// client-side `useUser` and `useCollection` hooks. This ensures data is only
// fetched *after* authentication is confirmed.
//
// This file is now empty but is kept to avoid breaking imports if it were
// referenced elsewhere. A better long-term solution is to remove this file
// in a future cleanup.
