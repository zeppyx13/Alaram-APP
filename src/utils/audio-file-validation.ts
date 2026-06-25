// Frontend validation for custom alarm sound uploads. The backend remains the
// source of truth; this only gives the user fast, clear feedback.

export const ALLOWED_CUSTOM_SOUND_EXTENSIONS = ['mp3', 'wav'] as const;

export const ALLOWED_CUSTOM_SOUND_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
];

export const MAX_CUSTOM_SOUND_SIZE_BYTES = 10 * 1024 * 1024;

export const INVALID_SOUND_MESSAGE =
  'Format tidak didukung. Gunakan file .mp3 atau .wav maksimal 10 MB.';

function getExtension(name?: string | null): string | null {
  if (!name) return null;
  const match = /\.([a-z0-9]+)$/i.exec(name.trim());
  return match ? match[1].toLowerCase() : null;
}

export function mimeFromExtension(name?: string | null): string {
  const ext = getExtension(name);
  if (ext === 'wav') return 'audio/wav';
  return 'audio/mpeg';
}

type CandidateFile = {
  uri?: string | null;
  name?: string | null;
  mimeType?: string | null;
  size?: number | null;
};

// Validate before uploading. Extension is required; mime/size are checked only
// when the picker provides them (some Android pickers omit one or both).
export function validateCustomSoundFile(file: CandidateFile): {
  valid: boolean;
  message?: string;
} {
  if (!file?.uri) return { valid: false, message: INVALID_SOUND_MESSAGE };

  const ext = getExtension(file.name);
  if (!ext || !ALLOWED_CUSTOM_SOUND_EXTENSIONS.includes(ext as 'mp3' | 'wav')) {
    return { valid: false, message: INVALID_SOUND_MESSAGE };
  }

  if (file.mimeType && !ALLOWED_CUSTOM_SOUND_MIME_TYPES.includes(file.mimeType.toLowerCase())) {
    return { valid: false, message: INVALID_SOUND_MESSAGE };
  }

  if (typeof file.size === 'number' && file.size > MAX_CUSTOM_SOUND_SIZE_BYTES) {
    return { valid: false, message: INVALID_SOUND_MESSAGE };
  }

  return { valid: true };
}
