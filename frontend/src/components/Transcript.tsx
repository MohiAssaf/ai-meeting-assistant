import type { TranscriptionResponse } from '../api/audio'
import { formatDuration, formatLanguage } from '../utils/format'

interface TranscriptProps {
  transcript: TranscriptionResponse
}

function Transcript({ transcript }: TranscriptProps) {
  const hasText = transcript.text.trim() !== ''

  return (
    <div>
      <dl className="details">
        <div>
          <dt>Language</dt>
          <dd>{formatLanguage(transcript.language)}</dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{formatDuration(transcript.duration_seconds)}</dd>
        </div>
      </dl>

      {hasText ? (
        <p className="transcript-text">{transcript.text}</p>
      ) : (
        <p className="muted">The transcription returned no text for this recording.</p>
      )}
    </div>
  )
}

export default Transcript
