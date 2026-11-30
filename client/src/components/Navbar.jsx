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
  onLoadSample,
  onReset,
  currentStep,
  setCurrentStep,
}) {
  const steps = [
    { num: 1, label: 'Upload' },
    { num: 2, label: 'Questions' },
    { num: 3, label: 'OCR Review' },
    { num: 4, label: 'Evaluation' },
    { num: 5, label: 'Results' },
  ];

  const isConfigured = Boolean(apiKey || hasBackendKey);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Brand Logo & Academic Context */}
          <div
            className="flex items-center gap-3 cursor-pointer select-none flex-shrink-0"
            onClick={() => setCurrentStep(1)}
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-2xs">
              <FileCheck className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm tracking-tight text-slate-900">ExaminAI</span>
                <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  Assessment
                </span>
              </div>
            </div>
          </div>

          {/* Stepper (Institutional Pipeline Design) */}
          <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto py-1 px-1 max-w-full scrollbar-none">
            {steps.map((s, idx) => {
              const isActive = currentStep === s.num;
              const isPast = currentStep > s.num;

              return (
                <React.Fragment key={s.num}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(s.num)}
                    className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : isPast
                        ? 'text-slate-700 hover:bg-slate-100/80'
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                    }`}
                    title={`Step ${s.num}: ${s.label}`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-blue-500 text-white'
                          : isPast
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                      }`}
                    >
                      {isPast ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : s.num}
                    </span>
                    <span className="hidden sm:inline tracking-tight">{s.label}</span>
                  </button>

                  {idx < steps.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0 hidden md:block" />
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          {/* Action Tools */}
          <div className="flex items-center gap-2 flex-shrink-0">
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                isConfigured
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
