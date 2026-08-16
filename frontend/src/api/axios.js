import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true, // Include browser credentials such as cookies when making requests. (useful for cookie-based authentication)
});

export default api;
