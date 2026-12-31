# StudyMate AI

An AI-powered study assistant that helps students learn, understand concepts, and interact with their study materials using Google's Gemini AI.

## Features

- AI-powered chat with streaming responses.
- User authentication and session management.
- Persistent chat history.
- Create, switch, search, and delete conversations.
- Edit and regenerate messages.
- Stop response generation.
- PDF upload and document preview.
- PDF text extraction.
- OCR support for scanned PDFs.
- Document-based question answering.
- Cloud-based database and document storage.
- Responsive user interface.

## Technology Stack

### Frontend
- HTML5
- CSS3
- Vanilla JavaScript

### Backend
- Node.js
- Express.js
- Google Gemini API
- Multer
- PDF.js
- Tesseract.js
- CORS

### Database and Storage
- Supabase PostgreSQL
- Supabase Storage

## Project Structure

```text
studymate-ai/
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── database/
│
├── studymate-ai-vanilla/
│   ├── index.html
│   ├── css/
│   └── js/
│
├── supabase/
│
├── backups/
├── .gitignore
└── README.md
```

## Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/Shivanshusingh-codex/studymate-ai.git
cd studymate-ai
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `backend` directory.

Configure the required variables:

```env

NODE_ENV=development
PORT=5000

GEMINI_API_KEY=your_gemini_api_key

DATABASE_URL=your_supabase_postgresql_connection_string

SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_STORAGE_BUCKET=your_storage_bucket_name

FRONTEND_ORIGINS=http://localhost:8080,http://localhost:5500,http://localhost:5501,http://127.0.0.1:8080,http://127.0.0.1:5500,http://127.0.0.1:5501


### 4. Start the backend

From the `backend` directory:

```bash
npm run dev
```

The backend runs locally on:

```text
http://localhost:5000
```

### 5. Start the frontend

Open `studymate-ai-vanilla/index.html` using VS Code Live Server.

The frontend will usually run on:

```text
http://127.0.0.1:5500
```

Keep the backend running while using the application.

## AI Integration

StudyMate AI uses Google's Gemini API through the Express backend.

The backend processes user messages, manages conversation context, and streams AI-generated responses to the frontend.

## PDF Processing

The application supports PDF uploads and document-based questions.

- PDF.js extracts selectable text.
- Tesseract.js provides OCR for scanned documents.
- Supabase Storage stores uploaded documents.

## Deployment

The application is designed for separate frontend and backend deployment.

- Frontend: Static hosting.
- Backend: Node.js hosting.
- Database: Supabase PostgreSQL.
- File storage: Supabase Storage.
- AI: Google Gemini API.

Production environment variables and allowed frontend origins must be configured on the backend hosting platform.

## Security

- Keep API keys and database credentials in environment variables.
- Never expose the Supabase service role key in frontend code.
- Never commit `.env` files.
- Configure production CORS with the exact frontend origin.
- Use HTTPS in production.

## Project Status

Under active development. Core chat, authentication, PDF processing, database persistence, and cloud storage functionality are being prepared for production deployment.

## Author

Shivanshu Singh

GitHub: [Shivanshusingh-codex](https://github.com/Shivanshusingh-codex)
