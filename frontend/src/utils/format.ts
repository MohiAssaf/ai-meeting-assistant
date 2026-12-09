// Display formatting helpers.
import type { Task } from '../api/analysis'

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// 65.4 -> "1:05", 3725 -> "1:02:05"
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '—'
  const rounded = Math.round(totalSeconds)
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.floor((rounded % 3600) / 60)
  const seconds = String(rounded % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}

// "bg" -> "Bulgarian (bg)", using the browser's built-in language names.
// Falls back to the raw code if the browser doesn't recognise it.
export function formatLanguage(code: string): string {
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(code)
    if (name && name !== code) return `${name} (${code})`
  } catch {
    // Invalid language code; show it as-is.
  }
  return code
}

// {description: "Prepare slides", owner: "Yoni", deadline: "December 7"}
//   -> "Prepare slides — Yoni · by December 7"
export function formatTask(task: Task): string {
  let text = task.description
  if (task.owner) text += ` — ${task.owner}`
  if (task.deadline) text += ` · by ${task.deadline}`
  return text
}
