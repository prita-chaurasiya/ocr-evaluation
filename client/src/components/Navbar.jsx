import React from 'react';
import {
  FileCheck,
  Key,
  RotateCcw,
  Sparkles,
  Check,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

export default function Navbar({
  apiKey,
  hasBackendKey,
  onOpenKeyModal,
  onOpenSarvamModal,
  onOpenOpenAiModal,
  onLoadSample,
  onReset,
  currentStep,
  setCurrentStep,
}) {
  const steps = [
    { num: 1, label: 'Student Info' },
    { num: 2, label: 'Upload' },
    { num: 3, label: 'Questions' },
    { num: 4, label: 'OCR Review' },
    { num: 5, label: 'Evaluation' },
  ];

  const isConfigured = Boolean(apiKey || hasBackendKey);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand Logo & Academic Context */}
          <div
            className="flex items-center gap-3 cursor-pointer select-none flex-shrink-0 group"
            onClick={() => setCurrentStep(1)}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 text-white flex items-center justify-center font-bold text-sm shadow-sm ring-1 ring-slate-900/10 group-hover:scale-105 transition-transform duration-150">
              <FileCheck className="w-4.5 h-4.5 text-blue-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900">ExaminAI</span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                  Assessment
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden lg:block leading-none mt-0.5">
                AI-Powered Exam Evaluation
              </p>
            </div>
          </div>

          {/* Stepper (Institutional Pipeline Design) */}
          <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto py-1.5 px-2 rounded-xl bg-slate-50/80 border border-slate-200/70 max-w-full scrollbar-none">
            {steps.map((s, idx) => {
              const isActive = currentStep === s.num;
              const isPast = currentStep > s.num;

              return (
                <React.Fragment key={s.num}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(s.num)}
                    className={`group flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${isActive
                        ? 'bg-slate-900 text-white shadow-xs ring-1 ring-slate-900/10'
                        : isPast
                          ? 'text-slate-700 hover:bg-white hover:shadow-2xs'
                          : 'text-slate-400 hover:text-slate-600 hover:bg-white/60'
                      }`}
                    title={`Step ${s.num}: ${s.label}`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${isActive
                          ? 'bg-blue-600 text-white'
                          : isPast
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200/80'
                            : 'bg-slate-200/70 text-slate-500 group-hover:bg-slate-200'
                        }`}
                    >
                      {isPast ? <Check className="w-3 h-3 stroke-[2.5]" /> : s.num}
                    </span>
                    <span className="hidden sm:inline tracking-tight">{s.label}</span>
                  </button>

                  {idx < steps.length - 1 && (
                    <div
                      className={`h-[1.5px] w-3 sm:w-4 flex-shrink-0 hidden md:block transition-colors ${isPast ? 'bg-emerald-300' : 'bg-slate-200'
                        }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Action Tools */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* OpenAI Vision OCR Test Button */}
            {onOpenOpenAiModal && (
              <button
                type="button"
                onClick={onOpenOpenAiModal}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer shadow-2xs"
                title="Test handwritten answer sheet OCR with OpenAI Vision"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>OpenAI Vision Test</span>
              </button>
            )}

            {/* Sarvam AI OCR Benchmark Button */}
            <button
              type="button"
              onClick={onOpenSarvamModal}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 transition-colors cursor-pointer shadow-2xs"
              title="Test handwritten answer sheet parsing with Sarvam Document AI"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
              <span>Sarvam OCR Test</span>
            </button>

            {/* Sample Exam Button */}
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-colors cursor-pointer"
              title="Load standard benchmark exam to test interface"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden md:inline">Load Sample</span>
            </button>

            {/* API Key Status Pill */}
            <button
              type="button"
              onClick={onOpenKeyModal}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${isConfigured
                  ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
            >
              {isConfigured ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="hidden sm:inline text-slate-600">Model:</span>
                  <span className="font-semibold text-slate-900">Connected</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span className="font-semibold text-amber-900">Set API Key</span>
                </>
              )}
            </button>

            {/* Reset / New Session */}
            <button
              type="button"
              onClick={onReset}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
              title="Reset Assessment"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
