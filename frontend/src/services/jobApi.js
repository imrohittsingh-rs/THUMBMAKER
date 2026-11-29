import api from "../api/axios.js";

const getApiErrorMessage = (error, fallback) => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (detail && typeof detail.message === "string") return detail.message;
  return error?.message || fallback;
};

export const uploadHeadshot = async (file) => {
  try {
    const formData = new FormData();

    formData.append("file", file);

    const response = await api.post("/upload-headshot", formData);

    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Failed to upload headshot"));
  }
};

export const createJob = async ({ prompt, numThumbnails, headshotUrl }) => {
  try {
    const response = await api.post("/jobs", {
      prompt,
      num_thumbnails: numThumbnails,
      headshot_url: headshotUrl,
    });

    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Failed to create a job"));
  }
};

export const getJob = async (jobId) => {
  try {
    const response = await api.get(`/jobs/${jobId}`);

    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Failed to get the job"));
  }
};
