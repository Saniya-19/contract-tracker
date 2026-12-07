import { useState } from 'react';
import { Link2, Upload } from 'lucide-react';
import {
  useAddFileSubmission,
  useAddLinkSubmission,
} from '../../hooks/useSubmissions';
import Input from '../ui/Input';
import Button from '../ui/Button';
import ProgressBar from '../common/ProgressBar';
import FileDropzone from './FileDropzone';

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function SubmissionForm({ contractId, milestoneId }) {
  const [mode, setMode] = useState('file'); // 'file' | 'link'
  const [selectedFile, setSelectedFile] = useState(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [note, setNote] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  const addFileMutation = useAddFileSubmission(contractId, milestoneId);
  const addLinkMutation = useAddLinkSubmission(contractId, milestoneId);
  const isSubmitting = addFileMutation.isPending || addLinkMutation.isPending;

  const handleFileSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) return;

    setUploadProgress(0);
    try {
      await addFileMutation.mutateAsync({
        file: selectedFile,
        note,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(pct);
          }
        },
      });
      setSelectedFile(null);
      setNote('');
      setUploadProgress(0);
    } catch {
      setUploadProgress(0);
    }
  };

  const handleLinkSubmit = async (event) => {
    event.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('Please enter a URL');
      return;
    }
    if (!isValidHttpUrl(trimmed)) {
      setLinkError('Link URL must start with http:// or https://');
      return;
    }
    if (trimmed.length > 500) {
      setLinkError('Link URL cannot exceed 500 characters');
      return;
    }

    setLinkError('');
    try {
      await addLinkMutation.mutateAsync({ linkUrl: trimmed, note });
      setLinkUrl('');
      setNote('');
    } catch {
      // Handled by mutation error toast
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
          Add deliverable
        </h4>
        <div
          role="group"
          aria-label="Deliverable type"
          className="inline-flex rounded-lg bg-slate-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => setMode('file')}
            className={[
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
              mode === 'file'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ].join(' ')}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Upload file
          </button>
          <button
            type="button"
            onClick={() => setMode('link')}
            className={[
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
              mode === 'link'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ].join(' ')}
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Add link
          </button>
        </div>
      </div>

      {mode === 'file' ? (
        <form onSubmit={handleFileSubmit} className="space-y-3">
          <FileDropzone
            selectedFile={selectedFile}
            onFileSelect={setSelectedFile}
            onClear={() => setSelectedFile(null)}
            disabled={isSubmitting}
          />

          <Input
            label="Note (optional)"
            placeholder="Describe what's included in this file..."
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={isSubmitting}
          />

          {addFileMutation.isPending && (
            <div aria-live="polite">
              <ProgressBar
                value={uploadProgress}
                label="Uploading file..."
                showPercentage
                size="sm"
              />
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={!selectedFile || isSubmitting}
              isLoading={addFileMutation.isPending}
            >
              Upload deliverable
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleLinkSubmit} noValidate className="space-y-3">
          <Input
            label="Deliverable URL"
            type="url"
            placeholder="https://figma.com/file/..."
            required
            value={linkUrl}
            onChange={(e) => {
              setLinkUrl(e.target.value);
              if (linkError) setLinkError('');
            }}
            error={linkError}
            disabled={isSubmitting}
          />

          <Input
            label="Note (optional)"
            placeholder="e.g., Interactive Figma prototype"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={isSubmitting}
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              isLoading={addLinkMutation.isPending}
            >
              Add link
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export default SubmissionForm;
