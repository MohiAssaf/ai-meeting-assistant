import type { Task } from '../api/analysis'
import Icon from './Icon'

interface TaskListProps {
  tasks: Task[]
}

function TaskList({ tasks }: TaskListProps) {
  const visibleTasks = tasks.filter((task) => task.description.trim() !== '')

  if (visibleTasks.length === 0) {
    return <p className="muted">No tasks identified.</p>
  }

  return (
    <ul className="task-list">
      {visibleTasks.map((task, index) => (
        // Tasks never reorder, so the index is a safe key.
        <li key={index} className="task" style={{ animationDelay: `${index * 60}ms` }}>
          <span className="task-check" aria-hidden="true" />
          <div className="task-body">
            <p className="task-text">{task.description}</p>
            <div className="task-meta">
              <span className={`chip${task.owner ? ' chip-owner' : ' chip-muted'}`}>
                <Icon name="user" size={14} />
                {task.owner ?? 'Unassigned'}
              </span>
              {task.deadline && (
                <span className="chip">
                  <Icon name="calendar" size={14} />
                  {task.deadline}
                </span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default TaskList
