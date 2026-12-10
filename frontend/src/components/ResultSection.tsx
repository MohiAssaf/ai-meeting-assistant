import type { ReactNode } from 'react'
import Icon from './Icon'
import type { IconName } from './Icon'

const DEFAULT_PLACEHOLDER = 'Results will appear here after processing.'

interface ResultSectionProps {
  title: string
  icon: IconName
  count?: number
  wide?: boolean
  loading?: boolean
  placeholder?: string
  // Fade-in delay in ms.
  delay?: number
  children?: ReactNode
}

function Skeleton() {
  return (
    <div className="skeleton" aria-hidden="true">
      <span style={{ width: '92%' }} />
      <span style={{ width: '78%' }} />
      <span style={{ width: '60%' }} />
    </div>
  )
}

function ResultSection({
  title,
  icon,
  count,
  wide = false,
  loading = false,
  placeholder = DEFAULT_PLACEHOLDER,
  delay = 0,
  children,
}: ResultSectionProps) {
  return (
    <section
      className={`card result-section${wide ? ' wide' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
      aria-busy={loading}
    >
      <header className="result-header">
        <span className="result-icon">
          <Icon name={icon} />
        </span>
        <h3>{title}</h3>
        {count !== undefined && <span className="count">{count}</span>}
      </header>

      {loading ? <Skeleton /> : (children ?? <p className="muted">{placeholder}</p>)}
    </section>
  )
}

export default ResultSection
