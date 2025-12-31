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
  sendSignInLinkToEmail,
  isSignInWithEmailLink as isFirebaseSignInWithEmailLink,
  signInWithEmailLink as firebaseSignInWithEmailLink,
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


/* ---------------- TYPES ---------------- */
export type CreateUserProfileData = {
  uid: string;
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  providerId?: string;
  phoneNumber?: string | null;
};

/* ---------------- FIRESTORE PROFILE ---------------- */
const createUserProfile = async (userData: CreateUserProfileData) => {
  const userRef = doc(firestore, `users/${userData.uid}`);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    const {
      uid,
      email,
      displayName,
      photoURL,
      providerId,
      phoneNumber
    } = userData;

    const finalPhotoURL =
      photoURL || `https://i.pravatar.cc/150?u=${uid}`;
      
    const finalDisplayName = displayName || (phoneNumber ? `User ${phoneNumber.slice(-4)}` : email?.split('@')[0]) || 'New User';


    await setDoc(userRef, {
      uid: uid,
      email: email,
      displayName: finalDisplayName,
      photoURL: finalPhotoURL,
      providerId: providerId || 'password',
      phoneNumber: phoneNumber || null,
      createdAt: serverTimestamp(),
      lastInvoiceNumber: 0,
    });

    if (auth.currentUser && (auth.currentUser.photoURL !== finalPhotoURL || auth.currentUser.displayName !== finalDisplayName)) {
      await updateProfile(auth.currentUser, { photoURL: finalPhotoURL, displayName: finalDisplayName });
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

const actionCodeSettings = {
    url: typeof window !== 'undefined' ? `${window.location.origin}/login` : 'http://localhost:9002/login',
    handleCodeInApp: true,
};

export const sendSignInLink = (email: string) => {
    window.localStorage.setItem('emailForSignIn', email);
    return sendSignInLinkToEmail(auth, email, actionCodeSettings);
}

export const isSignInWithEmailLink = (url: string) => {
    return isFirebaseSignInWithEmailLink(auth, url);
}

export const signInWithEmailLink = async (email: string, url: string) => {
    const result = await firebaseSignInWithEmailLink(auth, email, url);
    const user = result.user;

    await createUserProfile({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        providerId: 'emailLink',
    });

    return result;
}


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
export const setUpRecaptcha = (onVerify: () => void) => {
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
        // Ensure the container exists before trying to render.
        const recaptchaContainer = document.getElementById('recaptcha-container');
        if (recaptchaContainer) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainer, {
                'size': 'normal',
                'callback': (response: any) => {
                    // reCAPTCHA solved. Let the form component know it can proceed.
                    onVerify();
                },
                'expired-callback': () => {
                    // Response expired. Ask user to solve reCAPTCHA again.
                     console.log('reCAPTCHA expired');
                }
            });
            window.recaptchaVerifier.render();
        }
    }
}

export const signInWithPhone = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult> => {
    return signInWithPhoneNumber(auth, phoneNumber, appVerifier);
}

export const confirmPhoneCode = async (confirmationResult: ConfirmationResult, code: string) => {
    const result = await confirmationResult.confirm(code);
    const user = result.user;

    await createUserProfile({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        providerId: 'phone',
        phoneNumber: user.phoneNumber,
    });

    return result;
}


/* ---------------- COMMON ---------------- */
export const signOutUser = () => {
  return signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// Extend the Window interface
declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    grecaptcha?: any;
    emailForSignIn?: string;
  }
}
