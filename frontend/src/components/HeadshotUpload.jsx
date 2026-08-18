import { useRef, useState } from 'react';

import { uploadHeadshot } from '../services/jobApi';

const HeadshotUpload = ({ value, onUploadSuccess }) => {
  const inputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [localPreview, setLocalPreview] = useState(value || '');

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setIsUploading(true);
    const previousPreview = localPreview;

    try {
      const previewUrl = URL.createObjectURL(file);
      setLocalPreview(previewUrl);

      const response = await uploadHeadshot(file);
      const uploadedUrl = response?.url || '';

      if (uploadedUrl && onUploadSuccess) {
        onUploadSuccess(uploadedUrl);
      }

      if (uploadedUrl) {
        setLocalPreview(uploadedUrl);
      }
    } catch (uploadError) {
      setError(uploadError?.message || 'Headshot upload failed.');
      setLocalPreview(previousPreview);
      if (onUploadSuccess) {
        onUploadSuccess(previousPreview);
      }
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };

  const previewUrl = localPreview || value || '';

  return (
    <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div
        className="group grid min-h-[260px] cursor-pointer place-items-center overflow-hidden rounded-[20px] border border-dashed border-[var(--color-border)] bg-white/80 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[var(--color-on-surface-variant)]"
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept="image/*" onChange={handleFileChange} hidden />

        {previewUrl ? (
          <img src={previewUrl} alt="Selected headshot" className="h-[260px] w-full object-cover" />
        ) : (
          <div className="grid place-items-center gap-2 text-center text-[var(--color-on-surface-variant)]">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[var(--color-surface-variant)] text-2xl text-[var(--color-on-surface)]">
              ↑
            </span>
            <strong className="text-base font-semibold text-[var(--color-on-surface)]">Upload headshot</strong>
            <small>PNG, JPG, or WEBP</small>
          </div>
        )}
      </div>

      <div className="mt-4">
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          onClick={() => inputRef.current?.click()}
        >
          {isUploading ? 'Uploading...' : 'Choose file'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}
    </div>
  );
};

export default HeadshotUpload;