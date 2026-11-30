// Shared request handling for the backend API. Endpoint modules (audio.ts,
// analysis.ts) build their requests and describe their own errors; this module
// turns every failure into an Error with a user-facing message.

export const UNREACHABLE_MESSAGE =
  'Could not reach the server. Make sure the backend is running and try again.'

// Builds a user-facing message from an HTTP status and FastAPI's `detail`, if any.
export type DescribeError = (status: number, detail: string | null) => string

export async function requestJson<T>(
  url: string,
  init: RequestInit,
  describeError: DescribeError,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    // fetch only rejects when no HTTP response was received (network failure).
    throw new Error(UNREACHABLE_MESSAGE)
  }

  if (!response.ok) {
    const detail = await readDetail(response)
    // A gateway error without a FastAPI `detail` comes from the Vite dev proxy,
    // which answers 502 when the backend is not running. Gateway errors that
    // the backend itself raises (e.g. LLM unavailable) always include `detail`.
    if (detail === null && [502, 503, 504].includes(response.status)) {
      throw new Error(UNREACHABLE_MESSAGE)
    }
    throw new Error(describeError(response.status, detail))
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new Error('The server returned an unexpected response.')
  }
}

// FastAPI errors look like { "detail": "..." }. For 422 validation errors
// `detail` is a list of objects, which is not suitable to show to users.
async function readDetail(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'detail' in body &&
      typeof body.detail === 'string'
    ) {
      return body.detail
    }
  } catch {
    // Body was not JSON; the caller falls back to a status-based message.
  }
  return null
}
