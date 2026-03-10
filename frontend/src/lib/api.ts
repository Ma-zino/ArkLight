const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const buildHeaders = (headers?: HeadersInit) => {
  const token = localStorage.getItem("accessToken");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers || {})
  };
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: buildHeaders(options.headers)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || response.statusText);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint),
  post: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" }
    }),
  postForm: <T>(endpoint: string, body: FormData) =>
    request<T>(endpoint, {
      method: "POST",
      body
    }),
  patch: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" }
    }),
  patchForm: <T>(endpoint: string, body: FormData) =>
    request<T>(endpoint, {
      method: "PATCH",
      body,
    }),
  delete: (endpoint: string) =>
    request(endpoint, {
      method: "DELETE"
    })
};

export const getMediaUrl = (path: string | null) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  // This assumes the backend is on the same host but port 8000
  const baseUrl = API_BASE_URL === "/api" ? "http://localhost:8000" : API_BASE_URL.replace("/api", "");
  return `${baseUrl}${path}`;
};

export { API_BASE_URL };