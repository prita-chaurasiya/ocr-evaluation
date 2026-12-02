# Isolated OpenAI Vision OCR Test

This folder is a completely standalone test module using the official **OpenAI Responses API** (`POST /v1/responses`) with `gpt-4.1-mini`. It does not modify or depend on any existing Gemini, Sarvam, or frontend files.

## Setup & Run

1. Copy `.env.example` to `.env` inside `openai-vision-test/`:
   ```powershell
   copy .env.example .env
   ```
2. Add your OpenAI API key in `openai-vision-test/.env`:
   ```env
   OPENAI_API_KEY=sk-...
   ```
3. Run the test using the default sample PDFs:
   ```powershell
   cd openai-vision-test
   node test-openai-vision.js
   ```
   Or pass custom PDF paths:
   ```powershell
   node test-openai-vision.js "..\sample_test_pdfs\Sample_Science_Question_Paper.pdf" "..\sample_test_pdfs\Sample_Science_Student_Answer_Sheet.pdf"
   ```
