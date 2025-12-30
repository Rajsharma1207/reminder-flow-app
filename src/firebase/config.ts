
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

// TODO: Add your Firebase project's configuration here
// 1. Go to your project's settings in the Firebase console.
// 2. In the "General" tab, scroll down to "Your apps".
// 3. For your web app, click the "Config" radio button.
// 4. Copy the `firebaseConfig` object and paste it here.
export const firebaseConfig = {
  apiKey: "AIzaSyD8Gx8DAqIW4CvE-IkLEpjRKQtHS7Okcz4",
  authDomain: "coffee-spark-ai-barista-c7863.firebaseapp.com",
  projectId: "coffee-spark-ai-barista-c7863",
  storageBucket: "coffee-spark-ai-barista-c7863.appspot.com",
  messagingSenderId: "242030546202",
  appId: "1:242030546202:web:7ac032ae4ddad17b6fb0a3",
};

// 🔥 VERY IMPORTANT: export app
export const firebaseApp = initializeApp(firebaseConfig);
