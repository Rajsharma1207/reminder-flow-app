# Firebase Studio

This is a NextJS starter in Firebase Studio.

## Getting Started

To get started, take a look at src/app/page.tsx.

## Enabling AI Features

This application uses Google AI for its intelligent features. To enable them, you must provide a Google AI API key:

1.  Visit [Google AI Studio](https://makersuite.google.com/app/apikey) to create and copy your API key.
2.  Paste your key into the `.env` file in this project:

    ```.env
    GEMINI_API_KEY=YOUR_API_KEY_HERE
    ```

The application will automatically pick up the key.
