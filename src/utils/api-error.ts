import { isAxiosError } from 'axios';

export function getApiErrorMessage(error: unknown, fallback = 'Terjadi kesalahan'): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (error.code === 'ECONNABORTED') return 'Koneksi ke server timeout';
    if (error.message === 'Network Error') return 'Koneksi ke server gagal';
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// Detect insufficient Wake Token balance across code or message shapes.
export function isInsufficientWakeTokensError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const data = error.response?.data as
    | { code?: string; error?: string; message?: string }
    | undefined;
  const code = `${data?.code ?? ''} ${data?.error ?? ''}`.toLowerCase();
  if (code.includes('insufficient_wake_tokens') || code.includes('insufficient')) {
    return true;
  }
  const message = (data?.message ?? '').toLowerCase();
  return message.includes('not enough') || message.includes('insufficient');
}

// Detect "email not verified" login failures across the shapes the backend
// might use: error code field, or a message containing "verif".
export function isEmailNotVerifiedError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const data = error.response?.data as
    | { code?: string; error?: string; message?: string }
    | undefined;
  const code = `${data?.code ?? ''} ${data?.error ?? ''}`.toLowerCase();
  if (code.includes('email_not_verified') || code.includes('not_verified')) {
    return true;
  }
  const message = (data?.message ?? '').toLowerCase();
  return message.includes('verif');
}
