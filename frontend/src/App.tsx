import { useState } from 'react'
import { transcribeAudio } from './api/audio'
import type { TranscriptionResponse } from './api/audio'
import AudioUpload from './components/AudioUpload'
import ProcessingStatus from './components/ProcessingStatus'
import ResultSection from './components/ResultSection'
import Transcript from './components/Transcript'
import './App.css'

// Sections without a backend implementation yet; they stay empty.
const PENDING_SECTIONS = ['Summary', 'Topics', 'Decisions', 'Action items']

// The lifecycle of one transcription request.
type TranscriptionState =
  | { status: 'idle' }
  | { status: 'transcribing' }
  | { status: 'success'; result: TranscriptionResponse }
  | { status: 'error'; message: string }

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [transcription, setTranscription] = useState<TranscriptionState>({ status: 'idle' })

  const isTranscribing = transcription.status === 'transcribing'
  const transcript = transcription.status === 'success' ? transcription.result : null
  const error = transcription.status === 'error' ? transcription.message : null

  function handleFileChange(file: File | null) {
    setSelectedFile(file)
    // A previous transcript or error belongs to the previous file.
    setTranscription({ status: 'idle' })
  }

  async function handleTranscribe() {
    if (!selectedFile || isTranscribing) return

    setTranscription({ status: 'transcribing' })
    try {
      const result = await transcribeAudio(selectedFile)
      setTranscription({ status: 'success', result })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transcription failed.'
      setTranscription({ status: 'error', message })
    }
  }

  return (
    <div className="page">
      <header className="header">
        <h1>AI Meeting Assistant</h1>
        <p className="lead">
          Upload a short meeting recording to get a transcript, a summary, key topics, decisions,
          and action items.
        </p>
      </header>

      <main>
        <section aria-labelledby="upload-heading">
          <h2 id="upload-heading">Recording</h2>
          <AudioUpload
            file={selectedFile}
            onFileChange={handleFileChange}
            disabled={isTranscribing}
          />

          <div className="process">
            <button
              type="button"
              className="button primary"
              onClick={handleTranscribe}
              disabled={!selectedFile || isTranscribing}
              aria-describedby="process-hint"
            >
              {isTranscribing ? 'Transcribing…' : 'Transcribe recording'}
            </button>
            <p id="process-hint" className="muted">
              Whisper runs locally on the CPU, so longer recordings can take a few minutes.
            </p>
          </div>

          <ProcessingStatus isProcessing={isTranscribing} error={error} />
        </section>

        <section aria-labelledby="results-heading">
          <h2 id="results-heading">Results</h2>
          <div className="results-grid">
            <ResultSection title="Transcript">
              {transcript && <Transcript transcript={transcript} />}
            </ResultSection>
            {PENDING_SECTIONS.map((title) => (
              <ResultSection key={title} title={title} />
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
