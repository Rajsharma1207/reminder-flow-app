// This file needs to be in the public directory to work as a service worker.

// Import the Firebase app and messaging libraries.
// See: https://firebase.google.com/docs/web/messaging/js/init
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

// Your web app's Firebase configuration.
// This is the same config from your src/firebase/config.ts
const firebaseConfig = {
  apiKey: "AIzaSyD8Gx8DAqIW4CvE-IkLEpjRKQtHS7Okcz4",
  authDomain: "coffee-spark-ai-barista-c7863.firebaseapp.com",
  projectId: "coffee-spark-ai-barista-c7863",
  storageBucket: "coffee-spark-ai-barista-c7863.appspot.com",
  messagingSenderId: "242030546202",
  appId: "1:242030546202:web:7ac032ae4ddad17b6fb0a3",
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// This function will be triggered when the app is in the background or closed.
onBackgroundMessage(messaging, (payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );

  // Customize the notification appearance.
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: "/icon-192x192.png", // Make sure you have an icon in your public folder.
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
