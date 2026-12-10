import { useState } from 'react'
import type { TranscriptionResponse } from '../api/audio'
import { formatDuration, formatLanguage } from '../utils/format'
import Icon from './Icon'

// Longer transcripts start collapsed.
const PREVIEW_LENGTH = 600

interface TranscriptProps {
  transcript: TranscriptionResponse
}

function Transcript({ transcript }: TranscriptProps) {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  const text = transcript.text.trim()
  const isLong = text.length > PREVIEW_LENGTH

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard not available: nothing to do.
    }
  }

  return (
    <div>
      <div className="transcript-bar">
        <dl className="details">
          <div>
            <dt>
              <Icon name="globe" size={14} /> Language
            </dt>
            <dd>{formatLanguage(transcript.language)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="clock" size={14} /> Duration
            </dt>
            <dd>{formatDuration(transcript.duration_seconds)}</dd>
          </div>
        </dl>

        {text !== '' && (
          <button type="button" className="button ghost small" onClick={handleCopy}>
            <Icon name={copied ? 'check' : 'copy'} size={15} />
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {text !== '' ? (
        <>
          <p
            id="transcript-text"
            className={`transcript-text${isLong && !expanded ? ' is-collapsed' : ''}`}
          >
            {transcript.text}
          </p>
          {isLong && (
            <button
              type="button"
              className={`button ghost small toggle${expanded ? ' is-open' : ''}`}
              aria-expanded={expanded}
              aria-controls="transcript-text"
              onClick={() => setExpanded((value) => !value)}
            >
              <Icon name="chevronDown" size={15} />
              {expanded ? 'Show less' : 'Show full transcript'}
            </button>
          )}
        </>
      ) : (
        <p className="muted">The transcription returned no text for this recording.</p>
      )}
    </div>
  )
}

export default Transcript
