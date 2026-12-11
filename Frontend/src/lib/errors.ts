import type { AxiosError } from 'axios';

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (typeof error === 'string') return error;
  const ax = error as AxiosError<{ message?: string | string[] }>;
  const msg = ax.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string') return msg;
  // Axios "Network Error" = no HTTP response (API down, restarting, wrong URL, or CORS)
  if (
    ax.code === 'ERR_NETWORK' ||
    ax.message === 'Network Error' ||
    (!ax.response && ax.request)
  ) {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';
    return `Cannot reach API at ${apiUrl}. Check that the backend is running.`;
  }
  if (ax.message) return ax.message;
  return fallback;
}