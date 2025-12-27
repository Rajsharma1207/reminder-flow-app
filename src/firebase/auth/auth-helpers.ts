
'use server';
import { headers } from 'next/headers';
import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from './admin-config';

// This is a helper function to get the user from the server-side.
// It uses the Firebase Admin SDK to verify the token from the request headers.
export async function getAuthenticatedUser() {
  const auth = getAuth(getAdminApp());
  const idToken = headers().get('Authorization')?.split('Bearer ')[1];

  if (!idToken) {
    return null;
  }

  try {
    const decodedToken = await auth.verifyIdToken(idToken);
    const user = await auth.getUser(decodedToken.uid);
    return user;
  } catch (error) {
    console.error('Error verifying auth token:', error);
    return null;
  }
}

// NOTE: This helper is NOT USED in the final implementation because it requires
// a client-side component to forward the auth token in the headers for every
// server-side request, which adds complexity.
// The final implementation uses a simpler pattern:
// 1. A client-side `DashboardLayout` checks for an authenticated user.
// 2. If no user, it redirects to the login page.
// 3. If a user exists, it renders the child `page.tsx`.
// 4. The server-side `page.tsx` now calls a `data-access.ts` function.
// 5. This `data-access.ts` function *must re-initialize the client SDK* to get the current auth state.
// This is a temporary workaround due to the limitations of using the Firebase Client SDK in Server Components.
// A more robust solution would involve a full server-side session management system.
