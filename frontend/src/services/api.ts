/**
 * Typed boundary around the Django REST API.
 * Server-owned data never falls back to local demo state.
 */
import { getAccessToken, supabaseEnabled } from "./supabase";
const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "");

export const DEFAULT_TIMEOUT_MS = 30000;
export const AI_TIMEOUT_MS = 75000;

const LEGACY_KEYS = ["studify_token", "studify_refresh_token"];
// With Supabase configured it is the only source of sign-in tokens. Tokens left over from the old email/password login
// are removed, so an expired or signed-out Supabase session can never continue as whoever those belonged to.
if (supabaseEnabled && typeof localStorage !== "undefined") LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));

/** The token to send: Supabase's when it is configured, otherwise the one from Studify's own email/password login. */
const authToken = async () => (supabaseEnabled ? getAccessToken() : localStorage.getItem("studify_token"));

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T | null> {
  if (!baseUrl) throw new ApiError("Studify backend URL is not configured.", 0);

  const token = await authToken();
  const controller = new AbortController();
  // AI answers can take a while on purpose (the server tries several providers), so they get longer than normal calls.
  const timeout = window.setTimeout(() => controller.abort(), path.startsWith("/ai/") ? AI_TIMEOUT_MS : DEFAULT_TIMEOUT_MS);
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
    const refresh = supabaseEnabled ? null : localStorage.getItem("studify_refresh_token");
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
  const token = await authToken();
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

/**
 * Runs an AI call and, when it fails in a way that usually fixes itself (server waking up, network blip, a provider just
 * switched over), tries once more. A quick 503 is retried; a 503 after a long wait is not (the server already tried everything).
 */
export async function withAiRetry<T>(run: () => Promise<T>, wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms))): Promise<T> {
  const started = Date.now();
  try {
    return await run();
  } catch (error) {
    const quick = Date.now() - started < 15000;
    const transient = error instanceof ApiError
      ? [408, 502, 504].includes(error.status) || (error.status === 503 && quick)
      : error instanceof TypeError; // fetch() itself failed: offline or the server was asleep
    if (!transient) throw error;
    await wait(1500);
    return run();
  }
}

/** Friendly sentence for an AI failure, by what actually went wrong. */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "You are sending messages too fast. Wait a few seconds and try again.";
    if (error.status === 408) return "The AI took too long to answer. Try again, or ask a shorter question.";
    if (error.status === 401) return "Your session ended. Please log in again.";
    if (error.status === 400 || error.status === 413) return error.message;
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "You are offline. Connect to the internet and try again.";
  return "The AI is busy right now. Your question is still in the box, press send again in a moment.";
}
