import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, MessageSquare, AlertCircle } from 'lucide-react'
import { format, isPast, isToday, isTomorrow, differenceInDays } from 'date-fns'
import type { Task } from '../types'
import { PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface TaskCardProps {
  task: Task
  onClick: () => void
  isDragging?: boolean
}

function DueDateBadge({ date }: { date: string }) {
  const d = new Date(date)
  const past = isPast(d) && !isToday(d)
  const today = isToday(d)
  const soon = isTomorrow(d) || (!past && !today && differenceInDays(d, new Date()) <= 3)

  let label = format(d, 'MMM d')
  if (today) label = 'Today'
  else if (isTomorrow(d)) label = 'Tomorrow'

  const colorClass = past
    ? 'text-red-400 bg-red-500/10 border-red-500/20'
    : today
    ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    : soon
    ? 'text-amber-300/80 bg-amber-500/8 border-amber-500/15'
    : 'text-text-muted bg-white/5 border-border-subtle'

  return (
    <span className={`badge border ${colorClass} gap-1`}>
      {past && <AlertCircle className="w-2.5 h-2.5" />}
      <Calendar className="w-2.5 h-2.5" />
      {label}
    </span>
  )
}

export function TaskCard({ task, onClick, isDragging }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, active } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: active?.id === task.id ? 0.4 : 1,
  }

  const priority = PRIORITY_CONFIG[task.priority]

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`card card-hover cursor-pointer p-3.5 group select-none
        ${isDragging ? 'shadow-card-hover scale-[1.02] rotate-1 opacity-90' : ''}`}
    >
      {/* Priority indicator + title */}
      <div className="flex items-start gap-2.5 mb-2.5">
        <div
          className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
          style={{ backgroundColor: priority.color }}
          title={`Priority: ${priority.label}`}
        />
        <p className="text-sm font-medium text-text-primary leading-snug line-clamp-2 group-hover:text-white transition-colors">
          {task.title}
        </p>
      </div>

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-text-muted mb-2.5 line-clamp-1 pl-4.5">
          {task.description}
        </p>
      )}

      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2.5 pl-4">
          {task.labels.map(label => (
            <span
              key={label.id}
              className="badge text-[10px]"
              style={{ backgroundColor: label.color + '22', color: label.color, border: `1px solid ${label.color}33` }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      {/* Footer: due date + assignees */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {task.due_date && <DueDateBadge date={task.due_date} />}
        </div>

        <div className="flex items-center gap-2">
          {/* Assignee avatars */}
          {task.assignees.length > 0 && (
            <div className="flex -space-x-1">
              {task.assignees.slice(0, 3).map(m => (
                <Avatar key={m.id} name={m.name} color={m.color} size="sm" />
              ))}
              {task.assignees.length > 3 && (
                <div className="w-5 h-5 rounded-full bg-bg-hover border-2 border-bg-primary flex items-center justify-center text-[8px] text-text-muted">
                  +{task.assignees.length - 3}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Overlay card shown while dragging
export function TaskCardOverlay({ task }: { task: Task }) {
  return (
    <div className="card p-3.5 shadow-card-hover rotate-2 scale-105 cursor-grabbing">
      <div className="flex items-start gap-2.5">
        <div
          className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
          style={{ backgroundColor: PRIORITY_CONFIG[task.priority].color }}
        />
        <p className="text-sm font-medium text-text-primary leading-snug line-clamp-2">
          {task.title}
        </p>
      </div>
    </div>
  )
}
