"use client";
import type { ApiErrorBody, AuthResponse, UserDTO } from "@/contracts";
import { APP_HEADER } from "@/contracts";
import { APP_NAME } from "./app-name";

/** Browser-side API client. Access token lives in memory; refresh token is an httpOnly cookie. */
let accessToken: string | null = null;
let refreshing: Promise<AuthResponse | null> | null = null;
const listeners = new Set<(r: AuthResponse | null) => void>();

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
  /** Field errors from Zod validation, if any. */
  get fieldErrors(): Record<string, string[]> {
    const d = this.details as { fieldErrors?: Record<string, string[]> } | undefined;
    return d?.fieldErrors ?? {};
  }
}

export function setSession(r: AuthResponse | null) {
  accessToken = r?.accessToken ?? null;
  listeners.forEach((l) => l(r));
}
/** After a profile change: same session, updated user (name, phone, email) everywhere it's shown. */
export function updateSessionUser(user: UserDTO) {
  if (accessToken) setSession({ accessToken, user });
}

/** /auth routes that need a session (the rest answer 401 for bad credentials, so they must not refresh and retry). */
const SIGNED_IN_AUTH_ROUTES = new Set(["/auth/password/change", "/auth/me", "/auth/email/change", "/auth/consents", "/auth/me/close", "/auth/me/export"]);

export function onSession(l: (r: AuthResponse | null) => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

async function raw(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set(APP_HEADER, APP_NAME);
  if (init.body && !(init.body instanceof Blob) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  return fetch(`/api${path}`, { ...init, headers, credentials: "same-origin" });
}

/** Exchanges the refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= (async () => {
    try {
      const res = await raw("/auth/refresh", { method: "POST" });
      const body = res.ok ? ((await res.json()) as AuthResponse) : null;
      setSession(body);
      return body;
    } catch {
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const req = { ...rest, body: json !== undefined ? JSON.stringify(json) : rest.body };
  let res = await raw(path, req);
  // Access token expired (or not loaded yet): refresh once and retry.
  // Sign-in routes answer 401 for bad credentials; only the signed-in /auth routes refresh and retry.
  if (res.status === 401 && (!path.startsWith("/auth/") || SIGNED_IN_AUTH_ROUTES.has(path))) {
    if (await refreshSession()) res = await raw(path, req);
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = (body as ApiErrorBody).error ?? { code: "HTTP_" + res.status, message: res.statusText };
    throw new ApiError(res.status, e.code, e.message, e.details);
  }
  return body as T;
}

/** Phase 5: a file the API streams (PDF, CSV), with the same refresh-once retry as api(). */
export async function apiFile(path: string): Promise<Response> {
  let res = await raw(path);
  if (res.status === 401 && (await refreshSession())) res = await raw(path);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const e = (body as ApiErrorBody).error ?? { code: "HTTP_" + res.status, message: res.statusText };
    throw new ApiError(res.status, e.code, e.message, e.details);
  }
  return res;
}

export async function login(email: string, password: string) {
  const r = await api<AuthResponse>("/auth/login", { method: "POST", json: { email, password } });
  setSession(r);
  return r;
}

export async function register(input: Record<string, unknown>) {
  const r = await api<AuthResponse>("/auth/register", { method: "POST", json: input });
  setSession(r);
  return r;
}

export async function logout() {
  await api("/auth/logout", { method: "POST" }).catch(() => undefined);
  setSession(null);
}
