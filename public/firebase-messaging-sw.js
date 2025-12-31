// This file must be in the public directory.

// Import and initialize the Firebase SDK
// These scripts are dynamically imported by the Firebase SDK.
importScripts('https://www.gstatic.com/firebasejs/9.2.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.2.0/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker
// Be sure to replace the config values with your own
const firebaseConfig = {
  apiKey: "AIzaSyD8Gx8DAqIW4CvE-IkLEpjRKQtHS7Okcz4",
  authDomain: "coffee-spark-ai-barista-c7863.firebaseapp.com",
  projectId: "coffee-spark-ai-barista-c7863",
  storageBucket: "coffee-spark-ai-barista-c7863.appspot.com",
  messagingSenderId: "242030546202",
  appId: "1:242030546202:web:7ac032ae4ddad17b6fb0a3"
};

firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/icon-192x192.png'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
