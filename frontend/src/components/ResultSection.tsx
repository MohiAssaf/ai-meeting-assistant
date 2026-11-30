import type { ReactNode } from 'react'

const DEFAULT_PLACEHOLDER = 'Results will appear here after processing.'

interface ResultSectionProps {
  title: string
  // Span the full width of the results grid.
  wide?: boolean
  // Shown when there is no content, e.g. while processing.
  placeholder?: string
  children?: ReactNode
}

function ResultSection({
  title,
  wide = false,
  placeholder = DEFAULT_PLACEHOLDER,
  children,
}: ResultSectionProps) {
  return (
    <section className={`card result-section${wide ? ' wide' : ''}`}>
      <h3>{title}</h3>
      {children ?? <p className="muted">{placeholder}</p>}
    </section>
  )
}

export default ResultSection
