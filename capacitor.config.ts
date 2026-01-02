
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.reminderflow',
  appName: 'ReminderFlow',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    // The following is necessary to avoid host name issues on Android
    hostname: 'localhost',
    // The URL from which the app will be served.
    // This is required for Capacitor to work with a dynamic Next.js app.
    url: 'http://localhost:3000',
    // Whether to reload the app when a file changes
    cleartext: true,
  },
};

export default config;
