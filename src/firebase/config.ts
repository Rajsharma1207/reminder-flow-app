// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

// TODO: Add your Firebase project's configuration here
// 1. Go to your project's settings in the Firebase console.
// 2. In the "General" tab, scroll down to "Your apps".
// 3. For your web app, click the "Config" radio button.
// 4. Copy the `firebaseConfig` object and paste it here.
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

// 🔥 VERY IMPORTANT: export app
export const firebaseApp = initializeApp(firebaseConfig);
