
import { initializeApp, getApp, getApps, cert } from 'firebase-admin/app';

// IMPORTANT: The Firebase Admin SDK requires service account credentials.
// These should NEVER be exposed on the client-side.
// This file is intended for SERVER-SIDE USE ONLY.
//
// 1. Go to your Firebase project settings -> Service accounts.
// 2. Click "Generate new private key".
// 3. A JSON file will be downloaded. Copy its contents.
// 4. Create a new environment variable `FIREBASE_ADMIN_SDK_CONFIG` and paste the JSON content.
//    In a local environment, you can create a `.env.local` file for this.
//
// .env.local example:
// FIREBASE_ADMIN_SDK_CONFIG='{"type":"service_account", "project_id": "...", ...}'

const serviceAccount = process.env.FIREBASE_ADMIN_SDK_CONFIG
  ? JSON.parse(process.env.FIREBASE_ADMIN_SDK_CONFIG)
  : undefined;

export const getAdminApp = () => {
    if (!getApps().length) {
        if (!serviceAccount) {
            throw new Error('Firebase Admin SDK configuration not found. Please set the FIREBASE_ADMIN_SDK_CONFIG environment variable.');
        }
        return initializeApp({
            credential: cert(serviceAccount),
        });
    }
    return getApp();
}
