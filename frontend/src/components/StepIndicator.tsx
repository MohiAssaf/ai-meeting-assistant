import { useEffect, useState } from 'react'
import Icon from './Icon'
import type { IconName } from './Icon'
import { formatDuration } from '../utils/format'

export type StepState = 'pending' | 'active' | 'done' | 'error'

export interface Step {
  title: string
  detail: string
  icon: IconName
  state: StepState
  // Shows a spinner and a timer while active.
  timed?: boolean
}

interface StepIndicatorProps {
  steps: Step[]
}

// Mounted fresh for each step, so it starts at 0:00.
function ElapsedTime() {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(id)
  }, [])

  return <span className="elapsed">{formatDuration(seconds)}</span>
}

function StepMarker({ step }: { step: Step }) {
  if (step.state === 'done') return <Icon name="check" size={16} />
  if (step.state === 'error') return <Icon name="alert" size={16} />
  if (step.state === 'active' && step.timed) return <span className="spinner" />
  return <Icon name={step.icon} size={16} />
}

function StepIndicator({ steps }: StepIndicatorProps) {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title} className={`step is-${step.state}`}>
          <span className="step-marker">
            <StepMarker step={step} />
          </span>
          <div className="step-text">
            <p className="step-title">
              {step.title}
              {step.state === 'active' && step.timed && <ElapsedTime />}
            </p>
            <p className="step-detail" title={step.detail}>
              {step.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default StepIndicator
