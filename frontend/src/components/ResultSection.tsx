import type { ReactNode } from 'react'

interface ResultSectionProps {
  title: string
  // Section content; when omitted, an empty-state message is shown.
  children?: ReactNode
}

function ResultSection({ title, children }: ResultSectionProps) {
  return (
    <section className="card result-section">
      <h3>{title}</h3>
      {children ?? <p className="muted">Results will appear here after processing.</p>}
    </section>
  )
}

export default ResultSection
