import api from "../api/axios.js";

export const uploadHeadshot = async (file) => {
  try {
    const formData = new FormData();

    formData.append("file", file);

    const response = await api.post("/upload-headshot", formData);

    return response.data;
  } catch (error) {
    throw new Error("Failed to upload headshot");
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
    throw new Error("Failed to create a job");
  }
};

export const getJob = async (jobId) => {
  try {
    const response = await api.get(`/jobs/${jobId}`);

    return response.data;
  } catch (error) {
    throw new Error("Failed to get the Job");
  }
};
