const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

export function getBackendOrigin(): string {
  return API_URL.replace(/\/api\/?$/, '');
}

export function toAbsoluteAudioUrl(fileUrl?: string | null): string | null {
  if (!fileUrl) return null;
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl;
  const origin = getBackendOrigin();
  if (!origin) return fileUrl;
  return `${origin}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
}
