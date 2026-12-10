import { useState } from 'react'
import { analyzeTranscript } from './api/analysis'
import type { AnalysisResponse } from './api/analysis'
import { transcribeAudio } from './api/audio'
import type { TranscriptionResponse } from './api/audio'
import AudioUpload from './components/AudioUpload'
import EmptyResults from './components/EmptyResults'
import Icon from './components/Icon'
import ItemList from './components/ItemList'
import ProcessingStatus from './components/ProcessingStatus'
import ResultSection from './components/ResultSection'
import StepIndicator from './components/StepIndicator'
import type { Step, StepState } from './components/StepIndicator'
import TaskList from './components/TaskList'
import Transcript from './components/Transcript'
import './App.css'

type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: T }
  | { status: 'error'; message: string }

const IDLE = { status: 'idle' } as const

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback
}

function getAnalysisPlaceholder(
  transcript: TranscriptionResponse | null,
  analysis: RequestState<AnalysisResponse>,
): string | undefined {
  if (transcript && transcript.text.trim() === '') {
    return 'Nothing to analyze — the transcript is empty.'
  }
  if (analysis.status === 'loading') return 'Analyzing the transcript…'
  if (analysis.status === 'error') return 'The analysis did not complete. You can retry it on the left.'
  return undefined
}

function getStepState(request: RequestState<unknown>): StepState {
  switch (request.status) {
    case 'loading':
      return 'active'
    case 'success':
      return 'done'
    case 'error':
      return 'error'
    default:
      return 'pending'
  }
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

  const showResults = transcription.status === 'loading' || transcript !== null
  const analysisLoading = isBusy

  const steps: Step[] = [
    {
      title: 'Upload',
      detail: selectedFile ? selectedFile.name : 'MP3, WAV or M4A',
      icon: 'upload',
      state: selectedFile ? 'done' : 'active',
    },
    {
      title: 'Transcribe',
      detail: 'Whisper · speech to text',
      icon: 'waveform',
      state: getStepState(transcription),
      timed: true,
    },
    {
      title: 'Analyze',
      detail: 'Local LLM · summary, tasks, decisions',
      icon: 'sparkles',
      state: getStepState(analysis),
      timed: true,
    },
  ]

  function handleFileChange(file: File | null) {
    setSelectedFile(file)
    // New file: clear old results.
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

    if (result.text.trim() === '') return

    await runAnalysis(result.text)
  }

  function handleRetryAnalysis() {
    if (!transcript || isBusy) return
    // Reuses the transcript; no new transcription.
    void runAnalysis(transcript.text)
  }

  return (
    <div className="page">
      <div className="layout">
        <aside className="sidebar">
          <header className="brand">
            <span className="brand-logo">
              <Icon name="waveform" size={22} />
            </span>
            <div>
              <h1>AI Meeting Assistant</h1>
              <p className="muted">Transcribe meetings and get the summary, tasks and decisions.</p>
            </div>
          </header>

          <section aria-labelledby="upload-heading">
            <h2 id="upload-heading">Recording</h2>
            <AudioUpload file={selectedFile} onFileChange={handleFileChange} disabled={isBusy} />

            <button
              type="button"
              className="button primary process-button"
              onClick={handleProcess}
              disabled={!selectedFile || isBusy}
            >
              {isBusy ? <span className="spinner" /> : <Icon name="sparkles" />}
              {stage === 'transcribing'
                ? 'Transcribing…'
                : stage === 'analyzing'
                  ? 'Analyzing…'
                  : 'Transcribe & analyze'}
            </button>

            <ProcessingStatus
              stage={stage}
              transcriptionError={transcription.status === 'error' ? transcription.message : null}
              analysisError={analysis.status === 'error' ? analysis.message : null}
              onRetryAnalysis={handleRetryAnalysis}
            />
          </section>

          <section aria-labelledby="progress-heading">
            <h2 id="progress-heading">Progress</h2>
            <div className="card steps-card">
              <StepIndicator steps={steps} />
            </div>
          </section>

          <p className="privacy-note">
            <Icon name="lock" size={15} />
            Runs locally: the audio never leaves this computer. Longer recordings can take a few
            minutes.
          </p>
        </aside>

        <main className="results" aria-labelledby="results-heading">
          <h2 id="results-heading">Results</h2>

          {showResults ? (
            <div className="results-grid">
              <ResultSection
                title="Summary"
                icon="sparkles"
                wide
                loading={analysisLoading}
                placeholder={analysisPlaceholder}
              >
                {analysisResult &&
                  (analysisResult.summary.trim() !== '' ? (
                    <p className="summary-text">{analysisResult.summary}</p>
                  ) : (
                    <p className="muted">No summary was returned.</p>
                  ))}
              </ResultSection>

              <ResultSection
                title="Tasks"
                icon="checkSquare"
                count={analysisResult?.tasks.length}
                wide
                loading={analysisLoading}
                placeholder={analysisPlaceholder}
                delay={60}
              >
                {analysisResult && <TaskList tasks={analysisResult.tasks} />}
              </ResultSection>

              <ResultSection
                title="Decisions"
                icon="flag"
                count={analysisResult?.decisions.length}
                loading={analysisLoading}
                placeholder={analysisPlaceholder}
                delay={120}
              >
                {analysisResult && (
                  <ItemList
                    items={analysisResult.decisions}
                    emptyMessage="No decisions identified."
                    variant="check"
                  />
                )}
              </ResultSection>

              <ResultSection
                title="Topics"
                icon="hash"
                count={analysisResult?.topics.length}
                loading={analysisLoading}
                placeholder={analysisPlaceholder}
                delay={180}
              >
                {analysisResult && (
                  <ItemList
                    items={analysisResult.topics}
                    emptyMessage="No topics identified."
                    variant="chips"
                  />
                )}
              </ResultSection>

              <ResultSection
                title="Transcript"
                icon="fileText"
                wide
                loading={transcription.status === 'loading'}
                delay={240}
              >
                {transcript && <Transcript transcript={transcript} />}
              </ResultSection>
            </div>
          ) : (
            <EmptyResults />
          )}
        </main>
      </div>
    </div>
  )
}

export default App
