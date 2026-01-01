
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
  sendSignInLinkToEmail,
  isSignInWithEmailLink as isFirebaseSignInWithEmailLink,
  signInWithEmailLink as firebaseSignInWithEmailLink,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  type ConfirmationResult,
  type User,
  signInWithRedirect,
  getRedirectResult,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { firebaseApp } from '../config';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '../errors';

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
export const createUserProfile = async (userData: CreateUserProfileData) => {
  const userRef = doc(firestore, `users/${userData.uid}`);
  const snap = await getDoc(userRef);

  // Only create a profile if it doesn't exist.
  // This prevents overwriting onboarding data.
  if (!snap.exists()) {
    const {
      uid,
      email,
      displayName,
      photoURL,
      providerId,
      phoneNumber
    } = userData;
    
    // Ensure a display name exists, falling back to a generic name.
    const finalDisplayName = displayName || (email ? email.split('@')[0] : 'New User');

    const newUserProfileData = {
        uid: uid,
        email: email,
        displayName: finalDisplayName,
        photoURL: photoURL || `https://i.pravatar.cc/150?u=${uid}`,
        providerId: providerId || 'password',
        phoneNumber: phoneNumber || null,
        createdAt: serverTimestamp(),
        onboardingCompleted: false,
        lastInvoiceNumber: 0,
    };
    
    setDoc(userRef, newUserProfileData, { merge: true }).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'create',
            requestResourceData: newUserProfileData,
        } satisfies SecurityRuleContext);
        errorEmitter.emit('permission-error', permissionError);
    });

    // Update the Firebase Auth profile if it's different.
    // This is useful for Google Sign-In where the name might be available.
    if (auth.currentUser && auth.currentUser.displayName !== finalDisplayName) {
      await updateProfile(auth.currentUser, { displayName: finalDisplayName });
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

  // Immediately update the auth profile with the display name.
  if (additionalData?.displayName) {
    await updateProfile(user, {
      displayName: additionalData.displayName,
    });
  }

  // Create the corresponding Firestore document.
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
    if (typeof window !== 'undefined') {
        window.localStorage.setItem('emailForSignIn', email);
    }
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
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        await createUserProfile({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            providerId: result.providerId,
        });
        return user;
    } catch (error) {
        console.error("Error during Google sign-in:", error);
        throw error;
    }
}

// Add a new function to handle the result of the redirect
export const handleGoogleRedirectResult = async () => {
    try {
        const result = await getRedirectResult(auth);
        if (result) {
            const user = result.user;
            // Ensure the profile is created, which is critical after a redirect.
            await createUserProfile({
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                providerId: result.providerId,
            });
            return user;
        }
        return null;
    } catch (error) {
        console.error("Error getting Google redirect result:", error);
        return null;
    }
}



/* ---------------- PHONE AUTH ---------------- */
export const getRecaptchaVerifier = (container: HTMLElement): RecaptchaVerifier => {
  // Ensure this function is only called on the client
  if (typeof window === 'undefined') {
    throw new Error("reCAPTCHA can only be initialized on the client.");
  }
  
  // Clear any previous verifier instance
  if (window.recaptchaVerifier) {
      window.recaptchaVerifier.clear();
  }

  // Set the window property to signal enterprise reCAPTCHA usage.
  (window as any).recaptchaEnterprise = true;

  const verifier = new RecaptchaVerifier(auth, container, {
    'size': 'invisible'
  });
  window.recaptchaVerifier = verifier;
  return verifier;
}


export const signInWithPhone = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult> => {
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
    return confirmationResult;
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
    displayNameForPhoneAuth?: string;
  }
}
