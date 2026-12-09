import { useEffect, useRef, useState } from 'react'

interface AudioPreviewProps {
  file: File
}

// Plays the selected file. Give it a `key` per file to reset its state.
function AudioPreview({ file }: AudioPreviewProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [previewFailed, setPreviewFailed] = useState(false)

  // Temporary URL for the file, freed when the file changes.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const url = URL.createObjectURL(file)
    audio.src = url
    return () => {
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
    }
  }, [file])

  return (
    <div className="preview">
      <audio
        ref={audioRef}
        controls
        preload="metadata"
        onError={() => setPreviewFailed(true)}
        hidden={previewFailed}
        aria-label={`Preview of ${file.name}`}
      />
      {previewFailed && (
        <p className="notice">
          Your browser can’t preview this audio format, but the file is still selected and can be
          processed.
        </p>
      )}
    </div>
  )
}

export default AudioPreview
