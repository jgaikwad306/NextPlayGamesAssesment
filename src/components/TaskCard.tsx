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

const PRIORITY_COLOR: Record<string, string> = {
  high:   '#F43F5E',
  normal: '#F59E0B',
  low:    'transparent',
}

function DueDateBadge({ date }: { date: string }) {
  const d     = new Date(date + 'T00:00:00')
  const past  = isPast(d) && !isToday(d)
  const today = isToday(d)
  const soon  = !past && !today && (isTomorrow(d) || differenceInDays(d, new Date()) <= 3)

  let label = format(d, 'MMM d')
  if (today)              label = 'Today'
  else if (isTomorrow(d)) label = 'Tomorrow'

  const color = past ? '#F43F5E' : today ? '#F59E0B' : soon ? '#FBB040' : '#4E4E65'

  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color }}>
      {past ? <AlertCircle className="w-2.5 h-2.5" /> : <Calendar className="w-2.5 h-2.5" />}
      {label}
    </span>
  )
}

export function TaskCard({ task, onClick }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, active } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: active?.id === task.id ? 0.25 : 1,
  }

  const pColor = PRIORITY_COLOR[task.priority]
  const hasFooter = !!(task.due_date || task.assignees.length)

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="glass-card cursor-pointer group select-none overflow-hidden"
    >
      {/* Shimmer sweep on hover */}
      <div
        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ zIndex: 0 }}
      >
        <div
          className="absolute inset-y-0 w-1/3"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(37,99,235,0.07), transparent)',
            animation: 'shimmer 1.6s ease-in-out infinite',
          }}
        />
      </div>

      {/* Priority strip — left edge */}
      {pColor !== 'transparent' && (
        <div
          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full"
          style={{
            background: `linear-gradient(to bottom, ${pColor}, ${pColor}70)`,
            boxShadow: `2px 0 8px ${pColor}60`,
          }}
        />
      )}

      <div className="px-4 py-3.5 relative z-10">
        {/* Title */}
        <p className="text-[13px] font-semibold text-text-primary leading-snug line-clamp-2 transition-colors duration-100">
          {task.title}
        </p>

        {/* Description */}
        {task.description && (
          <p className="text-[12px] text-text-muted line-clamp-1 mt-1.5 leading-relaxed">
            {task.description}
          </p>
        )}

        {/* Labels */}
        {task.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2.5">
            {task.labels.map(label => (
              <span
                key={label.id}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold tracking-tight"
                style={{
                  background: label.color + '18',
                  color:      label.color,
                  border:    `1px solid ${label.color}30`,
                }}
              >
                <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: label.color }} />
                {label.name}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        {hasFooter && (
          <div
            className="flex items-center justify-between mt-3 pt-2.5"
            style={{ borderTop: '1px solid rgba(37,99,235,0.12)' }}
          >
            <div>{task.due_date && <DueDateBadge date={task.due_date} />}</div>

            {task.assignees.length > 0 && (
              <div className="flex -space-x-1.5">
                {task.assignees.slice(0, 3).map(m => (
                  <Avatar key={m.id} name={m.name} color={m.color} size="sm" />
                ))}
                {task.assignees.length > 3 && (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ring-2 ring-bg-base flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.08)', color: '#8A8AA8' }}
                  >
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
  const pColor = PRIORITY_COLOR[task.priority]
  return (
    <div
      className="overflow-hidden rounded-[12px] rotate-[1.5deg] scale-[1.03] cursor-grabbing relative"
      style={{
        background:   'var(--c-bg-card)',
        border:       '1px solid rgba(37,99,235,0.45)',
        borderRadius: '12px',
        boxShadow:    '0 28px 72px rgba(0,0,0,0.3), 0 0 36px rgba(37,99,235,0.2)',
      }}
    >
      {pColor !== 'transparent' && (
        <div
          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full"
          style={{ backgroundColor: pColor }}
        />
      )}
      <div className="px-4 py-3.5">
        <p className="text-[13px] font-semibold text-text-primary line-clamp-2">{task.title}</p>
      </div>
    </div>
  )
}
