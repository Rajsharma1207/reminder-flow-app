
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyD8Gx8DAqIW4CvE-IkLEpjRKQtHS7Okcz4",
  authDomain: "coffee-spark-ai-barista-c7863.firebaseapp.com",
  projectId: "coffee-spark-ai-barista-c7863",
  storageBucket: "coffee-spark-ai-barista-c7863.firebasestorage.app",
  messagingSenderId: "242030546202",
  appId: "1:242030546202:web:7ac032ae4ddad17b6fb0a3"
};

// 🔥 VERY IMPORTANT: export app
export const firebaseApp = initializeApp(firebaseConfig);
