# Interview Practice Partner

This is a personal project I developed to help practice for technical interviews. It is an AI-powered application that simulates a real interview environment, allowing me to practice answering questions verbally and receiving feedback on my performance.

## Project Overview

The goal of this application is to create a realistic interview simulation. Unlike standard chat interfaces, this tool focuses on voice interaction and context-aware questioning. I built it to parse my resume and job descriptions, ensuring the AI asks relevant, probing questions rather than generic ones.

## Setup Instructions

### Prerequisites
- Python 3.8 or higher
- A modern web browser (Chrome or Edge recommended for Web Speech API support)

### Running the Application
1.  Clone the repository or download the source code.
2.  Navigate to the project root directory.
3.  Run the startup script:
    - On Windows: Double-click `start_app.bat`
    - Alternatively, run via command line: `python backend/server.py`
4.  The application will automatically open in your default browser at `http://localhost:8087`.

### Configuration
- **API Key:** To use the full AI capabilities, you need an OpenAI API key. You can enter this in the Settings menu. The key is stored locally in your browser.
- **Mock Mode:** If no API key is provided, the application falls back to a "Mock Mode" for demonstration purposes, cycling through pre-defined questions.

## Code Structure and Function Descriptions

I organized the codebase into a clear frontend-backend structure. Here is a detailed breakdown of the key files and functions I implemented.

### Backend (`backend/server.py`)
This file handles the local server operations.
-   **`InterviewBackendHandler`**: A custom class inheriting from `SimpleHTTPRequestHandler`.
    -   **`do_GET`**: Handles requests to serve the frontend files and the `/api/history` endpoint to retrieve past interview records.
    -   **`do_POST`**: Manages data submission. It handles saving new interview history to `interview_history.json` and acts as a secure proxy for the OpenAI API (`/api/chat`), forwarding requests so the frontend doesn't need to expose API logic directly.
    -   **`do_OPTIONS`**: Implements CORS (Cross-Origin Resource Sharing) headers to allow safe communication between the browser and the server.

### Frontend Services (`frontend/js/services/`)
-   **`llm-service.js`**: This is the core logic for communicating with the AI.
    -   **`generateInterviewResponse(messages, apiKey)`**: This function decides whether to use the real AI or the mock mode.
        -   If an API key is present, it sends the conversation history to the backend proxy.
        -   If no key is present, it uses a local logic engine to select appropriate mock responses based on keywords (e.g., detecting "I don't know") or sequential ordering.
    -   **`generateFeedback(messages, config)`**: After an interview ends, this function compiles the transcript and sends a specific prompt to the AI to analyze my performance, scoring me on technical accuracy and communication.

### Frontend Components (`frontend/js/components/`)
I built the UI using React components to keep the interface modular.

-   **`Setup.js`**: Handles the initial configuration before an interview starts.
    -   **`extractTextFromPDF(file)`**: Uses the PDF.js library to read the binary content of an uploaded resume and convert it into raw text. This text is then injected into the system prompt.
    -   **`handleFileUpload(e)`**: Manages file selection, validation (ensuring it is a PDF or text file), and triggers the extraction process.
    -   **`handleStart()`**: Validates that all required fields (Role, Job Description) are filled before allowing navigation to the interview view.

-   **`Interview.js`**: The main view where the interview takes place.
    -   **`getSystemPrompt()`**: Dynamically constructs the "personality" of the AI. It embeds the job description, resume text, and specific rules (like "Don't ask for intro twice") into the initial system message.
    -   **`handleSend(text)`**: Processes user input. It updates the chat history, triggers the AI response, and handles special voice commands like "End Interview".
    -   **`speak(text)`**: Uses the browser's `SpeechSynthesis` API to convert the AI's text response into spoken audio.
    -   **`toggleMic()`**: Controls the `webkitSpeechRecognition` API to start or stop listening to my microphone.

-   **`AudioVisualizer.js`**: A canvas-based component that renders a dynamic waveform.
    -   **`draw()`**: A loop running on `requestAnimationFrame` that paints random bars when the microphone is active, providing visual feedback that the system is listening.

-   **`Timer.js`**: A countdown timer.
    -   **`useEffect` hook**: Sets up an interval that decrements the time every second. When it reaches zero, it triggers the `onTimeUp` callback to automatically end the interview.

-   **`Navigation.js`**: A simple functional component that renders the top navigation bar and handles view switching.

-   **`Settings.js`**: Manages global application preferences.
    -   It allows toggling between Dark/Light mode and securely inputting the OpenAI API key, which is then stored in the parent component's state.

### Main Entry Point (`frontend/js/main.js`)
-   **`App`**: The root component that orchestrates the entire application.
    -   It manages the global state: `currentView` (routing), `interviewConfig` (user settings), and `interviewHistory`.
    -   **`startInterview`**: Transitions the view and initializes the session data.
    -   **`endInterview`**: Triggers the feedback generation process and saves the result to both local storage and the backend.

## Design Decisions

### No-Build Approach
I deliberately chose not to use a bundler. For a project of this size, the complexity of configuring Webpack or Babel outweighs the benefits. Using ES Modules directly in the browser allows for rapid prototyping and easier debugging.

### Voice-First Interface
Since real interviews are verbal, I prioritized the voice interface over text. The UI includes a visualizer and clear indicators for when the AI is listening or speaking to mimic the flow of a conversation.

### Context-Aware System Prompts
To make the AI effective, I spent significant time refining the system prompts. The system is instructed to:
- Start with an introduction (and not repeat it).
- Cross-check project details from the resume.
- Provide hints if I struggle, rather than just giving the answer.
- Adapt its personality (Friendly vs. Strict) based on user settings.

### Local Persistence
I implemented a simple JSON-based storage system in the backend. This allows me to review past interview performance and scores without needing a complex database setup.
