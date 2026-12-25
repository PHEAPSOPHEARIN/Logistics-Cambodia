import axios, { isAxiosError } from "axios";

/** Browser-side API client. Token handling happens in the /api/proxy route. */
export const api = axios.create({ baseURL: "/api/proxy" });

api.interceptors.response.use(undefined, (error) => {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load drops cached pages
  if (isAxiosError(error) && error.response?.status === 401) window.location.assign("/login?expired=1");
  return Promise.reject(error);
});
