// Shared fetch helper: turns every failure into an Error with a readable message.

export const UNREACHABLE_MESSAGE =
  'Could not reach the server. Make sure the backend is running and try again.'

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
    // Network failure: no response at all.
    throw new Error(UNREACHABLE_MESSAGE)
  }

  if (!response.ok) {
    const detail = await readDetail(response)
    // No detail means the Vite proxy answered: the backend is not running.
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

// FastAPI errors look like { "detail": "..." }. Only text details are shown.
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
    // Not JSON.
  }
  return null
}
