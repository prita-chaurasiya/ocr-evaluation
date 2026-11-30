import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Upload,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  Download,
  Languages,
  Layers,
  Sparkles,
  SplitSquareVertical,
  Clock,
  ShieldCheck,
  FileCode,
} from 'lucide-react';
import { getApiUrl } from '../utils/api';

const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English (en-IN)' },
  { code: 'hi-IN', label: 'Hindi (hi-IN)' },
  { code: 'bn-IN', label: 'Bengali (bn-IN)' },
  { code: 'gu-IN', label: 'Gujarati (gu-IN)' },
  { code: 'kn-IN', label: 'Kannada (kn-IN)' },
  { code: 'ml-IN', label: 'Malayalam (ml-IN)' },
  { code: 'mr-IN', label: 'Marathi (mr-IN)' },
  { code: 'or-IN', label: 'Odia (or-IN)' },
  { code: 'pa-IN', label: 'Punjabi (pa-IN)' },
  { code: 'ta-IN', label: 'Tamil (ta-IN)' },
  { code: 'te-IN', label: 'Telugu (te-IN)' },
];

export default function SarvamParseModal({
  isOpen,
  onClose,
  answerSheetFile,
  existingGeminiAnswers = [],
}) {
  const [selectedLanguage, setSelectedLanguage] = useState('en-IN');
  const [contentType, setContentType] = useState('handwritten');
  const [customFile, setCustomFile] = useState(null);
  const [customKey, setCustomKey] = useState(() => sessionStorage.getItem('examinai_sarvam_key') || '');
  const [showKeyInput, setShowKeyInput] = useState(false);

  // Job Execution State
  const [isProcessing, setIsProcessing] = useState(false);
  const [jobId, setJobId] = useState('');
  const [jobStatus, setJobStatus] = useState('idle'); // idle | submitting | pending | running | completed | failed
  const [statusMessage, setStatusMessage] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [parseResult, setParseResult] = useState(null);
  const [error, setError] = useState('');

  // UI State
  const [activeTab, setActiveTab] = useState('pagewise'); // 'pagewise' | 'compare' | 'blocks'
  const [selectedPageNum, setSelectedPageNum] = useState(1);
  const [copiedPage, setCopiedPage] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  // Active document is custom uploaded file if chosen, else current answerSheetFile
  const activeDocument = customFile || answerSheetFile;

  // Timer for active job
  useEffect(() => {
    let interval;
    if (isProcessing) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isProcessing]);

  if (!isOpen) return null;

  const handleStartParse = async () => {
    if (!activeDocument) {
      setError('Please provide a handwritten answer-sheet PDF to parse.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setParseResult(null);
    setJobId('');
    setJobStatus('submitting');
    setStatusMessage('Submitting document to Sarvam Document AI Parse API (POST /doc-ai/v1/job/parse)...');
    setElapsedSeconds(0);

    const formData = new FormData();
    formData.append('answerSheet', activeDocument);
    formData.append('language', selectedLanguage);
    formData.append('contentType', contentType);

    const headers = {};
    if (customKey && customKey.trim()) {
      headers['x-sarvam-api-key'] = customKey.trim();
      sessionStorage.setItem('examinai_sarvam_key', customKey.trim());
    }

    try {
      // 1. Submit Parse Job
      const startRes = await fetch(getApiUrl('/api/sarvam/job/start'), {
        method: 'POST',
        headers,
        body: formData,
      });

      const startData = await startRes.json();
      if (!startRes.ok || !startData.success) {
        throw new Error(startData.message || 'Failed to submit parse job to Sarvam AI');
      }

      const activeJobId = startData.jobId;
      setJobId(activeJobId);
      setJobStatus(startData.status || 'pending');
      setStatusMessage(`Job registered (${activeJobId}). Waiting in processing queue...`);

      // 2. Poll Status until Terminal
      let isDone = false;
      const pollInterval = 2000;
      const maxAttempts = 120; // 4 minutes
      let attempts = 0;

      while (!isDone && attempts < maxAttempts) {
        attempts++;
        await new Promise((r) => setTimeout(r, pollInterval));

        const statusRes = await fetch(getApiUrl(`/api/sarvam/job/${activeJobId}/status`), {
          headers,
        });
        const statusData = await statusRes.json();

        if (!statusRes.ok || !statusData.success) {
          throw new Error(statusData.message || 'Error checking Sarvam job status');
        }

        setJobStatus(statusData.status);

        if (statusData.status === 'running') {
          setStatusMessage(`Sarvam Vision Model analyzing handwritten pages (attempt ${attempts})...`);
        } else if (statusData.status === 'pending') {
          setStatusMessage('Job pending in Sarvam Document AI queue...');
        } else if (statusData.isTerminal) {
          isDone = true;
          if (statusData.success) {
            setStatusMessage('Job completed! Fetching formatted page-wise results...');

            // 3. Fetch Results
            const resultsRes = await fetch(getApiUrl(`/api/sarvam/job/${activeJobId}/results`), {
              headers,
            });
            const resultsData = await resultsRes.json();

            if (!resultsRes.ok || !resultsData.success) {
              throw new Error(resultsData.message || 'Failed to fetch Sarvam job results');
            }

            setParseResult(resultsData.data);
            setSelectedPageNum(1);
            setJobStatus('completed');
            setStatusMessage(`Successfully parsed ${resultsData.data.pageCount || 0} pages!`);
          } else {
            throw new Error(`Job ended with terminal failure: ${statusData.status}`);
          }
        }
      }

      if (!isDone) {
        throw new Error('Sarvam AI Parse job timed out after 4 minutes.');
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error during Sarvam AI document parsing.');
      setJobStatus('failed');
      setStatusMessage('Parsing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyPageText = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedPage(true);
    setTimeout(() => setCopiedPage(false), 2000);
  };

  const handleCopyAll = () => {
    if (!parseResult) return;
    navigator.clipboard.writeText(parseResult.fullText || '');
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    if (!parseResult) return;
    const blob = new Blob([parseResult.fullText || ''], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `sarvam_parsed_${parseResult.jobId || 'doc'}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const currentPage = parseResult?.pages?.find((p) => p.pageNumber === selectedPageNum) || parseResult?.pages?.[0];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full border border-slate-200 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Sparkles className="w-5 h-5 text-orange-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 tracking-tight">Sarvam AI Document Parse</h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                  Official Document AI (Test Mode)
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Benchmark handwritten answer-sheet OCR using Sarvam Vision Model (POST /doc-ai/v1/job/parse)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className="text-xs text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              {customKey ? 'Custom Key Set' : 'Configure Key'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Custom Key Input Dropdown */}
        {showKeyInput && (
          <div className="p-3 bg-amber-50/70 border-b border-amber-200/80 px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900">
              <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                Backend uses <code>SARVAM_API_KEY</code> from <code>server/.env</code> by default. You may also specify a temporary testing key here:
              </span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="password"
                placeholder="Paste SARVAM_API_KEY..."
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                className="px-3 py-1 bg-white border border-amber-300 rounded-lg text-xs text-slate-800 w-full sm:w-60 focus:outline-blue-500"
              />
              <button
                type="button"
                onClick={() => {
                  sessionStorage.setItem('examinai_sarvam_key', customKey);
                  setShowKeyInput(false);
                }}
                className="px-2.5 py-1 bg-amber-700 text-white rounded-lg font-medium hover:bg-amber-800"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Configuration & Document Selector Bar */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Document Indicator */}
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs">
                <FileText className="w-4 h-4 text-blue-600" />
                <span className="font-medium text-slate-800 truncate max-w-[200px]">
                  {activeDocument ? activeDocument.name : 'No PDF document selected'}
                </span>
                {activeDocument && (
                  <span className="text-[10px] text-slate-400">
                    ({(activeDocument.size / (1024 * 1024)).toFixed(1)} MB)
                  </span>
                )}
              </div>

              {/* Upload alternative test document */}
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload Other PDF</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setCustomFile(e.target.files[0]);
                      setParseResult(null);
                    }
                  }}
                />
              </label>

              {/* Language Selector */}
              <div className="flex items-center gap-1.5">
                <Languages className="w-4 h-4 text-slate-500" />
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  disabled={isProcessing}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-blue-500"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Content Type */}
              <div className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-slate-500" />
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  disabled={isProcessing}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-blue-500"
                >
                  <option value="handwritten">Handwritten (Default)</option>
                  <option value="mixed">Mixed (Printed + Handwriting)</option>
                  <option value="printed">Printed Text</option>
                </select>
              </div>
            </div>

            {/* Run Parse Button */}
            <button
              type="button"
              onClick={handleStartParse}
              disabled={!activeDocument || isProcessing}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-500/20 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing ({elapsedSeconds}s)...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start Sarvam Parse</span>
                </>
              )}
            </button>
          </div>

          {/* Real-time Status Card during Processing */}
          {isProcessing && (
            <div className="p-4 bg-orange-50/70 border border-orange-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-orange-900">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                  <span>{statusMessage}</span>
                </span>
                <span className="flex items-center gap-1 font-mono text-orange-700">
                  <Clock className="w-3.5 h-3.5" /> {elapsedSeconds}s
                </span>
              </div>
              <div className="w-full bg-orange-200/60 rounded-full h-1.5 overflow-hidden">
                <div className="bg-orange-600 h-1.5 rounded-full animate-pulse w-3/4 transition-all duration-300" />
              </div>
              {jobId && (
                <div className="text-[11px] text-orange-800/80 font-mono flex items-center gap-2">
                  <span>Job ID: {jobId}</span>
                  <span className="px-1.5 py-0.2 rounded bg-orange-100 text-orange-900 border border-orange-300">
                    Status: {jobStatus}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Sarvam Parse Error:</span>
                <span>{error}</span>
                <span className="block mt-1 text-[11px] text-rose-600">
                  Tip: Verify that your Sarvam API subscription key is valid on dashboard.sarvam.ai and configured in server/.env.
                </span>
              </div>
            </div>
          )}

          {/* Results Display */}
          {parseResult && (
            <div className="space-y-4">
              {/* Header Metrics */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-emerald-900">
                    Parsing Complete: {parseResult.pageCount || 0} Pages Processed
                  </span>
                  <span className="text-slate-500 font-mono text-[11px]">
                    (Lang: {parseResult.language || selectedLanguage})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium transition-colors"
                  >
                    {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                    <span>{copiedAll ? 'Copied Full Output' : 'Copy Full Text'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Download .md</span>
                  </button>
                </div>
              </div>

              {/* Tab Navigation */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('pagewise')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    activeTab === 'pagewise'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Page-Wise Transcribed Text</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('compare')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    activeTab === 'compare'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <SplitSquareVertical className="w-3.5 h-3.5" />
                  <span>Side-by-Side Comparison with Gemini OCR</span>
                  {existingGeminiAnswers.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 text-blue-800">
                      {existingGeminiAnswers.length} Qs
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('blocks')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    activeTab === 'blocks'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Layout Blocks & Bounding Boxes</span>
                </button>
              </div>

              {/* View 1: Page-Wise Transcribed Text */}
              {activeTab === 'pagewise' && (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                  {/* Page Order Selector (Strictly Preserves Page Order) */}
                  <div className="lg:col-span-1 space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-1">
                      Pages ({parseResult.pages?.length || 0})
                    </span>
                    <div className="space-y-1 max-h-[360px] overflow-y-auto pr-1">
                      {(parseResult.pages || []).map((page) => (
                        <button
                          key={page.pageNumber}
                          type="button"
                          onClick={() => setSelectedPageNum(page.pageNumber)}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                            selectedPageNum === page.pageNumber
                              ? 'bg-orange-50 border border-orange-200 text-orange-900 font-bold'
                              : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] ${
                                selectedPageNum === page.pageNumber
                                  ? 'bg-orange-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {page.pageNumber}
                            </span>
                            <span>Page {page.pageNumber}</span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {page.blockCount || 0} blocks
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Selected Page Text Viewer */}
                  <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          Page {currentPage?.pageNumber || 1} Extracted Content
                        </span>
                        <span className="text-[10px] text-slate-500">
                          ({currentPage?.blockCount || 0} structured text blocks in reading order)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyPageText(currentPage?.pageText || '')}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-50"
                      >
                        {copiedPage ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPage ? 'Copied Page' : 'Copy Page'}</span>
                      </button>
                    </div>

                    <div className="bg-slate-50/80 rounded-lg p-4 font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap max-h-[340px] overflow-y-auto border border-slate-100">
                      {currentPage?.pageText || '(No text detected on this page)'}
                    </div>
                  </div>
                </div>
              )}

              {/* View 2: Side-by-Side Comparison with Gemini OCR */}
              {activeTab === 'compare' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left Column: Sarvam AI Extracted Content */}
                  <div className="bg-white rounded-xl border border-orange-200/90 p-4 space-y-2">
                    <div className="flex items-center justify-between border-b border-orange-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-500" />
                        <span className="text-xs font-bold text-slate-900">Sarvam AI Document Parse</span>
                        <span className="text-[10px] bg-orange-100 text-orange-800 px-1.5 py-0.2 rounded font-medium">
                          Page-wise Text
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {parseResult.pages?.length || 0} Pages
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                      {(parseResult.pages || []).map((page) => (
                        <div key={page.pageNumber} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                          <span className="block font-bold text-orange-900 mb-1 text-[11px]">
                            📄 Page {page.pageNumber}:
                          </span>
                          <p className="font-mono text-slate-800 whitespace-pre-wrap text-[11px] leading-relaxed">
                            {page.pageText || '(Empty page)'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Existing Gemini OCR Transcriptions */}
                  <div className="bg-white rounded-xl border border-blue-200/90 p-4 space-y-2">
                    <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-xs font-bold text-slate-900">Gemini Multimodal OCR</span>
                        <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded font-medium">
                          Question-wise Transcriptions
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {existingGeminiAnswers.length} Questions
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                      {existingGeminiAnswers.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-lg border border-dashed border-slate-200">
                          No Gemini transcriptions yet. Extract answers with Gemini in Step 3 to view live comparison here.
                        </div>
                      ) : (
                        existingGeminiAnswers.map((ans, idx) => (
                          <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-blue-900 text-[11px]">
                                📝 Question {ans.questionNumber}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {ans.wordCount || 0} words
                              </span>
                            </div>
                            <p className="font-mono text-slate-800 whitespace-pre-wrap text-[11px] leading-relaxed">
                              {ans.studentAnswer || '(No handwritten answer)'}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* View 3: Layout Blocks Inspector */}
              {activeTab === 'blocks' && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Page {currentPage?.pageNumber} Structural Blocks ({currentPage?.blocks?.length || 0})
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Dimensions: {currentPage?.imageWidth} x {currentPage?.imageHeight} px
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {(currentPage?.blocks || []).map((b, bIdx) => (
                      <div key={bIdx} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs flex items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200 text-slate-800 uppercase">
                              {b.layoutTag}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Order #{b.readingOrder}
                            </span>
                          </div>
                          <p className="font-mono text-slate-800 text-[11px]">{b.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Document Parse Endpoint: <code>POST /doc-ai/v1/job/parse</code></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium hover:bg-slate-100 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
