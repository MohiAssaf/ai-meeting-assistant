// Upload rules. Keep in sync with the backend limits.

import { formatFileSize } from './format'

const ALLOWED_EXTENSIONS = ['.mp3', '.wav', '.m4a']

export const SUPPORTED_FORMATS_LABEL = 'MP3, WAV, or M4A'

export const MAX_FILE_SIZE_MB = 20
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

// Filters the file picker only; dropped files are checked by validateAudioFile.
export const ACCEPTED_FILE_TYPES =
  '.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a'

export function getFileExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot).toLowerCase()
}

// Returns an error message, or null if the file is OK.
export function validateAudioFile(file: File): string | null {
  if (!ALLOWED_EXTENSIONS.includes(getFileExtension(file.name))) {
    return `Unsupported file type. Please choose an ${SUPPORTED_FORMATS_LABEL} file.`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is ${formatFileSize(file.size)} — the limit is ${MAX_FILE_SIZE_MB} MB.`
  }
  if (file.size === 0) {
    return 'The selected file is empty.'
  }
  return null
}
