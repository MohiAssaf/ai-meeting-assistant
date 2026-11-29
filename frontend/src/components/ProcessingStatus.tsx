interface ProcessingStatusProps {
  isProcessing: boolean
  error: string | null
}

function ProcessingStatus({ isProcessing, error }: ProcessingStatusProps) {
  return (
    <div className="processing-status">
      {/* Kept mounted so screen readers announce changes to its content. */}
      <div aria-live="polite">
        {isProcessing && (
          <p className="muted">Transcribing recording… This may take a while for longer files.</p>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default ProcessingStatus
