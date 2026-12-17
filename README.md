StudyMate AI

An AI-powered study assistant designed to make learning easier, smarter, and more productive.

StudyMate AI helps students understand concepts, ask questions, and interact with their study materials using Google's Gemini AI.

Features

AI Chat: Ask questions and receive AI-generated responses.

Streaming Responses: View responses as they are generated.

Chat History: Create, switch between, and delete conversations.

Message Actions: Copy, edit, and regenerate messages.

Stop Generation: Stop an AI response while it is being generated.

PDF Upload: Upload PDF study materials.

PDF Text Extraction: Extract text from normal PDFs.

OCR Support: Extract text from scanned PDFs using Tesseract.js.

Document-Based Questions: Ask questions about uploaded PDF documents.

Responsive Interface: Use the application on different screen sizes.

Technologies Used

Frontend

HTML5

CSS3

JavaScript

Backend

Node.js

Express.js

Google Gemini API

Multer

PDF.js

Tesseract.js

@napi-rs/canvas

dotenv

CORS

Project Structure

studymate-ai/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env              (Create locally)
│
├── studymate-ai-vanilla/
│   ├── index.html
│   ├── assets/
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── app.js
│       ├── chat.js
│       ├── storage.js
│       └── ui.js
│
├── app/                  (Next.js experiment)
├── package.json
├── package-lock.json
├── README.md
└── .gitignore

Installation and Setup

1. Clone the repository

git clone https://github.com/Shivanshusingh-codex/studymate-ai.git

2. Open the project

cd studymate-ai

3. Install backend dependencies

cd backend
npm install

4. Configure environment variables

Create a .env file inside the backend folder.

Add your Gemini API key:

GEMINI_API_KEY=your_gemini_api_key

Never upload your actual API key to GitHub.

5. Start the backend

From the backend directory, run:

npm run dev

The backend runs at:

http://localhost:5000

6. Start the frontend

Open the studymate-ai-vanilla folder in VS Code.

Open index.html.

Use the VS Code Live Server extension.

The frontend will usually run at http://127.0.0.1:5500.

Keep the backend terminal running while using the application.

PDF Processing

StudyMate AI supports PDF uploads and document-based questions.

It uses:

PDF.js: Extracts selectable text from PDF documents.

Tesseract.js: Performs OCR on scanned PDF pages.

Canvas: Renders PDF pages for OCR processing.

AI Integration

StudyMate AI uses Google's Gemini API.

The Express backend sends user questions and conversation context to Gemini and streams generated responses to the frontend.

Security

Store API keys in the local .env file.

Never commit .env files or expose API keys publicly.

Keep environment files excluded through .gitignore.

Current Project Status

Under Development

The application currently supports AI chat, streaming responses, conversation history, PDF uploads, document-based questions, and OCR for scanned PDFs.

Future Improvements

User authentication

Persistent cloud-based chat history

Improved PDF attachment interface

Multiple document support

Study notes and summaries

Quiz generation

Deployment and mobile-friendly improvements

Author

Shivanshu Singh

GitHub: Shivanshusingh-codex

If you find this project interesting, consider giving the repository a star!