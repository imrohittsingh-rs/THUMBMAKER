import { useEffect, useMemo, useState } from 'react';

import HeadshotUpload from '../components/HeadshotUpload';
import JobProgress from '../components/JobProgress';
import PromptForm from '../components/PromptForm';
import { createJob, getJob } from '../services/jobApi';
import { createJobStream } from '../services/jobStream';

const initialJobState = {
  jobId: '',
  status: 'idle',
  thumbnails: [],
};

const Home = () => {
  const [headshotUrl, setHeadshotUrl] = useState('');
  const [job, setJob] = useState(() => {
    const savedJobId = localStorage.getItem('active_job_id');
    if (savedJobId) {
      return {
        jobId: savedJobId,
        status: 'queued',
        thumbnails: [],
      };
    }
    return initialJobState;
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  // Handle active job loading and real-time streaming updates
  useEffect(() => {
    if (!job.jobId) return undefined;

    let isMounted = true;
    let stream = null;

    const initJob = async () => {
      try {
        const data = await getJob(job.jobId);
        if (!isMounted) return;

        setJob({
          jobId: data.job_id,
          status: data.status,
          thumbnails: data.thumbnails || [],
        });

        // Start SSE stream if job is not in a final state
        if (data.status !== 'completed' && data.status !== 'failed') {
          stream = createJobStream(data.job_id, {
            onThumbnailGenerating: (generatingData) => {
              if (!isMounted) return;
              setJob((previous) => ({
                ...previous,
                status: 'processing',
                thumbnails: upsertThumbnail(previous.thumbnails, {
                  id: generatingData.thumbnail_id,
                  style_name: generatingData.style_name,
                  status: 'generating',
                }),
              }));
            },
            onThumbnailReady: (readyData) => {
              if (!isMounted) return;
              setJob((previous) => ({
                ...previous,
                status: 'processing',
                thumbnails: upsertThumbnail(previous.thumbnails, {
                  id: readyData.thumbnail_id,
                  style_name: readyData.style_name,
                  status: 'uploaded',
                  imagekit_url: readyData.imagekit_url,
                  variants: readyData.variants,
                }),
              }));
            },
            onThumbnailFailed: (failedData) => {
              if (!isMounted) return;
              setJob((previous) => ({
                ...previous,
                status: 'processing',
                thumbnails: upsertThumbnail(previous.thumbnails, {
                  id: failedData.thumbnail_id,
                  style_name: failedData.style_name,
                  status: 'failed',
                  error_message: failedData.error_message,
                }),
              }));
            },
            onJobComplete: (completeData) => {
              if (!isMounted) return;
              setJob((previous) => ({
                ...previous,
                status: completeData.status || 'completed',
              }));
              localStorage.removeItem('active_job_id');
            },
            onError: () => {
              if (!isMounted) return;
              setError('The live job stream disconnected. Please refresh and retry.');
            },
          });
        } else {
          // If already complete/failed, remove active id
          localStorage.removeItem('active_job_id');
        }
      } catch (err) {
        if (isMounted) {
          setError('Unable to load job details. It may have been deleted or expired.');
          localStorage.removeItem('active_job_id');
          setJob(initialJobState);
        }
      }
    };

    initJob();

    return () => {
      isMounted = false;
      if (stream) {
        stream.close();
      }
    };
  }, [job.jobId]);

  const summary = useMemo(() => {
    const total = job.thumbnails.length;
    const complete = job.thumbnails.filter(
      (thumbnail) => thumbnail.status === 'uploaded' || thumbnail.status === 'failed',
    ).length;

    return { total, complete };
  }, [job.thumbnails]);

  const handleCreateJob = async ({ prompt, numThumbnails }) => {
    if (!headshotUrl) {
      setError('Upload a headshot before generating thumbnails.');
      return;
    }

    setError('');
    setIsCreating(true);

    try {
      const response = await createJob({
        prompt,
        numThumbnails,
        headshotUrl,
      });

      localStorage.setItem('active_job_id', response.job_id);

      // Immediately fetch job details to populate placeholder thumbnails
      try {
        const jobData = await getJob(response.job_id);
        setJob({
          jobId: jobData.job_id,
          status: jobData.status,
          thumbnails: jobData.thumbnails || [],
        });
      } catch {
        // Fallback if initial fetch fails
        setJob({
          jobId: response.job_id,
          status: 'queued',
          thumbnails: [],
        });
      }
    } catch (creationError) {
      setError(creationError?.message || 'Unable to start the generation job.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleReset = () => {
    localStorage.removeItem('active_job_id');
    setJob(initialJobState);
    setError('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex items-center justify-between gap-4 rounded-[22px] border border-[var(--color-border)] bg-white/80 px-5 py-4 shadow-[0_8px_24px_rgba(24,24,27,0.04)] backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--color-primary)] text-lg font-bold text-white">
            T
          </div>

          <div>
            <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--color-on-surface-variant)]">
              AI Thumbnail Studio
            </p>
            <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">ThumbMaker</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {job.status !== 'idle' ? (
            <button
              onClick={handleReset}
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-on-surface)] hover:bg-[var(--color-surface-variant)] transition duration-200"
            >
              Generate New
            </button>
          ) : null}
          <div className="inline-flex items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold capitalize text-[var(--color-on-surface)]">
            {job.status === 'idle' ? 'Ready to create' : job.status}
          </div>
        </div>
      </header>

      <main className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-[26px] border border-[var(--color-border)] bg-white/80 p-5 shadow-[0_8px_25px_rgba(24,24,27,0.04)] backdrop-blur-sm sm:p-6">
          <div className="mb-5">
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--color-on-surface-variant)]">
              1. Headshot
            </p>
            <h2 className="text-xl font-semibold text-[var(--color-on-surface)] sm:text-2xl">
              Upload the face you want to feature
            </h2>
          </div>

          <HeadshotUpload value={headshotUrl} onUploadSuccess={setHeadshotUrl} />
        </section>

        <section className="rounded-[26px] border border-[var(--color-border)] bg-white/80 p-5 shadow-[0_8px_25px_rgba(24,24,27,0.04)] backdrop-blur-sm sm:p-6">
          <div className="mb-5">
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--color-on-surface-variant)]">
              2. Prompt
            </p>
            <h2 className="text-xl font-semibold text-[var(--color-on-surface)] sm:text-2xl">
              Describe your thumbnail concept
            </h2>
          </div>

          <PromptForm
            headshotUrl={headshotUrl}
            isSubmitting={isCreating}
            onSubmit={handleCreateJob}
          />
        </section>
      </main>

      <section className="rounded-[26px] border border-[var(--color-border)] bg-white/80 p-5 shadow-[0_8px_25px_rgba(24,24,27,0.04)] backdrop-blur-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--color-on-surface-variant)]">
              3. Results
            </p>
            <h2 className="text-xl font-semibold text-[var(--color-on-surface)] sm:text-2xl">
              Generated thumbnails
            </h2>
          </div>

          <div className="inline-flex items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-on-surface)]">
            {summary.complete}/{summary.total || 0} ready
          </div>
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {job.jobId ? (
          <JobProgress thumbnails={job.thumbnails} status={job.status} />
        ) : (
          <div className="grid min-h-44 place-items-center rounded-[18px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 text-center text-[var(--color-on-surface-variant)]">
            <p>Upload a headshot and create a prompt to generate your first set of thumbnails.</p>
          </div>
        )}
      </section>
    </div>
  );
};

const upsertThumbnail = (thumbnails, incoming) => {
  const index = thumbnails.findIndex((thumbnail) => thumbnail.id === incoming.id);

  if (index === -1) {
    return [...thumbnails, incoming];
  }

  const updatedList = [...thumbnails];
  updatedList[index] = { ...updatedList[index], ...incoming };
  return updatedList;
};

export default Home;