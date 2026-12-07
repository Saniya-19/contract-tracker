import { useId, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

function ConfirmModalContent({
  onClose,
  onConfirm,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant,
  isLoading,
  inputLabel,
  inputPlaceholder,
  inputRequired,
  inputMinLength,
  inputMaxLength,
  inputType,
  defaultInputValue,
  children,
}) {
  const [inputValue, setInputValue] = useState(defaultInputValue || '');
  const [error, setError] = useState('');
  const inputId = useId();

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = inputValue.trim();

    if (inputLabel) {
      if (inputRequired && !trimmed) {
        setError(`${inputLabel} is required`);
        return;
      }
      if (trimmed && inputMinLength && trimmed.length < inputMinLength) {
        setError(`${inputLabel} must be at least ${inputMinLength} characters`);
        return;
      }
      if (trimmed && inputMaxLength && trimmed.length > inputMaxLength) {
        setError(`${inputLabel} cannot exceed ${inputMaxLength} characters`);
        return;
      }
    }

    setError('');
    onConfirm(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {description && <p className="text-sm leading-relaxed text-slate-600">{description}</p>}

      {children}

      {inputLabel && (
        <div>
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            {inputLabel}
            {inputRequired && (
              <span className="ml-0.5 text-rose-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {inputType === 'textarea' ? (
            <textarea
              id={inputId}
              rows={3}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (error) setError('');
              }}
              placeholder={inputPlaceholder}
              maxLength={inputMaxLength}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          ) : (
            <input
              id={inputId}
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (error) setError('');
              }}
              placeholder={inputPlaceholder}
              maxLength={inputMaxLength}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          )}
          {error && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isLoading}
        >
          {cancelLabel}
        </Button>
        <Button
          type="submit"
          variant={confirmVariant}
          isLoading={isLoading}
        >
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  isLoading = false,
  inputLabel,
  inputPlaceholder = '',
  inputRequired = false,
  inputMinLength = 0,
  inputMaxLength = 1000,
  inputType = 'textarea',
  defaultInputValue = '',
  children,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      {isOpen && (
        <ConfirmModalContent
          onClose={onClose}
          onConfirm={onConfirm}
          description={description}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          confirmVariant={confirmVariant}
          isLoading={isLoading}
          inputLabel={inputLabel}
          inputPlaceholder={inputPlaceholder}
          inputRequired={inputRequired}
          inputMinLength={inputMinLength}
          inputMaxLength={inputMaxLength}
          inputType={inputType}
          defaultInputValue={defaultInputValue}
        >
          {children}
        </ConfirmModalContent>
      )}
    </Modal>
  );
}

export default ConfirmModal;
