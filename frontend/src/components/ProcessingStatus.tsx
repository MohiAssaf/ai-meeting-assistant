const STAGE_MESSAGES = {
  transcribing: 'Step 1 of 2 — Transcribing the recording… This may take a while for longer files.',
  analyzing: 'Step 2 of 2 — Analyzing the transcript for a summary, topics, and tasks…',
}

interface ProcessingStatusProps {
  stage: keyof typeof STAGE_MESSAGES | null
  transcriptionError: string | null
  analysisError: string | null
  onRetryAnalysis: () => void
}

function ProcessingStatus({
  stage,
  transcriptionError,
  analysisError,
  onRetryAnalysis,
}: ProcessingStatusProps) {
  return (
    <div className="processing-status">
      {/* Kept mounted so screen readers announce changes to its content. */}
      <div aria-live="polite">{stage && <p className="muted">{STAGE_MESSAGES[stage]}</p>}</div>

      {transcriptionError && (
        <p className="error" role="alert">
          {transcriptionError}
        </p>
      )}

      {analysisError && (
        <div className="error" role="alert">
          <p>
            <strong>Analysis failed.</strong> The transcript is still available below.{' '}
            {analysisError}
          </p>
          <div className="error-actions">
            <button type="button" className="button secondary" onClick={onRetryAnalysis}>
              Retry analysis
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ProcessingStatus
