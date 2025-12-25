'use client';

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
  type User,
  signInWithPhoneNumber,
  type ConfirmationResult,
  type RecaptchaVerifier
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { initializeFirebase } from '..';

const { auth, firestore } = initializeFirebase();

export type CreateUserProfileData = {
    uid: string;
    email: string | null;
    displayName?: string | null;
    photoURL?: string | null;
    providerId?: string;
}

// Function to create a user profile in Firestore
const createUserProfile = async (userData: CreateUserProfileData) => {
  const userRef = doc(firestore, `users/${userData.uid}`);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const { uid, email, displayName, photoURL, providerId } = userData;
    const createdAt = serverTimestamp();
    const dataToSave = {
        uid,
        email,
        displayName: displayName || email?.split('@')[0] || 'User',
        photoURL: photoURL || `https://i.pravatar.cc/150?u=${uid}`,
        createdAt,
        providerId: providerId || 'password',
      };
    
    setDoc(userRef, dataToSave).catch(async (serverError) => {
      // This is a critical operation. If it fails due to permissions,
      // it's important to know why.
      const { FirestorePermissionError } = await import('../errors');
      const { errorEmitter } = await import('../error-emitter');

      const permissionError = new FirestorePermissionError({
        path: userRef.path,
        operation: 'create',
        requestResourceData: dataToSave,
      });
      errorEmitter.emit('permission-error', permissionError);
      console.error("Error creating user profile:", serverError); // Also log original
    });
  }
};

// Sign up with email and password
export const signUpWithEmail = async (email: string, password: string, additionalData?: { displayName: string }) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  if (additionalData?.displayName) {
      await updateProfile(user, { displayName: additionalData.displayName });
  }

  await createUserProfile({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    providerId: user.providerData[0]?.providerId
  });

  return userCredential;
};

// Sign in with email and password
export const signInWithEmail = async (email: string, password: string) => {
  return await signInWithEmailAndPassword(auth, email, password);
};

// Sign in with Google
export const signInWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  // This will create a profile only if one doesn't already exist.
  await createUserProfile({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    providerId: user.providerData[0]?.providerId
  });

  return result;
};

// Sign out
export const signOutUser = async () => {
  return await signOut(auth);
};


// Phone OTP Sign-in
export const sendPhoneOtp = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult> => {
    return await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
};

export const verifyPhoneOtp = async (confirmationResult: ConfirmationResult, code: string) => {
    const result = await confirmationResult.confirm(code);
    const user = result.user;

    await createUserProfile({
        uid: user.uid,
        email: user.email, // Phone users may not have an email
        displayName: user.phoneNumber, // Use phone number as display name
        photoURL: user.photoURL,
        providerId: user.providerData[0]?.providerId
    });

    return result;
}


// Listen for auth state changes
export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
