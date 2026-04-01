import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, AlertCircle } from 'lucide-react'
import { format, isPast, isToday, isTomorrow, differenceInDays } from 'date-fns'
import type { Task } from '../types'
import { Avatar } from './Avatar'

interface TaskCardProps {
  task: Task
  onClick: () => void
}

const PRIORITY_BAR: Record<string, string> = {
  high:   '#F43F5E',
  normal: '#F59E0B',
  low:    '#2D2D45',
}

function DueDateBadge({ date }: { date: string }) {
  const d = new Date(date + 'T00:00:00')
  const past  = isPast(d) && !isToday(d)
  const today = isToday(d)
  const soon  = !past && !today && (isTomorrow(d) || differenceInDays(d, new Date()) <= 3)

  let label = format(d, 'MMM d')
  if (today)           label = 'Today'
  else if (isTomorrow(d)) label = 'Tomorrow'

  const style = past
    ? { color: '#F43F5E', background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)' }
    : today
    ? { color: '#F59E0B', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }
    : soon
    ? { color: '#FBB040', background: 'rgba(251,176,64,0.08)', border: '1px solid rgba(251,176,64,0.15)' }
    : { color: '#4E4E65', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }

  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium" style={style}>
      {past && <AlertCircle className="w-2.5 h-2.5" />}
      <Calendar className="w-2.5 h-2.5" />
      {label}
    </span>
  )
}

export function TaskCard({ task, onClick }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, active } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: active?.id === task.id ? 0.35 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="glass-card cursor-pointer group select-none overflow-hidden"
    >
      {/* Priority accent strip — left edge */}
      <div
        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full transition-all duration-200 group-hover:opacity-100"
        style={{ backgroundColor: PRIORITY_BAR[task.priority], opacity: task.priority === 'low' ? 0 : 0.7 }}
      />

      <div className="px-3.5 py-3 relative">
        {/* Title */}
        <p className="text-[13px] font-semibold text-text-primary leading-snug line-clamp-2 mb-0.5 group-hover:text-white transition-colors pr-1">
          {task.title}
        </p>

        {/* Description */}
        {task.description && (
          <p className="text-[12px] text-text-muted line-clamp-1 mb-2 leading-relaxed">
            {task.description}
          </p>
        )}

        {/* Labels */}
        {task.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2 mb-2.5">
            {task.labels.map(label => (
              <span
                key={label.id}
                className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold tracking-tight"
                style={{ backgroundColor: label.color + '1A', color: label.color }}
              >
                {label.name}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        {(task.due_date || task.assignees.length > 0) && (
          <div className="flex items-center justify-between mt-2.5 pt-2.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div>{task.due_date && <DueDateBadge date={task.due_date} />}</div>
            {task.assignees.length > 0 && (
              <div className="flex -space-x-1.5">
                {task.assignees.slice(0, 3).map(m => (
                  <Avatar key={m.id} name={m.name} color={m.color} size="sm" />
                ))}
                {task.assignees.length > 3 && (
                  <div className="w-5 h-5 rounded-full bg-bg-hover ring-2 ring-bg-base flex items-center justify-center text-[8px] text-text-muted font-bold">
                    +{task.assignees.length - 3}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function TaskCardOverlay({ task }: { task: Task }) {
  return (
    <div
      className="overflow-hidden px-3.5 py-3 rotate-[1.5deg] scale-[1.04] cursor-grabbing"
      style={{
        background: 'rgba(23,23,42,0.95)',
        border: '1px solid rgba(99,102,241,0.3)',
        borderRadius: '10px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.7), 0 0 24px rgba(99,102,241,0.15)',
      }}
    >
      <div
        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full"
        style={{ backgroundColor: PRIORITY_BAR[task.priority] }}
      />
      <p className="text-[13px] font-semibold text-text-primary line-clamp-2">{task.title}</p>
    </div>
  )
}
