export type UserRole = "user" | "admin";

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  job_title?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  is_verified: number | boolean;
  is_active: number | boolean;
}

export interface SecurityQuestionInput {
  question_key: string;
  question_text: string;
  answer: string;
}

export interface AuthChallengeResponse {
  token?: string;
  user?: AuthUser;
  requires_otp?: boolean;
  requires_security_question?: boolean;
  purpose?: "signup" | "login" | "password_reset";
  email?: string;
  question_key?: string;
  question_text?: string;
  expires_in_seconds?: number;
  dev_otp?: string;
  message?: string;
}

export type SystemSettingsMap = Record<string, string>;

export interface AdminManagedUser {
  id: number;
  full_name: string;
  email: string;
  job_title?: string | null;
  role: UserRole;
  is_verified: number | boolean;
  is_active: number | boolean;
  created_at?: string;
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "https://teamstask-backend.onrender.com/api/v1"
).replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "teamsync_auth_token";

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

async function authRequest<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed (${res.status})`);
  }
  return (payload?.data ?? payload) as T;
}

export function registerAccount(input: {
  full_name: string;
  email: string;
  password: string;
  job_title?: string;
  security_question: SecurityQuestionInput;
}) {
  return authRequest<AuthChallengeResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function loginAccount(input: { email: string; password: string }) {
  return authRequest<AuthChallengeResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyLoginSecurityAnswer(input: { email: string; answer: string }) {
  return authRequest<AuthChallengeResponse>("/auth/verify-security-question", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyOtpCode(input: {
  email: string;
  code: string;
  purpose: "signup" | "login" | "password_reset";
}) {
  return authRequest<{ token: string; user: AuthUser }>("/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function resendOtpCode(input: { email: string; purpose: "signup" | "login" | "password_reset" }) {
  return authRequest<AuthChallengeResponse>("/auth/send-otp", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function fetchCurrentUser(token: string) {
  return authRequest<{ user: AuthUser }>("/auth/me", { method: "GET" }, token);
}

export function logoutAccount(token?: string | null) {
  if (!token) return Promise.resolve();
  return authRequest("/auth/logout", { method: "POST" }, token).catch(() => {});
}

export function getOAuthAuthorizeUrl(provider: "google" | "github"): string {
  return `${API_BASE_URL}/auth/${provider}`;
}

export function fetchAdminSettings(token: string) {
  return authRequest<{ settings: SystemSettingsMap }>("/admin/settings", { method: "GET" }, token);
}

export function updateAdminSettings(token: string, settings: SystemSettingsMap) {
  return authRequest<{ settings: SystemSettingsMap }>(
    "/admin/settings",
    { method: "PATCH", body: JSON.stringify({ settings }) },
    token
  );
}

export function fetchAdminUsers(token: string) {
  return authRequest<{ users: AdminManagedUser[] }>("/admin/users", { method: "GET" }, token);
}

export function updateAdminUserAccess(
  token: string,
  userId: number,
  updates: { role?: UserRole; is_active?: boolean }
) {
  return authRequest<{ user: AdminManagedUser }>(
    `/admin/users/${userId}`,
    { method: "PATCH", body: JSON.stringify(updates) },
    token
  );
}
