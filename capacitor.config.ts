
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.reminderflow',
  appName: 'ReminderFlow',
  webDir: '.next',
  server: {
    androidScheme: 'https',
  },
};

export default config;
