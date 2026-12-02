import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ApiKeyModal from './components/ApiKeyModal';
import StudentInfoForm from './components/StudentInfoForm';
import FileUploadZone from './components/FileUploadZone';
import ExtractedQuestionsView from './components/ExtractedQuestionsView';
import HandwrittenOcrView from './components/HandwrittenOcrView';
import EvaluationView from './components/EvaluationView';
import ResultDashboard from './components/ResultDashboard';
import SarvamParseModal from './components/SarvamParseModal';
import SarvamBenchmarkPage from './components/SarvamBenchmarkPage';
import OpenAiVisionPage from './components/OpenAiVisionPage';

import {
  sampleStudent,
  sampleQuestions,
  sampleHandwrittenAnswers,
  sampleEvaluations,
} from './data/sampleExam';
import { getApiUrl } from './utils/api';

import {
  Sparkles,
  ArrowRight,
  FileCheck2,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  Clock,
  X,
} from 'lucide-react';

export default function App() {
  // Stepper state: 1: Upload, 2: Questions, 3: OCR, 4: Evaluation, 5: Result
  const [currentStep, setCurrentStep] = useState(1);

  // Gemini API configuration
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('examinai_gemini_key') || '');
  const [modelName, setModelName] = useState(() => localStorage.getItem('examinai_model') || 'gemini-3-flash-preview');
  const [hasBackendKey, setHasBackendKey] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [isSarvamModalOpen, setIsSarvamModalOpen] = useState(false);
  const [showSarvamBenchmark, setShowSarvamBenchmark] = useState(false);
  const [showOpenAiTest, setShowOpenAiTest] = useState(false);
  const [step5View, setStep5View] = useState('evaluation'); // 'evaluation' | 'results'

  // Student & Exam information
  const [student, setStudent] = useState({
    name: '',
    rollNumber: '',
    grade: '',
    subject: '',
    examName: '',
    date: new Date().toISOString().split('T')[0],
  });

  // File Uploads
  const [questionPaperFile, setQuestionPaperFile] = useState(null);
  const [qpStatus, setQpStatus] = useState('idle'); // 'idle'|'uploading'|'processing'|'done'|'error'
  const [qpProgress, setQpProgress] = useState(0);
  const [qpMessage, setQpMessage] = useState('');

  // Teacher's Answer Key / Model Answers (Optional)
  const [answerKeyFile, setAnswerKeyFile] = useState(null);
  const [akStatus, setAkStatus] = useState('idle');
  const [akProgress, setAkProgress] = useState(0);
  const [akMessage, setAkMessage] = useState('');

  const [answerSheetFile, setAnswerSheetFile] = useState(null);
  const [asStatus, setAsStatus] = useState('idle');
  const [asProgress, setAsProgress] = useState(0);
  const [asMessage, setAsMessage] = useState('');

  // Extracted Data
  const [questions, setQuestions] = useState([]);
  const [handwrittenAnswers, setHandwrittenAnswers] = useState([]);
  const [generalObservation, setGeneralObservation] = useState('');
  const [evaluations, setEvaluations] = useState([]);

  // UI state
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatusText, setProcessingStatusText] = useState('');
  const [globalError, setGlobalError] = useState('');

  // Scroll to top automatically when changing steps
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  // Check backend health & Gemini config on mount
  useEffect(() => {
    fetch(getApiUrl('/api/health'))
      .then((res) => res.json())
      .then((data) => {
        setHasBackendKey(Boolean(data.geminiConfigured));
      })
      .catch((err) => {
        console.warn('Backend health check error:', err);
      });
  }, []);

  const handleSaveApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('examinai_gemini_key', key);
  };

  const handleChangeModel = (model) => {
    setModelName(model);
    localStorage.setItem('examinai_model', model);
  };

  // Quick Sample Loader
  const handleLoadSample = () => {
    setStudent({ ...sampleStudent });
    setQuestions([...sampleQuestions]);
    setHandwrittenAnswers([...sampleHandwrittenAnswers]);
    setEvaluations([...sampleEvaluations]);
    setGeneralObservation('Handwriting is neat, legible, and well-structured with clear question labeling.');
    setQpStatus('done');
    setAsStatus('done');
    setGlobalError('');
    setCurrentStep(4);
  };

  // Reset all
  const handleReset = () => {
    if (window.confirm('Reset all current evaluation data?')) {
      setCurrentStep(1);
      setStudent({
        name: '',
        rollNumber: '',
        grade: '',
        subject: '',
        examName: '',
        date: new Date().toISOString().split('T')[0],
      });
      setQuestionPaperFile(null);
      setQpStatus('idle');
      setQpProgress(0);
      setQpMessage('');
      setAnswerKeyFile(null);
      setAkStatus('idle');
      setAkProgress(0);
      setAkMessage('');
      setAnswerSheetFile(null);
      setAsStatus('idle');
      setAsProgress(0);
      setAsMessage('');
      setQuestions([]);
      setHandwrittenAnswers([]);
      setGeneralObservation('');
      setEvaluations([]);
      setGlobalError('');
      setIsProcessing(false);
    }
  };

  /**
   * Action 1: Extract Questions from Question Paper
   */
  const handleExtractQuestions = async () => {
    if (!questionPaperFile) {
      setGlobalError('Please upload a Question Paper PDF or image.');
      return;
    }

    if (!apiKey && !hasBackendKey) {
      setIsKeyModalOpen(true);
      setGlobalError('Please configure your Gemini API Key to proceed.');
      return;
    }

    setIsProcessing(true);
    setProcessingStatusText(
      answerKeyFile
        ? "Analyzing Question Paper & Teacher's Answer Key with Gemini AI..."
        : 'Analyzing Question Paper and extracting questions with Gemini AI...'
    );
    setQpStatus('processing');
    setQpMessage('Analyzing Question Paper using Gemini AI...');
    if (answerKeyFile) {
      setAkStatus('processing');
      setAkMessage('Extracting official reference answers and marking criteria...');
    }
    setGlobalError('');

    const formData = new FormData();
    formData.append('questionPaper', questionPaperFile);
    if (answerKeyFile) {
      formData.append('answerKey', answerKeyFile);
    }
    formData.append('modelName', modelName);

    try {
      const res = await fetch(getApiUrl('/api/extract-questions'), {
        method: 'POST',
        headers: {
          'x-gemini-api-key': apiKey || '',
        },
        body: formData,
      });

      const resText = await res.text();
      let data;
      try {
        data = JSON.parse(resText);
      } catch (parseErr) {
        if (resText.includes('<!DOCTYPE') || resText.includes('<html')) {
          throw new Error('Backend server is temporarily waking up or unavailable. Please wait 10 seconds and try again.');
        }
        throw new Error(`Server returned unexpected response (${res.status}): ${resText.substring(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to extract questions');
      }

      const extracted = data.data;
      setQuestions(extracted.questions || []);

      if (extracted.examMetadata) {
        setStudent((prev) => ({
          ...prev,
          subject: prev.subject || extracted.examMetadata.subject || '',
          examName: prev.examName || extracted.examMetadata.examTitle || '',
          grade: prev.grade || extracted.examMetadata.grade || '',
        }));
      }

      setQpStatus('done');
      setQpMessage(`Successfully extracted ${extracted.questions?.length || 0} questions.`);
      if (answerKeyFile) {
        setAkStatus('done');
        setAkMessage('Official reference answers populated from Answer Key.');
      }
      setCurrentStep(3);
    } catch (err) {
      console.error(err);
      setQpStatus('error');
      setQpMessage(err.message);
      if (answerKeyFile) {
        setAkStatus('error');
        setAkMessage(err.message);
      }
      setGlobalError(err.message);
    } finally {
      setIsProcessing(false);
      setProcessingStatusText('');
    }
  };

  /**
   * Action 2: Extract Handwritten Answers from Student Sheet
   */
  const handleExtractAnswers = async () => {
    if (!answerSheetFile) {
      // If no answer sheet was uploaded, simply move to Step 3 for manual review/input
      setCurrentStep(3);
      return;
    }

    setIsProcessing(true);
    setProcessingStatusText('Reading multi-page handwritten answer sheet via Gemini OCR... Please wait (this can take 20-40 seconds for high-res exam booklets).');
    setAsStatus('processing');
    setAsMessage('Transcribing student handwritten answers via Gemini OCR...');
    setGlobalError('');

    const formData = new FormData();
    formData.append('answerSheet', answerSheetFile);
    formData.append('questions', JSON.stringify(questions));
    formData.append('modelName', modelName);

    try {
      const res = await fetch(getApiUrl('/api/extract-answers'), {
        method: 'POST',
        headers: {
          'x-gemini-api-key': apiKey || '',
        },
        body: formData,
      });

      const resText = await res.text();
      let data;
      try {
        data = JSON.parse(resText);
      } catch (parseErr) {
        if (resText.includes('<!DOCTYPE') || resText.includes('<html')) {
          throw new Error('Backend server is temporarily waking up or unavailable. Please wait 10 seconds and try again.');
        }
        throw new Error(`Server returned unexpected response (${res.status}): ${resText.substring(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to transcribe handwritten answers');
      }

      const extracted = data.data;
      setHandwrittenAnswers(extracted.answers || []);
      setGeneralObservation(extracted.generalObservation || '');

      setAsStatus('done');
      setAsMessage(`Extracted ${extracted.answers?.length || 0} handwritten answers.`);
      setCurrentStep(4);
    } catch (err) {
      console.error(err);
      setAsStatus('error');
      setAsMessage(err.message);
      setGlobalError(err.message);
      // Even on OCR error, allow moving to Step 4 so the teacher can input text manually
      setCurrentStep(4);
    } finally {
      setIsProcessing(false);
      setProcessingStatusText('');
    }
  };

  /**
   * Action 3: Run AI Evaluation for all questions and answers
   */
  const handleRunEvaluation = async () => {
    if (questions.length === 0) {
      setGlobalError('No questions to evaluate.');
      return;
    }

    setIsProcessing(true);
    setProcessingStatusText('Evaluating answers conceptually against question criteria & awarding marks with pedagogical reasons...');
    setGlobalError('');

    try {
      const res = await fetch(getApiUrl('/api/evaluate-all'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-api-key': apiKey || '',
        },
        body: JSON.stringify({
          questions,
          answers: handwrittenAnswers,
          studentDetails: student,
          modelName,
        }),
      });

      const resText = await res.text();
      let data;
      try {
        data = JSON.parse(resText);
      } catch (parseErr) {
        if (resText.includes('<!DOCTYPE') || resText.includes('<html')) {
          throw new Error('Backend server is temporarily waking up or unavailable. Please wait 10 seconds and try again.');
        }
        throw new Error(`Server returned unexpected response (${res.status}): ${resText.substring(0, 100)}`);
      }

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to evaluate answers');
      }

      setEvaluations(data.evaluations || []);
      setStep5View('evaluation');
      setCurrentStep(5);
    } catch (err) {
      console.error(err);
      setGlobalError('Evaluation error: ' + err.message);
    } finally {
      setIsProcessing(false);
      setProcessingStatusText('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        apiKey={apiKey}
        hasBackendKey={hasBackendKey}
        onOpenKeyModal={() => setIsKeyModalOpen(true)}
        onOpenSarvamModal={() => {
          setShowOpenAiTest(false);
          setShowSarvamBenchmark(true);
        }}
        onOpenOpenAiModal={() => {
          setShowSarvamBenchmark(false);
          setShowOpenAiTest(true);
        }}
        onLoadSample={handleLoadSample}
        onReset={handleReset}
        currentStep={currentStep}
        setCurrentStep={(step) => {
          if (!isProcessing) setCurrentStep(step);
        }}
      />

      {/* Main Container */}
      {showOpenAiTest ? (
        <OpenAiVisionPage onBack={() => setShowOpenAiTest(false)} />
      ) : showSarvamBenchmark ? (
        <SarvamBenchmarkPage onBack={() => setShowSarvamBenchmark(false)} />
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Global Error Banner */}
        {globalError && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start justify-between gap-3 text-rose-800 text-xs shadow-xs">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5 text-rose-900">Notice / Attention Required:</span>
                <span>{globalError}</span>
              </div>
            </div>
            <button
              onClick={() => setGlobalError('')}
              className="text-rose-500 hover:text-rose-700 font-bold p-1 rounded-lg hover:bg-rose-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 1: Student & Exam Details */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <StudentInfoForm student={student} onChange={setStudent} />

            <div className="flex flex-col sm:flex-row items-center justify-between p-5 sm:px-6 bg-white rounded-2xl border border-slate-200/90 shadow-xs gap-4">
              <p className="text-sm text-slate-600">
                Enter student and examination details, then continue to upload documents.
              </p>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
              >
                <span>Continue to Document Upload</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Document Upload */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: 1. Question Paper & Teacher's Model Answer Key right underneath */}
              <div className="space-y-6">
                <FileUploadZone
                  title="1. Question Paper PDF / Image"
                  subtitle="Upload the official question paper with questions and marks"
                  file={questionPaperFile}
                  onFileSelect={(f) => {
                    setQuestionPaperFile(f);
                    setQpStatus('idle');
                    setQpMessage('');
                  }}
                  onFileRemove={() => {
                    setQuestionPaperFile(null);
                    setQpStatus('idle');
                    setQpMessage('');
                  }}
                  status={qpStatus}
                  progress={qpProgress}
                  statusMessage={qpMessage}
                  badge="Required"
                  colorScheme="blue"
                />

                {/* Teacher's Model Answer Key / Marking Scheme directly below Question Paper */}
                <FileUploadZone
                  title="Teacher's Model Answer Key / Marking Scheme"
                  subtitle="Optional: Upload official model answers / marking scheme to evaluate with 100% exact benchmark"
                  file={answerKeyFile}
                  onFileSelect={(f) => {
                    setAnswerKeyFile(f);
                    setAkStatus('idle');
                    setAkMessage('');
                  }}
                  onFileRemove={() => {
                    setAnswerKeyFile(null);
                    setAkStatus('idle');
                    setAkMessage('');
                  }}
                  status={akStatus}
                  progress={akProgress}
                  statusMessage={akMessage}
                  badge="Optional / Recommended"
                  colorScheme="emerald"
                />
              </div>

              {/* Right Column: 2. Student Handwritten Answer Sheet */}
              <div className="h-full">
                <FileUploadZone
                  title="2. Student Handwritten Answer Sheet"
                  subtitle="Upload the student's handwritten answer script (PDF or images)"
                  file={answerSheetFile}
                  onFileSelect={(f) => {
                    setAnswerSheetFile(f);
                    setAsStatus('idle');
                    setAsMessage('');
                  }}
                  onFileRemove={() => {
                    setAnswerSheetFile(null);
                    setAsStatus('idle');
                    setAsMessage('');
                  }}
                  status={asStatus}
                  progress={asProgress}
                  statusMessage={asMessage}
                  badge="Required"
                  colorScheme="indigo"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-white rounded-2xl border border-slate-200/80 shadow-xs gap-4">
              <div className="text-xs text-slate-500 text-center sm:text-left">
                {!questionPaperFile && !answerSheetFile ? (
                  <span>Upload question paper and student handwritten sheet to begin automated AI evaluation.</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-emerald-600 font-medium flex items-center gap-1 justify-center sm:justify-start">
                      <CheckCircle2 className="w-4 h-4" /> Ready to process examination documents
                    </span>
                    {answerKeyFile && (
                      <span className="text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded text-[11px] font-semibold">
                        ✓ Teacher's Answer Key Included
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-3 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleExtractQuestions}
                  disabled={!questionPaperFile || isProcessing}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Extracting Questions...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-blue-200" />
                      <span>Extract Questions with Gemini</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Extracted Questions Review */}
        {currentStep === 3 && (
          <ExtractedQuestionsView
            questions={questions}
            hasAnswerSheet={Boolean(answerSheetFile)}
            onChangeQuestions={setQuestions}
            onProceedToOcr={() => {
              if (handwrittenAnswers.length > 0) {
                setCurrentStep(4);
              } else if (answerSheetFile) {
                handleExtractAnswers();
              } else {
                setCurrentStep(4);
              }
            }}
            onSkipToOcrView={() => setCurrentStep(4)}
            onExtractQuestionsAgain={handleExtractQuestions}
            loading={isProcessing}
          />
        )}

        {/* STEP 4: Handwritten OCR Review */}
        {currentStep === 4 && (
          <HandwrittenOcrView
            questions={questions}
            answers={handwrittenAnswers}
            onChangeAnswers={setHandwrittenAnswers}
            onProceedToEvaluation={handleRunEvaluation}
            onOpenSarvamTest={() => setIsSarvamModalOpen(true)}
            onReExtractOcr={answerSheetFile ? handleExtractAnswers : null}
            generalObservation={generalObservation}
            loading={isProcessing}
          />
        )}

        {/* STEP 5: Evaluation & Results */}
        {currentStep === 5 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl border border-slate-200/90 p-2 inline-flex items-center gap-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setStep5View('evaluation')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  step5View === 'evaluation'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Question-wise Evaluation
              </button>
              <button
                type="button"
                onClick={() => setStep5View('results')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  step5View === 'results'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Final Result Dashboard
              </button>
            </div>

            {step5View === 'evaluation' ? (
              <EvaluationView
                evaluations={evaluations}
                onChangeEvaluations={setEvaluations}
                onProceedToDashboard={() => setStep5View('results')}
                onReevaluateQuestion={handleRunEvaluation}
                isEvaluating={isProcessing}
              />
            ) : (
              <ResultDashboard
                student={student}
                evaluations={evaluations}
                onReset={handleReset}
                onGoToStep={(step) => setCurrentStep(step)}
              />
            )}
          </div>
        )}
        </main>
      )}

      {/* Global Processing Modal / Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 text-center border border-slate-100 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-inner">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-base">Gemini AI is Processing</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {processingStatusText || 'Analyzing document with Gemini Multimodal AI. Please hold on...'}
              </p>
            </div>
            <div className="p-3 bg-blue-50/70 border border-blue-200/60 rounded-xl text-[11px] text-blue-800 flex items-center justify-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span>Multi-page handwriting transcription usually takes 20-35 seconds.</span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsProcessing(false);
                  setProcessingStatusText('');
                }}
                className="text-xs text-slate-400 hover:text-slate-600 hover:underline"
              >
                Cancel / Close Overlay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        modelName={modelName}
        onChangeModel={handleChangeModel}
        hasBackendKey={hasBackendKey}
      />

      {/* Sarvam AI Document Parse Benchmark Modal */}
      <SarvamParseModal
        isOpen={isSarvamModalOpen}
        onClose={() => setIsSarvamModalOpen(false)}
        answerSheetFile={answerSheetFile}
        existingGeminiAnswers={handwrittenAnswers}
      />
    </div>
  );
}
