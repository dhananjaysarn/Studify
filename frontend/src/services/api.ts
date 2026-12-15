/**
 * Typed boundary around the Django REST API.
 * Server-owned data never falls back to local demo state.
 */
import { getAccessToken } from "./supabase";
const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T | null> {
  if (!baseUrl) throw new ApiError("Studify backend URL is not configured.", 0);

  const token = (await getAccessToken()) ?? localStorage.getItem("studify_token");
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 30000);
  const isFormData = options.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...options,
      signal: options.signal ?? controller.signal,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("Request timed out.", 408);
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }

  if (response.status === 401 && retry) {
    const refresh = localStorage.getItem("studify_refresh_token");
    if (refresh) {
      const refreshResponse = await fetch(`${baseUrl}/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (refreshResponse.ok) {
        const payload = (await refreshResponse.json()) as { access: string };
        localStorage.setItem("studify_token", payload.access);
        return request<T>(path, options, false);
      }
    }
    localStorage.removeItem("studify_token");
    localStorage.removeItem("studify_refresh_token");
    localStorage.removeItem("studify_auth");
    localStorage.removeItem("studify_user");
    window.dispatchEvent(new Event("studify:session-expired"));
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as {
        detail?: string;
        message?: string;
        non_field_errors?: string[];
        [key: string]: unknown;
      };
      // DRF sends field errors as ["text"] or sometimes just "text"
      const fieldError = Object.values(payload).find((value) => (Array.isArray(value) && value.length > 0) || (typeof value === "string" && value.trim() !== ""));
      message =
        payload.detail ??
        payload.message ??
        payload.non_field_errors?.[0] ??
        (Array.isArray(fieldError) ? String(fieldError[0]) : typeof fieldError === "string" ? fieldError : message);
    } catch {
      // Preserve the status message for non-JSON failures.
    }
    throw new ApiError(message, response.status);
  }

  return response.status === 204 ? null : (response.json() as Promise<T>);
}

async function fetchBlob(path: string): Promise<Blob> {
  if (!baseUrl) throw new ApiError("Studify backend URL is not configured.", 0);
  const token = (await getAccessToken()) ?? localStorage.getItem("studify_token");
  const response = await fetch(`${baseUrl}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!response.ok) throw new ApiError(`Download failed (${response.status})`, response.status);
  return response.blob();
}

export const api = {
  blob: fetchBlob,
  /** Download a protected file: fetches with the sign-in token, then saves it with the given name. */
  download: async (path: string, filename: string) => {
    const url = URL.createObjectURL(await fetchBlob(path));
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
  isConfigured: Boolean(baseUrl),
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  upload: <T>(path: string, formData: FormData) => request<T>(path, { method: "POST", body: formData }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

type AuthResponse = {
  access: string;
  refresh: string;
  user: { id: string; name: string; email: string; role: string };
};

export const authApi = {
  login: (email: string, password: string) => api.post<AuthResponse>("/auth/login/", { email, password }),
  register: (data: { name: string; email: string; password: string }) => api.post<AuthResponse>("/auth/register/", data),
  me: () => api.get<AuthResponse["user"]>("/auth/me/"),
};
