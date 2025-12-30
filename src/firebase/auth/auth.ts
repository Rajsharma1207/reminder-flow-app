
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


/* ---------------- COMMON ---------------- */
export const signOutUser = () => {
  return signOut(auth);
};

export const onAuthChange = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
