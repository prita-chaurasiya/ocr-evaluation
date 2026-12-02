import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
  Eye,
  CheckCircle,
  AlertCircle,
  Clock,
  Maximize2,
  X,
  FileCheck,
} from 'lucide-react';

export default function FileUploadZone({
  title,
  subtitle,
  accept = '.pdf,image/png,image/jpeg,image/jpg,image/webp',
  file,
  onFileSelect,
  onFileRemove,
  progress = 0,
  status = 'idle', // 'idle' | 'uploading' | 'processing' | 'done' | 'error'
  statusMessage = '',
  badge = 'Required',
  colorScheme = 'blue',
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const isPdf = file?.type === 'application/pdf' || file?.name?.endsWith('.pdf');
  const isImage = file?.type?.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file?.name || '');
  const previewUrl = file?.previewUrl || (file instanceof File ? URL.createObjectURL(file) : null);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 flex flex-col justify-between transition-all">
      {/* Header */}
      <div className="flex items-start justify-between mb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900 text-xs tracking-tight">{title}</h3>
            {badge === 'Required' ? (
              <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Required
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 font-medium">{badge}</span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        {/* Status Indicator */}
        {status === 'done' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
            <CheckCircle className="w-3 h-3" /> Attached
          </span>
        )}
        {status === 'processing' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
            <Clock className="w-3 h-3 animate-spin" /> Processing
          </span>
        )}
        {status === 'error' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
            <AlertCircle className="w-3 h-3" /> Error
          </span>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />

      {/* Two-Column Upload & File Details Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Left Column: Drag-and-Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-150 flex flex-col items-center justify-center min-h-[168px] ${
            isDragging
              ? 'border-blue-600 bg-blue-50/60 scale-[0.99]'
              : 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/25 bg-slate-50/40'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-white border border-blue-100 shadow-xs flex items-center justify-center text-blue-600 mb-3">
            <UploadCloud className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-slate-800">
            Drop your file here
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
            PDF or High-Res Image (up to 50MB)
          </p>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 transition-colors">
            Browse Files
          </span>
        </div>

        {/* Right Column: Uploaded File Details & Status */}
        <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-4 flex flex-col justify-between min-h-[168px]">
          {!file ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-4">
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-400 mb-2">
                <FileText className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-slate-600">No file attached yet</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Selected file details and preview will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              {/* File Information Card */}
              <div className="border border-slate-200/90 rounded-xl p-3 bg-white flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3 overflow-hidden pr-2">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200/80 text-blue-700 flex items-center justify-center flex-shrink-0 text-[10px] font-bold uppercase tracking-wider">
                    {isPdf ? 'PDF' : 'IMG'}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-semibold text-slate-900 truncate" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                      <span>{formatFileSize(file.size)}</span>
                      <span>•</span>
                      <span className="truncate">{file.type || (isPdf ? 'PDF Document' : 'Image')}</span>
                    </div>
                  </div>
                </div>

                {/* Quick Action Tools */}
                <div className="flex items-center gap-1 flex-shrink-0">
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={() => setShowPreviewModal(true)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer"
                      title="Preview Document"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors cursor-pointer"
                    title="Replace File"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onFileRemove}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                    title="Remove File"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress Bar (if uploading) */}
              {progress > 0 && progress < 100 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-medium text-slate-500">
                    <span>Uploading...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Status Message */}
              {statusMessage && (
                <p
                  className={`text-xs font-medium ${
                    status === 'error'
                      ? 'text-rose-600'
                      : status === 'done'
                      ? 'text-emerald-700'
                      : 'text-slate-600'
                  }`}
                >
                  {statusMessage}
                </p>
              )}

              {/* Preview Button if available */}
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="w-full py-2 px-3 rounded-lg bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 text-xs font-semibold text-slate-700 hover:text-blue-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{isPdf ? 'Preview Attached PDF Document' : 'Preview Attached Image'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {showPreviewModal && previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 sm:p-6">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 truncate">
                <FileCheck className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-semibold text-slate-900 truncate">{file?.name}</span>
                <span className="text-[11px] text-slate-400">({formatFileSize(file?.size)})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 bg-slate-100 p-2 overflow-auto flex items-center justify-center">
              {isPdf ? (
                <iframe
                  src={previewUrl}
                  title="PDF Preview"
                  className="w-full h-full rounded border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt="Full preview"
                  className="max-h-full max-w-full object-contain rounded shadow"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
