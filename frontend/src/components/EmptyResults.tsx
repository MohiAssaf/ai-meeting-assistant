import Icon from './Icon'
import type { IconName } from './Icon'

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'sparkles', title: 'Summary', text: 'A short overview of the meeting.' },
  { icon: 'checkSquare', title: 'Tasks', text: 'Who does what, and by when.' },
  { icon: 'flag', title: 'Decisions', text: 'What the participants agreed on.' },
  { icon: 'hash', title: 'Topics', text: 'The main subjects discussed.' },
]

function EmptyResults() {
  return (
    <div className="card empty-results">
      <span className="empty-icon">
        <Icon name="waveform" size={28} />
      </span>
      <h3>Your meeting notes will appear here</h3>
      <p className="muted">
        Upload a recording and press <strong>Transcribe &amp; analyze</strong>.
      </p>

      <ul className="feature-grid">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="feature">
            <span className="feature-icon">
              <Icon name={feature.icon} />
            </span>
            <div>
              <p className="feature-title">{feature.title}</p>
              <p className="muted">{feature.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default EmptyResults
