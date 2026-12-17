StudyMate AI

An AI-powered study assistant designed to make learning easier, smarter, and more productive.

StudyMate AI is an educational AI application that helps students understand concepts, ask questions, and interact with their study materials using artificial intelligence.

Features

AI Chat: Ask questions and receive AI-generated responses.

Streaming Responses: View AI responses as they are generated.

Chat History: Create, switch between, and delete conversations.

Message Actions: Copy, edit, and regenerate messages.

Stop Generation: Stop an AI response while it is being generated.

PDF Upload: Upload PDF study materials.

PDF Text Extraction: Extract text from PDFs, including scanned documents using OCR.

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

dotenv

CORS

Project Structure

studymate-ai/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env
│
├── studymate-ai-vanilla/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── chat.js
│   │   ├── storage.js
│   │   └── ui.js
│   └── backend/
│
├── app/
├── package.json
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

Add your Gemini API key using the environment variable name expected by server.js.

Never upload your actual API key to GitHub.

5. Start the backend

npm run dev

The backend runs at:

http://localhost:5000

6. Start the frontend

Open the studymate-ai-vanilla folder in VS Code.

Use the Live Server extension to open index.html.

The frontend will usually run at:

http://127.0.0.1:5500

AI Integration

StudyMate AI uses Google's Gemini API to generate AI responses.

The backend communicates with Gemini and streams responses to the frontend.

PDF Processing

The application supports PDF uploads and document-based questions.

It uses:

PDF.js for extracting text from PDFs.

Tesseract.js for OCR-based text recognition.

Canvas for rendering PDF pages during OCR processing.

Future Improvements

User authentication

Persistent cloud-based chat history

Improved PDF attachment interface

Multiple document support

Study notes and summaries

Quiz generation

Deployment and mobile-friendly improvements

Project Status

Currently under development.

More features and improvements will be added over time.

Author

Shivanshu Singh

GitHub: Shivanshusingh-codex

If you find this project interesting, consider giving the repository a star!