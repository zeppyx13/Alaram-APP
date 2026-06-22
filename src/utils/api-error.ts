import { isAxiosError } from 'axios';

/** Extract a clean, user-readable message from an Axios/unknown error. */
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
