import { links } from "@/lib/links";
import axios, { AxiosError } from "axios";
import { store, persistor } from "@/store/store";
import { user } from "@/store/user";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,
  withCredentials: true,
});

// Flag to avoid multiple refresh calls simultaneously

type FailedRequest = {
  resolve: (token: string) => void;
  reject: (err: AxiosError | Error) => void;
};


let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: AxiosError | null | Error, token: string | null) => {
  failedQueue.forEach(prom => {
    if (error || token === null) {
      prom.reject(error ?? new Error("Unknown error during token refresh"));
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");
    // console.log("Access Token:", accessToken);
    if (accessToken) {
      config.headers["Authorization"] = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {

    const originalRequest = error.config;

    // CHANGED: never run the refresh logic for the refresh request itself
    // (before, a failing refresh queued itself and hung forever)
    const isRefreshRequest = originalRequest?.url?.includes(links.auth.refreshToken);

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isRefreshRequest) {
      // console.log("entering refresh token logic");
      if (isRefreshing) {
        // If refresh already in progress, queue the request
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers["Authorization"] = "Bearer " + token;
            return axios(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call your refresh token endpoint
        // console.log("Refreshing access token...");
        const response2 = await api.get(links.auth.refreshToken);
        
        // The new access token is expected in response header `Authorization`
        const newAccessToken = response2.headers["authorization"];
        if (!newAccessToken) {
          throw new Error("No access token in refresh response");
        }

        const token = newAccessToken.split(" ")[1];
        localStorage.setItem("accessToken", token);

        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        originalRequest.headers["Authorization"] = `Bearer ${token}`;

        processQueue(null, token);
        return api(originalRequest);
      } catch (err) {
        processQueue(err as AxiosError | Error, null);

        // CHANGED: only log out when the server really rejected the refresh token.
        // Timeouts / network errors (e.g. Render waking up) must NOT clear the session.
        const status = (err as AxiosError).response?.status;
        if (status === 401 || status === 403 || status === 404) {
          localStorage.removeItem("accessToken");
          store.dispatch(user(null));
          await persistor.flush();
          window.location.href = "/auth";
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;