import { useState } from 'react';

const PromptForm = ({ headshotUrl, isSubmitting, onSubmit }) => {
  const [prompt, setPrompt] = useState('');
  const [numThumbnails, setNumThumbnails] = useState(2);
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!headshotUrl) {
      setError('Upload a headshot first.');
      return;
    }

    if (!prompt.trim()) {
      setError('Tell us what kind of thumbnail you want to create.');
      return;
    }

    setError('');
    onSubmit({ prompt: prompt.trim(), numThumbnails });
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-on-surface-variant)]" htmlFor="prompt">
          Thumbnail brief
        </label>
        <textarea
          id="prompt"
          rows="6"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Example: bold neon gaming thumbnail, dramatic lighting, focused face, strong contrast, modern YouTube layout"
          className="w-full rounded-xl border border-[var(--color-border)] bg-white/80 px-4 py-3 text-[var(--color-on-surface)] placeholder:text-[var(--color-on-surface-variant)] outline-none transition focus:border-[var(--color-on-surface-variant)] focus:ring-2 focus:ring-black/5"
        />
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-on-surface-variant)]" htmlFor="numThumbnails">
          Number of variants
        </label>
        <select
          id="numThumbnails"
          value={numThumbnails}
          onChange={(event) => setNumThumbnails(Number(event.target.value))}
          className="w-full rounded-xl border border-[var(--color-border)] bg-white/80 px-4 py-3 text-[var(--color-on-surface)] outline-none transition focus:border-[var(--color-on-surface-variant)] focus:ring-2 focus:ring-black/5"
        >
          <option value={1}>1 thumbnail</option>
          <option value={2}>2 thumbnails</option>
          <option value={3}>3 thumbnails</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting || !headshotUrl}
        className="inline-flex items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-white transition-opacity duration-200 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? 'Generating...' : 'Generate thumbnails'}
      </button>
    </form>
  );
};

export default PromptForm;