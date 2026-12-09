// Backend transcript analysis endpoint (summary, topics, tasks via a local LLM).

import { requestJson } from './client'

const ANALYZE_URL = '/api/analyze'

export interface Task {
  description: string
  owner: string | null
  deadline: string | null
}

export interface AnalysisResponse {
  summary: string
  topics: string[]
  decisions: string[]
  tasks: Task[]
}

export function analyzeTranscript(transcript: string): Promise<AnalysisResponse> {
  return requestJson<AnalysisResponse>(
    ANALYZE_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript }),
    },
    describeAnalysisError,
  )
}

function describeAnalysisError(status: number, detail: string | null): string {
  switch (status) {
    case 503:
      return 'The language model service (Ollama) is unavailable. Make sure Ollama is running, then retry the analysis.'
    case 504:
      return 'The language model took too long to respond. Retry the analysis, or try a shorter recording.'
    case 502: {
      // The backend uses 502 both for LLM errors and for invalid LLM output.
      const reason = detail ? ` (${detail.replace(/\.$/, '')})` : ''
      return `The language model returned an error or an invalid response${reason}. Retry the analysis; if it keeps failing, check that the Ollama model is installed.`
    }
    case 422:
      return 'The transcript could not be analyzed.'
    default:
      return (
        detail ??
        (status >= 500
          ? `Analysis failed on the server (HTTP ${status}). Please retry the analysis.`
          : `Analysis failed (HTTP ${status}).`)
      )
  }
}
