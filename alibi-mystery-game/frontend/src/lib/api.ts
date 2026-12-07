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

  const res = await fetch(path, {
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
