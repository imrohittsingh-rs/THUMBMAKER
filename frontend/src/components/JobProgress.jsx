import ThumbnailCard from './ThumbnailCard';

const statusLabels = {
  idle: 'Idle',
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  pending: 'Pending',
  generating: 'Generating',
  uploaded: 'Ready',
  error: 'Error',
};

const JobProgress = ({ thumbnails = [], status = 'idle' }) => {
  if (!thumbnails.length) {
    return (
      <div className="grid min-h-28 place-items-center rounded-[18px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 text-center text-[var(--color-on-surface-variant)]">
        <p>No thumbnails generated yet. Your results will appear here.</p>
      </div>
    );
  }

  return (
    <div className="rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-on-surface-variant)]">
          Current status
        </span>
        <strong className="font-semibold text-[var(--color-on-surface)]">
          {statusLabels[status] || status}
        </strong>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {thumbnails.map((thumbnail) => (
          <ThumbnailCard key={thumbnail.id || thumbnail.thumbnail_id} thumbnail={thumbnail} />
        ))}
      </div>
    </div>
  );
};

export default JobProgress;