// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyCKPMEapgxgndeP7JVm_ikess8kk7cnbfg",
  authDomain: "reminderflow-a49a1.firebaseapp.com",
  projectId: "reminderflow-a49a1",
  storageBucket: "reminderflow-a49a1.appspot.com",
  messagingSenderId: "1091583842593",
  appId: "1:1091583842593:web:73c2b336e68078864a73b5",
};

// 🔥 VERY IMPORTANT: export app
export const firebaseApp = initializeApp(firebaseConfig);
