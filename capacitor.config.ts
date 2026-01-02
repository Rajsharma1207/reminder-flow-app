
import type { CapacitorConfig } from '@capacitor/cli';

// IMPORTANT:
// In the "server.url" property below, you need to replace "YOUR_COMPUTER_IP_ADDRESS"
// with your computer's actual IP address on your local network.
//
// How to find your IP address:
// - macOS: Open System Settings > Wi-Fi > Details... > IP Address.
// - Windows: Open Command Prompt and type `ipconfig`. Look for the "IPv4 Address".
//
// The port must match the port you use for the `npm run dev` command (e.g., 9002).

const config: CapacitorConfig = {
  appId: 'com.example.reminderflow',
  appName: 'ReminderFlow',
  webDir: 'src', // webDir is not used when a live server is configured, but must be a valid directory.
  server: {
    // Replace this with your computer's IP address and the Next.js port.
    url: 'http://192.168.1.100:9002', // <-- 🔴 IMPORTANT: CHANGE THIS IP
    cleartext: true,
  },
};

export default config;
