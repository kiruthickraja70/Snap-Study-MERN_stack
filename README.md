# Snap & Study – AI-Powered Learning Assistant

> **Short Description:** Snap & Study is a full-stack MERN educational SaaS platform powered by Google Gemini AI that helps students upload study documents, generate structured summaries, chat with a document-grounded AI tutor, and take server-graded practice quizzes.

---

## Detailed Description

**Snap & Study – AI-Powered Learning Assistant** is a production-ready full-stack web application built with **MongoDB, Express.js, React.js (Vite), Node.js, Bootstrap 5, and the official Google GenAI SDK (`@google/genai`)**. Designed for students and self-learners, it transforms dense PDF, DOCX, and TXT study materials into organized, exam-ready knowledge.

Students can securely register and log in, upload and categorize their study documents by subject, generate concise AI summaries with key learning points, definitions, and exam preparation notes, ask follow-up questions in a document-grounded AI chatbot, and test their understanding with custom-difficulty multiple-choice quizzes graded securely on the server. All summaries and graded quizzes can be exported to clean PDFs for offline revision.

---

## Project Objectives

- Centralize student study materials (PDF, DOCX, TXT) with subject-based organization, search, and filtering.
- Accelerate revision using Google Gemini AI for concise summaries, key definitions, difficult-concept explanations, and exam notes.
- Provide an AI Study Chatbot strictly grounded in each uploaded document's extracted text to prevent hallucinated answers.
- Enable active recall with AI-generated MCQ quizzes featuring server-side grading and detailed explanations.
- Enforce strong security practices including JWT authentication, `bcryptjs` hashing, strict user ownership checks, rate limiting, and backend-only AI credential handling.

---

## Key Features

- **JWT Authentication & Profile Management**: Secure registration, login, password hashing (`bcryptjs`), profile updates, password changes, and protected frontend/backend routes.
- **Multi-Format Document Processing**: Upload PDF (`pdf-parse`), DOCX (`mammoth`), and TXT files via `multer` with file-type and size validation, automatic text extraction, subject tagging, search/filter, and cascade deletion.
- **AI Summary & Study Notes Generator**: Generates concise summaries, important learning points, key term definitions, exam preparation notes, and difficult-concept explanations.
- **Document-Grounded AI Study Chatbot**: Context-aware Q&A with persistent per-document chat history, follow-up support, and one-click conversation clearing.
- **AI Quiz Generator & Server-Side Grading**: Generate MCQs by difficulty (`easy`, `medium`, `hard`) and question count; `correctAnswer` is hidden until submission and scored exclusively on the server.
- **Clean PDF Export**: Export AI summaries and graded quizzes to formatted PDFs using `jsPDF`.
- **Study History & Light/Dark Mode**: Review past summaries, quizzes, and conversations in one place, with a responsive Bootstrap 5 UI and persistent Light/Dark theme toggle.

---

## Technology Stack

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4.21-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-%40google%2Fgenai-4285F4?logo=google&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)

- **Frontend**: React 18, Vite, Bootstrap 5, React Router DOM, Axios, React Icons, jsPDF
- **Backend**: Node.js, Express.js, Mongoose, Multer, `pdf-parse`, `mammoth`, `@google/genai`, `express-validator`, `helmet`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`
- **Database**: MongoDB / MongoDB Atlas
- **Testing**: Node.js Built-in Test Runner (`node --test`), Supertest, Playwright

---

## System Architecture

```text
+-----------------------+        REST API (HTTPS/JSON + JWT)       +--------------------------+
|   React + Vite SPA    |  <------------------------------------>  |   Express.js Backend     |
|  (Bootstrap 5 + Axios)|                                          |  (Helmet, CORS, Limiter) |
+-----------------------+                                          +--------------------------+
                                                                      |          |          |
                          +-------------------------------------------+          |          +-----------------------------+
                          v                                                      v                                        v
            +---------------------------+                          +---------------------------+            +---------------------------+
            |   Multer + Text Extractor |                          |    MongoDB + Mongoose     |            |  Google Gemini AI Service |
            | (pdf-parse, mammoth, txt) |                          | (Users, Docs, Summaries,  |            |  (@google/genai + Retry   |
            +---------------------------+                          |      Chats, Quizzes)      |            |   & Fallback Model)       |
                                                                   +---------------------------+            +---------------------------+
```

---

## Complete Project Folder Structure

```text
snap-and-study/
  .gitignore
  package.json
  README.md
  docs/
    screenshots/
      README.md
  backend/
    .env.example
    package.json
    app.js
    server.js
    config/
      db.js
      env.js
    controllers/
      aiController.js
      authController.js
      documentController.js
      quizController.js
      userController.js
    middleware/
      authMiddleware.js
      errorMiddleware.js
      uploadMiddleware.js
    models/
      Chat.js
      Document.js
      Quiz.js
      Summary.js
      User.js
    routes/
      aiRoutes.js
      authRoutes.js
      documentRoutes.js
      quizRoutes.js
      userRoutes.js
    services/
      geminiService.js
    tests/
      api.test.js
      geminiService.test.js
    uploads/
      .gitkeep
    utils/
      textExtractor.js
  frontend/
    .env.example
    index.html
    package.json
    playwright.config.js
    vite.config.js
    src/
      App.jsx
      main.jsx
      assets/
        styles.css
      components/
        EmptyState.jsx
        LoadingState.jsx
        ProtectedRoute.jsx
      context/
        AuthContext.jsx
        ThemeContext.jsx
        ToastContext.jsx
      layouts/
        DashboardLayout.jsx
      pages/
        ChatPage.jsx
        DashboardPage.jsx
        DocumentsPage.jsx
        HistoryPage.jsx
        LandingPage.jsx
        LoginPage.jsx
        ProfilePage.jsx
        QuizPage.jsx
        RegisterPage.jsx
        SummaryPage.jsx
      services/
        api.js
        pdfExport.js
    tests/
      e2e/
        app.spec.js
```

---

## Application Screenshots

### 1. Landing Page
![Landing Page](docs/screenshots/landing.png)

### 2. Registration Page
![Registration Page](docs/screenshots/register.png)

### 3. Login Page
![Login Page](docs/screenshots/login.png)

### 4. Student Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### 5. My Documents
![My Documents](docs/screenshots/my-documents.png)

### 6. AI Summary & Study Notes
![AI Summary](docs/screenshots/ai-summary.png)

### 7. AI Study Chatbot
![AI Chatbot](docs/screenshots/ai-chatbot.png)

### 8. AI Quiz Generator & Graded Results
![AI Quiz](docs/screenshots/ai-quiz.png)

### 9. Study History
![History](docs/screenshots/history.png)

### 10. Profile & Security Settings
![Profile](docs/screenshots/profile.png)

---

## Installation Instructions

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **MongoDB** (local instance or MongoDB Atlas cluster)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### Clone & Install
```bash
git clone https://github.com/kiruthickraja70/Snap-Study-MERN_stack.git
cd Snap-Study-MERN_stack
npm run install:all
```

---

## Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend API port | `5000` |
| `NODE_ENV` | Runtime environment | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/snap_and_study` |
| `JWT_SECRET` | Secret key for signing JWTs (16+ chars) | `your_long_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `GEMINI_API_KEY` | Google Gemini API key (backend only) | `AIza...` |
| `GEMINI_MODEL` | Primary Gemini model | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODEL` | Fallback Gemini model on 404/503/429 | `gemini-4-hydrogen` |
| `CLIENT_URL` | Comma-separated allowed CORS origins | `http://localhost:5173` |
| `MAX_FILE_SIZE_MB` | Maximum upload file size (MB) | `10` |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |

---

## Startup Commands

Run backend and frontend in separate terminals from the project root:

```bash
# Terminal 1 – Start Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 – Start Frontend Dev Server (http://localhost:5173)
npm run dev:frontend
```

For production frontend build:
```bash
npm run build:frontend
```

---

## API Overview

| Group | Method & Endpoint | Description |
|---|---|---|
| **Health** | `GET /api/health` | Service status and Gemini config check |
| **Auth** | `POST /api/auth/register` | Register a new student account |
| **Auth** | `POST /api/auth/login` | Authenticate and receive JWT |
| **Auth** | `GET /api/auth/me` | Get current authenticated user |
| **Documents** | `POST /api/documents/upload` | Upload PDF/DOCX/TXT and extract text |
| **Documents** | `GET /api/documents` | List, search, and filter user documents |
| **Documents** | `GET /api/documents/:id` | Get a single owned document |
| **Documents** | `DELETE /api/documents/:id` | Delete document and associated study data |
| **AI** | `POST /api/ai/summary/:documentId` | Generate summary, key points, definitions, exam notes |
| **AI** | `POST /api/ai/key-points/:documentId` | Extract key points and difficult concepts |
| **AI** | `GET /api/ai/chat/:documentId` | Fetch document chat history |
| **AI** | `POST /api/ai/chat/:documentId` | Ask a document-grounded question |
| **AI** | `DELETE /api/ai/chat/:documentId` | Clear document conversation history |
| **AI** | `GET /api/ai/history` | Fetch stats, summaries, quizzes, and chats |
| **Quizzes** | `POST /api/quizzes/generate/:documentId` | Generate MCQs by difficulty and count |
| **Quizzes** | `GET /api/quizzes` | List user's quizzes |
| **Quizzes** | `GET /api/quizzes/:id` | Get a quiz (answers hidden until submitted) |
| **Quizzes** | `POST /api/quizzes/:id/submit` | Submit answers and compute score server-side |
| **Profile** | `GET /api/users/profile` | Fetch user profile |
| **Profile** | `PUT /api/users/profile` | Update name and email |
| **Profile** | `PUT /api/users/change-password` | Change account password |

---

## Database Structure

- **User**: `name`, `email` (unique), `password` (hashed, `select: false`), `createdAt`, `updatedAt`
- **Document**: `userId` (ref `User`), `title`, `originalFileName`, `storedFileName` (`select: false`), `fileType` (`pdf` | `docx` | `txt`), `fileSize`, `subject`, `extractedText`, `createdAt`
- **Summary**: `userId`, `documentId` (ref `Document`), `summary`, `keyPoints[]`, `definitions[{ term, definition }]`, `examNotes[]`, `createdAt`
- **Chat**: `userId`, `documentId` (unique per user+document), `messages[{ role, content, timestamp }]`, `createdAt`, `updatedAt`
- **Quiz**: `userId`, `documentId`, `questions[{ question, options[4], correctAnswer, explanation, difficulty, selectedAnswer }]`, `difficulty`, `score`, `totalQuestions`, `submittedAt`, `createdAt`

---

## AI Integration Explanation

All Gemini AI requests run exclusively in the backend via [`backend/services/geminiService.js`](./backend/services/geminiService.js) using `@google/genai`:
- **Primary & Fallback Models**: Uses `GEMINI_MODEL` (`gemini-3.5-flash-lite`) with automatic fallback to `GEMINI_FALLBACK_MODEL` (`gemini-4-hydrogen`) if the primary model is unavailable (`404`) or exhausted after transient retries (`429`/`500`/`503`).
- **Retry & Timeout**: Exponential backoff (`1s`, `2s`) for transient errors and a `30s` per-request timeout; invalid requests (`400`) and invalid API keys (`401`/`403`) fail immediately without wasted retries.
- **Document Grounding**: Chat and summary prompts inject the extracted document text (capped safely at `45,000` characters) and instruct the model to state clearly when information is unavailable in the uploaded document.

---

## Security Features

- `GEMINI_API_KEY` stored only in `backend/.env` and never exposed to the frontend.
- Passwords hashed with `bcryptjs` (salt rounds: `12`).
- JWT Bearer authentication on all protected routes.
- Per-user ownership checks (`userId: req.user._id`) on every document, summary, chat, and quiz operation.
- Server-side quiz grading (`correctAnswer` stripped from API responses until submission).
- `helmet` security headers, origin-restricted `cors`, `express-rate-limit` on `/api` and `/api/auth`, `express-validator` input validation, and Multer file type/size limits.

---

## Testing Instructions

### Backend Tests (`node --test`)
```bash
npm run test:backend
```
- `backend/tests/geminiService.test.js`: Tests retry, exponential backoff, timeout, fallback model, and error mapping (runs standalone).
- `backend/tests/api.test.js`: Tests auth, document upload/ownership, AI error propagation, and server-side quiz grading (requires local MongoDB).

### Frontend E2E Tests (Playwright)
With both backend and frontend running:
```bash
cd frontend
npx playwright install
npm run test:e2e
```

---

## Future Enhancements

- OCR support (e.g., Tesseract or Gemini Vision) for scanned image-only PDFs and handwritten notes.
- Spaced-repetition flashcards generated from extracted key definitions.
- Collaborative study rooms and shared subject folders.
- Streaming responses for the AI Study Chatbot.

---

## Author

- **Kiruthickraja**
- GitHub: [@kiruthickraja70](https://github.com/kiruthickraja70)
- Repository: [Snap-Study-MERN_stack](https://github.com/kiruthickraja70/Snap-Study-MERN_stack)
