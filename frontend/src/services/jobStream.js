export const createJobStream = (
  jobId,
  { onThumbnailReady, onThumbnailFailed, onJobComplete, onError },
) => {
  const es = new EventSource(`/api/jobs/${jobId}/stream`);

  es.addEventListener("thumbnail_ready", (event) => {
    const data = JSON.parse(event.data);

    onThumbnailReady(data);
  });

  es.addEventListener("thumbnail_failed", (event) => {
    const data = JSON.parse(event.data);

    onThumbnailFailed(data);
  });

  es.addEventListener("job_completed", (event) => {
    const data = JSON.parse(event.data);

    onJobComplete(data);
    
    // Job is finished => close connection
    es.close();
  });

  es.onerror = (error) => {
    onError(error);

    es.close();
  };

  return es;
};

// EventSource is a browser API specifically designed for Server-Sent Events (SSE).
// It opens a connection to your backend and keeps that connection open.
