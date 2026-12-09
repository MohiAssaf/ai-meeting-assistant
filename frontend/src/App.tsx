import { useState } from 'react'
import { analyzeTranscript } from './api/analysis'
import type { AnalysisResponse } from './api/analysis'
import { transcribeAudio } from './api/audio'
import type { TranscriptionResponse } from './api/audio'
import { formatTask } from './utils/format'
import AudioUpload from './components/AudioUpload'
import ItemList from './components/ItemList'
import ProcessingStatus from './components/ProcessingStatus'
import ResultSection from './components/ResultSection'
import Transcript from './components/Transcript'
import './App.css'

// The lifecycle of one request: transcription, then analysis of the transcript.
type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: T }
  | { status: 'error'; message: string }

const IDLE = { status: 'idle' } as const

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback
}

// What the analysis sections show when there is no analysis result.
function getAnalysisPlaceholder(
  transcript: TranscriptionResponse | null,
  analysis: RequestState<AnalysisResponse>,
): string | undefined {
  if (transcript && transcript.text.trim() === '') {
    return 'Nothing to analyze — the transcript is empty.'
  }
  if (analysis.status === 'loading') return 'Analyzing the transcript…'
  if (analysis.status === 'error') return 'The analysis did not complete. You can retry it above.'
  return undefined
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [transcription, setTranscription] = useState<RequestState<TranscriptionResponse>>(IDLE)
  const [analysis, setAnalysis] = useState<RequestState<AnalysisResponse>>(IDLE)

  const stage =
    transcription.status === 'loading'
      ? 'transcribing'
      : analysis.status === 'loading'
        ? 'analyzing'
        : null
  const isBusy = stage !== null

  const transcript = transcription.status === 'success' ? transcription.result : null
  const analysisResult = analysis.status === 'success' ? analysis.result : null
  const analysisPlaceholder = getAnalysisPlaceholder(transcript, analysis)

  function handleFileChange(file: File | null) {
    setSelectedFile(file)
    // Previous results and errors belong to the previous recording.
    setTranscription(IDLE)
    setAnalysis(IDLE)
  }

  async function runAnalysis(text: string) {
    setAnalysis({ status: 'loading' })
    try {
      const result = await analyzeTranscript(text)
      setAnalysis({ status: 'success', result })
    } catch (err) {
      setAnalysis({ status: 'error', message: getErrorMessage(err, 'Analysis failed.') })
    }
  }

  async function handleProcess() {
    if (!selectedFile || isBusy) return

    setAnalysis(IDLE)
    setTranscription({ status: 'loading' })

    let result: TranscriptionResponse
    try {
      result = await transcribeAudio(selectedFile)
    } catch (err) {
      setTranscription({ status: 'error', message: getErrorMessage(err, 'Transcription failed.') })
      return
    }
    setTranscription({ status: 'success', result })

    // The backend rejects empty transcripts, so there is nothing to analyze.
    if (result.text.trim() === '') return

    await runAnalysis(result.text)
  }

  function handleRetryAnalysis() {
    if (!transcript || isBusy) return
    // Reuses the existing transcript; the recording is not transcribed again.
    void runAnalysis(transcript.text)
  }

  return (
    <div className="page">
      <header className="header">
        <h1>AI Audio Transcription &amp; Summarization</h1>
        <p className="lead">
          Upload a lecture, meeting, interview, or voice note to get a transcript, a concise
          summary, the key topics, and any tasks that were mentioned.
        </p>
      </header>

      <main>
        <section aria-labelledby="upload-heading">
          <h2 id="upload-heading">Recording</h2>
          <AudioUpload file={selectedFile} onFileChange={handleFileChange} disabled={isBusy} />

          <div className="process">
            <button
              type="button"
              className="button primary"
              onClick={handleProcess}
              disabled={!selectedFile || isBusy}
              aria-describedby="process-hint"
            >
              {stage === 'transcribing'
                ? 'Transcribing…'
                : stage === 'analyzing'
                  ? 'Analyzing…'
                  : 'Transcribe & analyze'}
            </button>
            <p id="process-hint" className="muted">
              Speech is transcribed locally with Whisper, then analyzed by a local language model.
              Longer recordings can take a few minutes.
            </p>
          </div>

          <ProcessingStatus
            stage={stage}
            transcriptionError={transcription.status === 'error' ? transcription.message : null}
            analysisError={analysis.status === 'error' ? analysis.message : null}
            onRetryAnalysis={handleRetryAnalysis}
          />
        </section>

        <section aria-labelledby="results-heading">
          <h2 id="results-heading">Results</h2>
          <div className="results-grid">
            <ResultSection
              title="Transcript"
              wide
              placeholder={stage === 'transcribing' ? 'Transcribing the recording…' : undefined}
            >
              {transcript && <Transcript transcript={transcript} />}
            </ResultSection>

            <ResultSection title="Summary" wide placeholder={analysisPlaceholder}>
              {analysisResult &&
                (analysisResult.summary.trim() !== '' ? (
                  <p className="summary-text">{analysisResult.summary}</p>
                ) : (
                  <p className="muted">No summary was returned.</p>
                ))}
            </ResultSection>

            <ResultSection title="Topics" placeholder={analysisPlaceholder}>
              {analysisResult && (
                <ItemList items={analysisResult.topics} emptyMessage="No topics identified." />
              )}
            </ResultSection>

            <ResultSection title="Decisions" placeholder={analysisPlaceholder}>
              {analysisResult && (
                <ItemList items={analysisResult.decisions} emptyMessage="No decisions identified." />
              )}
            </ResultSection>

            <ResultSection title="Tasks" placeholder={analysisPlaceholder}>
              {analysisResult && (
                <ItemList items={analysisResult.tasks.map(formatTask)} emptyMessage="No tasks identified." />
              )}
            </ResultSection>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
