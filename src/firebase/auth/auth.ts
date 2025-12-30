
'use client';

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { firebaseApp } from '../config';

const auth = getAuth(firebaseApp);
const firestore = getFirestore(firebaseApp);

// Store the confirmation result for phone auth
let confirmationResult: ConfirmationResult | null = null;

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
  const userRef = doc(firestore, `users/${userData.uid}`);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    const photoURL =
      userData.photoURL || `https://i.pravatar.cc/150?u=${userData.uid}`;

    await setDoc(userRef, {
      uid: userData.uid,
      email: userData.email,
      displayName:
        userData.displayName || userData.email?.split('@')[0] || 'User',
      photoURL: photoURL,
      providerId: userData.providerId || 'password',
      createdAt: serverTimestamp(),
      lastInvoiceNumber: 0,
    });

    if (auth.currentUser && auth.currentUser.photoURL !== photoURL) {
      await updateProfile(auth.currentUser, { photoURL });
    }
  }
};

/* ---------------- EMAIL AUTH ---------------- */
export const signUpWithEmail = async (
  email: string,
  password: string,
  additionalData?: { displayName: string }
) => {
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

export const signInWithEmail = (email: string, password: string) => {
  return signInWithEmailAndPassword(auth, email, password);
};

/* ---------------- GOOGLE AUTH ---------------- */
export const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    await createUserProfile({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        providerId: user.providerData[0]?.providerId,
    });

    return result;
}


/* ---------------- PHONE AUTH ---------------- */
const getRecaptchaVerifier = () => {
    if ((window as any).recaptchaVerifier) {
        return (window as any).recaptchaVerifier;
    }
    const recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'callback': (response: any) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
      }
    });
    (window as any).recaptchaVerifier = recaptchaVerifier;
    return recaptchaVerifier;
};

export const signInWithPhone = async (phoneNumber: string) => {
    const appVerifier = getRecaptchaVerifier();
    confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
    return confirmationResult;
};

export const verifyOtp = async (otp: string) => {
    if (!confirmationResult) {
        throw new Error("No phone number sign-in attempt in progress. Please request an OTP first.");
    }
    const result = await confirmationResult.confirm(otp);
    const user = result.user;

     await createUserProfile({
        uid: user.uid,
        email: user.email, // Phone users might not have an email
        displayName: user.displayName || user.phoneNumber, // Use phone number as name if not set
        photoURL: user.photoURL,
        providerId: user.providerData[0]?.providerId,
    });

    // Clear the confirmation result after use
    confirmationResult = null;
    return result;
}

/* ---------------- COMMON ---------------- */
export const signOutUser = () => {
  return signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
