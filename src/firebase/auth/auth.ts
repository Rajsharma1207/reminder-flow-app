'use client';

import {
  getAuth,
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
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { firebaseApp } from '../config';

const auth = getAuth(firebaseApp);
const firestore = getFirestore(firebaseApp);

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
    });

    if (auth.currentUser && !auth.currentUser.photoURL) {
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

/* ---------------- GOOGLE AUTH (REDIRECT) ---------------- */
export const signInWithGoogle = () => {
  const provider = new GoogleAuthProvider();
  return signInWithRedirect(auth, provider);
};

/* ✅ CALL THIS ON APP LOAD */
export const handleGoogleRedirectResult = async () => {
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
export const sendPhoneOtp = (
  phoneNumber: string,
  appVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
  return signInWithPhoneNumber(auth, phoneNumber, appVerifier);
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
export const signOutUser = () => {
  return signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
