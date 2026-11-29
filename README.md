# 🎓 ExaminAI — AI Handwritten Examination Answer Evaluation System

A full-stack, enterprise-grade AI-powered Examination Answer Sheet Evaluation System designed specifically for educators and academic institutions. Powered by **React**, **Node.js**, **Express**, and **Google Gemini API** (Gemini 2.5 Flash / 1.5 Flash / 1.5 Pro).

This system reads student handwritten examination answer sheets, transcribes student handwriting question-by-question, compares responses against the question paper rubrics/model answers, identifies conceptual accuracy, detects correct vs missing points, calculates word counts, suggests fair marks with detailed reasons, allows teacher adjustments, and generates official downloadable PDF evaluation reports.

---

## 🌟 Key Features

1. **Student & Exam Metadata Tracking**
   - Captures Student Name, Roll Number, Class/Grade, Subject, Exam Title, and Date.

2. **Dual PDF & Image Upload System**
   - **Question Paper**: Upload PDF or images (PNG, JPG, WebP) with file size indicator, live preview, replace, and remove capabilities.
   - **Student Handwritten Answer Sheet**: Accepts multi-page PDFs or handwritten photos up to 50MB.

3. **Gemini Academic Question Paper Extraction**
   - Automatically extracts Question Numbers, Complete Question Text, Maximum Marks per question, Subquestions, and explicit Marking Criteria / Model Answers.
   - Flags missing marks or missing reference answers with alerts for the examiner to inspect.
   - Fully editable question cards with live total marks recalculation.

4. **Specialized Handwritten OCR Engine**
   - Transcribes student handwriting verbatim without paraphrasing or "autocorrecting" errors.
   - Automatically matches handwritten answers to corresponding question numbers.
   - Ignores printed margins, school headers, and test instructions.
   - Flags uncertain or illegible words (`[unclear: ...]`) and enables 1-click teacher inline corrections.

5. **Deep Pedagogical Answer Evaluation**
   - Evaluates conceptual correctness rather than sheer length or word count.
   - Breaks down each question into:
     - **Expected Concepts**: Fundamental syllabus requirements.
     - **Points Written by Student**: Identified claims in handwritten answer.
     - **Correct Points**: Factually sound statements.
     - **Partially Correct Points**: Minor inaccuracies or incomplete explanations.
     - **Incorrect Statements**: Erroneous or contradictory claims.
     - **Missing Points**: Key concepts omitted by the student.
     - **Relevant Examples & Supporting Details**: Diagrams or examples cited.
     - **Conceptual Accuracy Rating**: High, Moderate, Low, or Inaccurate.
     - **Suggested Marks**: Strictly bounded between `0` and `maxMarks`.
     - **Pedagogical Justification**: Clear explanation for marks awarded.
     - **Actionable AI Feedback**: Constructive advice for student improvement.

6. **Interactive Side-by-Side Examiner Interface**
   - View student handwriting OCR side-by-side with reference answers and rubric.
   - Quick +0.5 / -0.5 adjustment buttons and manual score override for examiners.
   - Teacher personal remarks input for each question.

7. **Comprehensive Result Dashboard & Official PDF Export**
   - Executive score banner: Total Marks, Percentage, Performance Grade (A+, A, B, C, D, F).
   - Question-by-question breakdown table.
   - One-click **Download Official PDF Report** with institution header, student details, score card, and examiner signature line.
   - Instant "Try Sample Exam" mode for zero-setup demonstration.

---

## 🏗️ Architecture & Technology Stack

```
ai-handwritten-exam-evaluator/
├── client/                     # Frontend (React 19, Vite, Tailwind CSS v4)
│   ├── src/
│   │   ├── components/         # Navbar, FileUploadZone, ExtractedQuestionsView,
│   │   │                       # HandwrittenOcrView, EvaluationView, ResultDashboard, ApiKeyModal
│   │   ├── data/               # sampleExam.js (Realistic exam dataset)
│   │   ├── utils/              # api.js, pdfGenerator.js (jsPDF + autoTable)
│   │   ├── App.jsx             # Main controller & stepper orchestration
│   │   └── main.jsx
│   ├── vercel.json             # Vercel deployment configuration
│   └── vite.config.js          # Vite config with Tailwind & proxy
│
├── server/                     # Backend (Node.js, Express, Gemini SDK)
│   ├── services/
│   │   └── geminiService.js    # Gemini 2.5 Flash OCR & pedagogical evaluation
│   ├── uploads/                # Safe temporary storage for uploaded exam files
│   ├── server.js               # Express API endpoints
│   ├── test-api.js             # Automated API test suite
│   ├── .env.example            # Backend environment variables
│   └── package.json
│
├── render.yaml                 # Render Blueprint configuration
└── package.json                # Root package with concurrently launcher
```

---

## 🚀 Windows Local Setup & Quick Start

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (v24.x tested and supported)
- **npm**: v9.0.0 or higher
- **Google Gemini API Key**: Free key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 2. Clone or Navigate to the Project Directory
```powershell
cd "e:\ocr evaluation"
```

### 3. Install Dependencies
Dependencies are already installed in root, client, and server. If setting up on a new machine:
```powershell
npm install
npm install --prefix server
npm install --prefix client
```

### 4. Configure Your Gemini API Key
You can configure your key in two ways:

**Option A (Recommended for Local Dev):**
Create a `server/.env` file:
```env
PORT=5000
GEMINI_API_KEY=AIzaSyYourActualGeminiApiKeyHere
GEMINI_MODEL=gemini-2.5-flash
```

**Option B (In-Browser Settings):**
You can also launch the app and click the **"Gemini API: Set Key"** button in the top navigation bar to paste your key directly into the UI. It is stored securely in your browser's local memory and sent securely via headers to the local backend.

### 5. Run the Application
Launch both backend and frontend concurrently with a single command:
```powershell
npm run dev
```

- **Frontend Application**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

Alternatively, you can run them in separate terminals:
- Terminal 1: `npm run server`
- Terminal 2: `npm run client`

---

## 🧪 Testing with Pre-loaded Sample Data
If you don't have a question paper PDF or handwritten answer sheet on hand:
1. Open `http://localhost:5173`.
2. Click the **"Try Sample Exam"** button in the top navigation bar.
3. It instantly loads a realistic 3-question Computer Science examination with student details, question paper rubrics, handwritten answers (including unclear text flags), and complete AI evaluation cards!
4. You can explore adjusting marks, viewing side-by-side answers, and testing the **Download Official PDF Report** button.

---

## 🌐 Cloud Deployment Guide

### A. Deploy Backend to Render
1. Push your repository to GitHub / GitLab.
2. Sign in to [Render](https://render.com/).
3. Click **New +** -> **Web Service**.
4. Connect your repository.
5. Set:
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Add Environment Variables under **Environment**:
   - `GEMINI_API_KEY`: `AIzaSy...`
   - `GEMINI_MODEL`: `gemini-2.5-flash`
   - `NODE_ENV`: `production`
   - `PORT`: `5000`
7. Click **Deploy Web Service**. Note your Render URL (e.g. `https://examinai-api.onrender.com`).

### B. Deploy Frontend to Vercel
1. Sign in to [Vercel](https://vercel.com/).
2. Click **Add New...** -> **Project**.
3. Import your repository.
4. Set:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Under **Environment Variables**, add:
   - `VITE_API_URL`: `https://examinai-api.onrender.com` (Your Render backend URL)
6. Click **Deploy**. Vercel will build and serve your app globally with `vercel.json` handling all routing.

---

## 🔒 Security & Best Practices
- **API Key Protection**: The Gemini API key is never bundled in frontend production builds; it is communicated securely to the Express backend.
- **Strict Parsing**: Multi-layer JSON extraction strips markdown codeblocks and uses regex fail-safes to ensure reliable structured output from Gemini.
- **Safe File Handling**: Multer handles temporary file storage with MIME type whitelisting (PDF, PNG, JPEG, WebP) and 50MB file size limits.
- **Pedagogical Guardrails**: AI suggested marks can never exceed the maximum marks assigned to a question. Missing criteria or marks are flagged explicitly rather than guessed.

---

## 📄 License
MIT License. Created for educators and academic institutions.
#   o c r - e v a l u a t i o n  
 