'use client';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
  signInWithPhoneNumber,
  type User,
  type ConfirmationResult,
  type RecaptchaVerifier,
} from 'firebase/auth';

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { useFirebase } from '@/firebase';

const { auth, firestore } = useFirebase();

/* ---------------- TYPES ---------------- */

export type CreateUserProfileData = {
  uid: string;
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  providerId?: string;
};

/* ---------------- FIRESTORE PROFILE ---------------- */

const createUserProfile = async (userData: CreateUserProfileData) => {
  if (!firestore) return;
  const userRef = doc(firestore, `users/${userData.uid}`);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    const photoURL = userData.photoURL || `https://i.pravatar.cc/150?u=${userData.uid}`;
    
    await setDoc(userRef, {
      uid: userData.uid,
      email: userData.email,
      displayName:
        userData.displayName ||
        userData.email?.split('@')[0] ||
        'User',
      photoURL: photoURL,
      providerId: userData.providerId || 'password',
      createdAt: serverTimestamp(),
    });

    if (auth.currentUser && !auth.currentUser.photoURL) {
      updateProfile(auth.currentUser, { photoURL });
    }
  }
};

/* ---------------- EMAIL AUTH ---------------- */

export const signUpWithEmail = async (
  email: string,
  password: string,
  additionalData?: { displayName: string }
) => {
  if (!auth) throw new Error('Auth service is not initialized.');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const user = cred.user;

  if (additionalData?.displayName) {
    await updateProfile(user, {
      displayName: additionalData.displayName,
    });
  }

  await createUserProfile({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    providerId: 'password',
  });

  return cred;
};

export const signInWithEmail = async (email: string, password: string) => {
  if (!auth) throw new Error('Auth service is not initialized.');
  return await signInWithEmailAndPassword(auth, email, password);
};

/* ---------------- GOOGLE AUTH (REDIRECT) ---------------- */

export const signInWithGoogle = async () => {
  if (!auth) throw new Error('Auth service is not initialized.');
  const provider = new GoogleAuthProvider();
  await signInWithRedirect(auth, provider);
};

/* ✅ CALL THIS ON APP LOAD */
export const handleGoogleRedirectResult = async () => {
  if (!auth) return;
  const result = await getRedirectResult(auth);

  if (result?.user) {
    const user = result.user;

    await createUserProfile({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      providerId: user.providerData[0]?.providerId,
    });

    return user;
  }
};

/* ---------------- PHONE AUTH ---------------- */

export const sendPhoneOtp = async (
  phoneNumber: string,
  appVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
    if (!auth) throw new Error('Auth service is not initialized.');
  return await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
};

export const verifyPhoneOtp = async (
  confirmationResult: ConfirmationResult,
  code: string
) => {
  const result = await confirmationResult.confirm(code);
  const user = result.user;

  await createUserProfile({
    uid: user.uid,
    email: user.email,
    displayName: user.phoneNumber,
    photoURL: user.photoURL,
    providerId: user.providerData[0]?.providerId,
  });

  return result;
};

/* ---------------- COMMON ---------------- */

export const signOutUser = async () => {
  if (!auth) throw new Error('Auth service is not initialized.');
  return await signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};
