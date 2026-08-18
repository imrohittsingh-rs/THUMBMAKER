const STATUS_STYLES = {
  uploaded: 'bg-emerald-100 text-emerald-700',
  generating: 'bg-blue-100 text-blue-700',
  failed: 'bg-red-100 text-red-700',
  error: 'bg-red-100 text-red-700',
  pending: 'bg-zinc-100 text-zinc-700',
};

const STYLE_LABELS = {
  bold_dramatic: 'Bold Dramatic',
  clean_minimal: 'Clean Minimal',
  vibrant_energetic: 'Vibrant Energetic',
};

const ThumbnailCard = ({ thumbnail = {} }) => {
  const imageUrl = thumbnail.imagekit_url || '';
  const label = STYLE_LABELS[thumbnail.style_name] || thumbnail.style_name || 'Thumbnail';
  const status = thumbnail.status || 'pending';

  return (
    <article className="overflow-hidden rounded-[18px] border border-[var(--color-border)] bg-white/90 shadow-[0_4px_12px_rgba(24,24,27,0.02)] transition hover:shadow-[0_6px_18px_rgba(24,24,27,0.04)]">
      <div className="relative aspect-[16/9] bg-[var(--color-surface)]">
        {imageUrl ? (
          <img src={imageUrl} alt={label} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-zinc-200 to-zinc-100 text-sm text-[var(--color-on-surface-variant)]">
            {status === 'failed' || status === 'error' ? (
              <span className="text-red-600 font-medium">Failed</span>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className="inline-block animate-pulse text-[var(--color-primary)] font-medium">
                  {status === 'generating' ? 'Generating...' : 'Queued...'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold text-[var(--color-on-surface)]">{label}</span>
          <span className={`inline-flex items-center justify-center rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${STATUS_STYLES[status] || 'bg-zinc-100 text-zinc-700'}`}>
            {status}
          </span>
        </div>

        {thumbnail.error_message ? (
          <p className="text-xs leading-4 text-red-600 bg-red-50 p-2 rounded-lg border border-red-100">{thumbnail.error_message}</p>
        ) : null}

        {imageUrl && thumbnail.variants ? (
          <div className="flex flex-col gap-2 mt-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-on-surface-variant)]">Download Formats:</span>
            <div className="flex flex-wrap gap-2">
              <a
                href={thumbnail.variants.youtube}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-on-surface)] hover:bg-[var(--color-surface-variant)] transition-colors"
              >
                YouTube (16:9)
              </a>
              <a
                href={thumbnail.variants.reels}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-on-surface)] hover:bg-[var(--color-surface-variant)] transition-colors"
              >
                Reels (9:16)
              </a>
              <a
                href={thumbnail.variants.square}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-on-surface)] hover:bg-[var(--color-surface-variant)] transition-colors"
              >
                Square (1:1)
              </a>
            </div>
          </div>
        ) : imageUrl ? (
          <a
            href={imageUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--color-on-surface)] underline-offset-4 hover:underline"
          >
            Open image
          </a>
        ) : null}
      </div>
    </article>
  );
};

export default ThumbnailCard;