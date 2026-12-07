import { useId, useRef, useState } from 'react';
import { FileUp, X, AlertCircle } from 'lucide-react';
import {
  ALLOWED_SUBMISSION_EXTENSIONS,
  ALLOWED_SUBMISSION_MIME_TYPES,
  MAX_SUBMISSION_FILE_SIZE,
} from '../../utils/constants';
import { formatFileSize } from '../../utils/formatters';

function validateFile(file) {
  if (!file) return 'Please choose a file.';

  const name = file.name || '';
  const dotIndex = name.lastIndexOf('.');
  const ext = dotIndex >= 0 ? name.slice(dotIndex).toLowerCase() : '';

  if (!ALLOWED_SUBMISSION_EXTENSIONS.includes(ext)) {
    return `Unsupported file type "${ext || 'unknown'}". Allowed: ${ALLOWED_SUBMISSION_EXTENSIONS.join(', ')}`;
  }

  if (file.type && !ALLOWED_SUBMISSION_MIME_TYPES.has(file.type)) {
    return `Unsupported file MIME type (${file.type}).`;
  }

  if (file.size > MAX_SUBMISSION_FILE_SIZE) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 10 MB.`;
  }

  return '';
}

export function FileDropzone({
  selectedFile,
  onFileSelect,
  onClear,
  disabled = false,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const handleCandidateFile = (file) => {
    if (!file) return;
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      onClear?.();
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    setError('');
    onFileSelect(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer?.files?.[0];
    handleCandidateFile(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    handleCandidateFile(file);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={[
          'relative rounded-xl border-2 border-dashed p-4 text-center transition-colors',
          isDragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : error
              ? 'border-rose-300 bg-rose-50/40'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400',
          disabled ? 'opacity-60 pointer-events-none' : '',
        ].join(' ')}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ALLOWED_SUBMISSION_EXTENSIONS.join(',')}
          onChange={handleInputChange}
          disabled={disabled}
          className="sr-only"
        />

        {selectedFile ? (
          <div className="flex items-center justify-between gap-3 text-left">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setError('');
                onClear?.();
                if (inputRef.current) inputRef.current.value = '';
              }}
              aria-label="Remove selected file"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center gap-1.5"
          >
            <FileUp className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-700">
              Drop a file here or <span className="text-indigo-600 underline">browse</span>
            </span>
            <span className="text-xs text-slate-500">
              PDF, PNG, JPG, WEBP, ZIP, DOC, DOCX, TXT, MD (max 10 MB)
            </span>
          </label>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-rose-600"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default FileDropzone;
