const DEFAULT_API_URL = "http://localhost:8000";

export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).replace(
  /\/+$/,
  "",
);

// ── Types ────────────────────────────────────────────────────────
export type AuthUser = { id: number; email: string };
export type SessionType = "live" | "mock";

export type SessionSummary = {
  id: number;
  type: SessionType;
  started_at: string | null;
  ended_at: string | null;
  message_count: number;
  mock_turn_count: number;
};

export type ResumeSessionGroup = {
  resume_id: number;
  resume_label: string;
  resume_created_at: string | null;
  sessions: SessionSummary[];
};

export type SessionListResponse = { resumes: ResumeSessionGroup[] };

export type SessionDetailMessage = {
  id: number;
  role: "user" | "ai";
  message: string;
  created_at: string | null;
};

export type SessionDetailMockTurn = {
  id: number;
  question: string;
  user_answer: string | null;
  ai_feedback: string | null;
  score: number | null;
  created_at: string | null;
};

export type SessionDetailResponse = {
  session_id: number;
  resume_id: number;
  resume_label: string;
  resume_created_at: string | null;
  type: SessionType;
  started_at: string | null;
  ended_at: string | null;
  messages: SessionDetailMessage[];
  mock_interviews: SessionDetailMockTurn[];
};

// ── Internal helpers ─────────────────────────────────────────────
type RequestOptions = RequestInit & { token?: string | null };

type ApiError = Error & { status?: number; payload?: unknown };

function buildUrl(path: string) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function readResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const err = new Error(
      (payload &&
        typeof payload === "object" &&
        "detail" in payload &&
        String((payload as { detail?: unknown }).detail)) ||
        response.statusText ||
        "Request failed",
    ) as ApiError;
    err.status = response.status;
    err.payload = payload;
    throw err;
  }
  return payload as T;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, headers, body, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(buildUrl(path), {
    ...rest,
    body,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });

  return readResponse<T>(response);
}

// ── Auth ─────────────────────────────────────────────────────────
export function signIn(email: string, password: string) {
  return request<{ access_token: string; token_type: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier: email, password }),
  });
}

export function register(email: string, password: string) {
  return request<{ id: number; username: string; email: string }>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function startGoogleSignIn() {
  return `${API_BASE_URL}/auth/google/start`;
}

export function exchangeGoogleCode(code: string) {
  return request<{ access_token: string; token_type: string }>("/auth/google/exchange", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}

/**
 * Firebase login — sends the raw Firebase ID token to the backend.
 * The backend verifies it against Google's public keys and returns our JWT.
 *
 * Common 401 causes:
 *   1. FIREBASE_PROJECT_ID env var not set on the backend.
 *   2. Token expired (Firebase tokens last 1 hour).
 *   3. Token from a different Firebase project than the backend expects.
 */
export async function loginWithFirebase(
  idToken: string,
): Promise<{ access_token: string; token_type: string }> {
  if (!idToken || !idToken.trim()) {
    throw new Error("Firebase ID token is empty — cannot log in.");
  }

  return request<{ access_token: string; token_type: string }>("/auth/firebase-login", {
    method: "POST",
    // ⚠️  Must match FirebaseLoginRequest.id_token on the backend
    body: JSON.stringify({ id_token: idToken }),
  });
}

export function checkUsernameAvailability(username: string) {
  return request<{ available: boolean }>(
    `/auth/check-username?username=${encodeURIComponent(username)}`,
    { method: "GET" },
  );
}

export function fetchCurrentUser(token: string) {
  return request<{ message: string; user_id: number; email: string }>("/auth/me", {
    method: "GET",
    token,
  });
}

// ── Resume ───────────────────────────────────────────────────────
/**
 * NOTE: parameter order changed from original — token first, file second.
 * Update call sites: uploadResume(token, file)  →  uploadResume(file, token)
 * Original had uploadResume(file, token) but Scenes.tsx calls uploadResume(token, file).
 * Keeping (token, file) to match Scenes.tsx usage.
 */
export function uploadResume(token: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return request<{
    message: string;
    resume_id: number;
    chunks_created: number;
    preview: string;
  }>("/resume/upload", { method: "POST", token, body: formData });
}

// ── Mock interview (REST) ────────────────────────────────────────
export function startMockInterview(token: string) {
  return request<{
    session_id: string;
    question: string;
    turns_completed: number;
    max_turns: number;
  }>("/mock-interview/start", { method: "POST", token });
}

export function submitMockInterviewAnswer(token: string, sessionId: string, answer: string) {
  return request<{
    session_id: string;
    question: string;
    answer: string;
    score: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
    ideal_answer: string;
    next_question?: string | null;
    turns_completed: number;
    max_turns: number;
    completed: boolean;
  }>(`/mock-interview/${sessionId}/answer`, {
    method: "POST",
    token,
    body: JSON.stringify({ answer }),
  });
}

export function fetchMockInterviewSession(token: string, sessionId: string) {
  return request<{
    session_id: string;
    question: string | null;
    turns_completed: number;
    max_turns: number;
    completed: boolean;
    history: Array<Record<string, unknown>>;
  }>(`/mock-interview/${sessionId}`, { method: "GET", token });
}

// ── WebSocket ────────────────────────────────────────────────────
export function createInterviewSocketUrl(token: string) {
  const wsBase = API_BASE_URL.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
  return `${wsBase}/ws/interview?token=${encodeURIComponent(token)}`;
}

// ── Sessions / Chat history ──────────────────────────────────────
export function fetchSessions(token: string) {
  return request<SessionListResponse>("/sessions/", {
    method: "GET",
    token,
  });
}

export function fetchSessionById(token: string, sessionId: number | string) {
  return request<SessionDetailResponse>(`/sessions/${sessionId}`, {
    method: "GET",
    token,
  });
}
