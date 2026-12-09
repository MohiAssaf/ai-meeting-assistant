import { requestJson } from './client'

const TRANSCRIBE_URL = '/api/transcribe'

export interface TranscriptionResponse {
  text: string
  language: string
  duration_seconds: number
}

// The backend detects the language. Can take minutes on CPU.
export function transcribeAudio(file: File): Promise<TranscriptionResponse> {
  const formData = new FormData()
  formData.append('file', file)

  return requestJson<TranscriptionResponse>(
    TRANSCRIBE_URL,
    { method: 'POST', body: formData },
    describeTranscriptionError,
  )
}

function describeTranscriptionError(status: number, detail: string | null): string {
  if (detail) return detail

  switch (status) {
    case 400:
      return 'The recording could not be processed.'
    case 413:
      return 'The file is too large.'
    case 415:
      return 'Unsupported audio format.'
    case 422:
      return 'The server could not read the transcription request.'
    default:
      return status >= 500
        ? `Transcription failed on the server (HTTP ${status}). Please try again or use a different recording.`
        : `Transcription failed (HTTP ${status}).`
  }
}
