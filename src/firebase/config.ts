
// Import the functions you need from the SDKs you need
import { initializeApp, getApp, getApps } from "firebase/app";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyCHuLxqWagnEynvC5uHQjSmkPELyvE1WTk",
  authDomain: "studio-8131045803-34088.firebaseapp.com",
  projectId: "studio-8131045803-34088",
  storageBucket: "studio-8131045803-34088.appspot.com",
  messagingSenderId: "498614371246",
  appId: "1:498614371246:web:f9cf889c374ff08f58be3f"
};

// 🔥 VERY IMPORTANT: export app
export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

if (typeof window !== 'undefined') {
    const { getAuth } = require('firebase/auth');
    const auth = getAuth(firebaseApp);
    if (auth) {
        // This is a workaround for the `auth/unauthorized-domain` error
        // in specific development environments like this one.
        auth.tenantId = auth.config.authDomain;
    }
}
