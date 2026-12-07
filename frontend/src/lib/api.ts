/// <reference types="vite/client" />
const DEFAULT_API_BASE_URL = "https://alibi-3d7e9.containers.snapdeploy.app";

const rawApiUrl =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
  DEFAULT_API_BASE_URL;

export const API_BASE_URL = rawApiUrl.replace(/\/+$/, "");

function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string
  ) {
    super(message ?? code);
  }
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    csrfToken?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.csrfToken) {
    headers["x-csrf-token"] = options.csrfToken;
  }

  const res = await fetch(resolveApiUrl(path), {
    method: options.method ?? "GET",
    headers,
    credentials: "include",
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code ?? "REQUEST_FAILED",
      data?.error?.message
    );
  }
  return data as T;
}
