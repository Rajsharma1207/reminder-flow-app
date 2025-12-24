# **App Name**: ReminderFlow

## Core Features:

- Authentication: Secure user authentication via Email/Password, Google Sign-In, and Phone OTP (optional). Firebase Authentication handles user credentials securely.
- Vendor Management: Create, manage, and categorize vendors with key details. Import via CSV. Swipe actions to quickly message, snooze, or edit. Store vendors in Firestore.
- Reminder Flow Builder: Step-based flow builder to define reminder schedules. Select vendors, triggers (due date, after invoice, no response, recurring), message templates (with variables), channels (SMS, WhatsApp, Email), and conditions (stop on payment, escalate). Save reminders in Firestore.
- Intelligent Reminder Timing: AI-powered tool that analyzes past vendor response patterns to recommend the optimal reminder time. This feature is designed to reduce the risk of missed messages.
- Activity & Logs: Track all message activity with statuses (sent, failed, scheduled), timestamps, vendor details, and message previews. Store logs in Firestore for auditing and reporting.
- Settings & Configuration: Configure message APIs (Twilio, WhatsApp Business), default message templates, business hours, language, and dark mode. 
- Home Dashboard: Provides a greeting message, summary cards for pending reminders, sent messages, and overdue vendors, a 'Create Reminder Flow' CTA, and recent activity previews.

## Style Guidelines:

- Primary color: Dark saturated blue (#3498DB) to convey trust, reliability, and a professional feel, nodding to SaaS aesthetics.
- Background color: Very light blue (#EBF5FB) to provide a clean and unobtrusive backdrop.
- Accent color: Saturated violet (#8E44AD) to highlight key actions and interactive elements.
- Body text: 'PT Sans', a versatile and humanist sans-serif, for clean readability.
- Headline font: 'Space Grotesk' sans-serif, for headings. Its futuristic aesthetic suits the application.
- Use minimalist line icons throughout the app to represent actions, statuses, and categories.
- Card-based layout with rounded corners to provide a clean, organized, and modern appearance.
- Subtle transitions and animations to indicate state changes and provide visual feedback on interactions.