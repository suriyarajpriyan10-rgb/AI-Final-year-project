export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const makeFetch = () =>
    fetch(url, {
      ...options,
      headers,
    });

  let response = await makeFetch();

  // Retry once if the reverse proxy reports a brief cold-start / restart (502/503/504)
  if ([502, 503, 504].includes(response.status)) {
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    response = await makeFetch();
  }

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    let message =
      response.status === 502 || response.status === 503 || response.status === 504
        ? 'The server is temporarily restarting or unavailable. Please try again in a few seconds.'
        : `Request failed (${response.status})`;
    if (contentType.includes('application/json')) {
      try {
        const errData = (await response.json()) as { error?: string };
        if (errData?.error) message = errData.error;
      } catch {
        // leave default
      }
    }
    throw new ApiError(message, response.status);
  }

  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

export function buildQueryString(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'All') {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}
