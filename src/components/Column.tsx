import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Column as ColumnType, Task } from '../types'
import { TaskCard } from './TaskCard'

interface ColumnProps {
  column: ColumnType
  tasks: Task[]
  onTaskClick: (task: Task) => void
  onAddTask: (status: ColumnType['id']) => void
}

export function Column({ column, tasks, onTaskClick, onAddTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <div className="flex flex-col w-[272px] min-w-[272px] h-full">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-0.5">
        <div className="flex items-center gap-2">
          {/* Status dot */}
          <div
            className="w-2 h-2 rounded-full ring-2 flex-shrink-0"
            style={{ backgroundColor: column.color, boxShadow: `0 0 8px ${column.color}55` }}
          />
          <h3 className="text-[13px] font-bold text-text-primary tracking-tight">{column.title}</h3>
          {/* Task count */}
          <span
            className="text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md"
            style={{ backgroundColor: column.color + '18', color: column.color }}
          >
            {tasks.length}
          </span>
        </div>

        <button
          onClick={() => onAddTask(column.id)}
          className="w-6 h-6 rounded-md flex items-center justify-center text-text-muted
                     hover:bg-white/[0.07] hover:text-text-secondary transition-all duration-150"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Thin accent line */}
      <div
        className="h-px mb-3 rounded-full"
        style={{ background: `linear-gradient(to right, ${column.color}60, transparent)` }}
      />

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className="flex-1 flex flex-col gap-2 rounded-xl p-1.5 min-h-[80px] overflow-y-auto transition-all duration-150"
        style={{
          background: isOver ? 'rgba(99,102,241,0.04)' : 'transparent',
          boxShadow: isOver ? 'inset 0 0 0 1px rgba(99,102,241,0.15)' : 'none',
          borderRadius: '10px',
        }}
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>

        {/* Empty state */}
        {tasks.length === 0 && (
          <button
            onClick={() => onAddTask(column.id)}
            className="flex flex-col items-center justify-center gap-2 py-10 rounded-xl
                       transition-all duration-200 group"
            style={{
              border: `1px dashed rgba(255,255,255,0.07)`,
            }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = column.color + '40')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
              style={{ backgroundColor: column.color + '18' }}
            >
              <Plus className="w-3.5 h-3.5" style={{ color: column.color }} />
            </div>
            <span className="text-[12px] text-text-muted group-hover:text-text-secondary transition-colors">New task</span>
          </button>
        )}

        {/* Add at bottom when tasks exist */}
        {tasks.length > 0 && (
          <button
            onClick={() => onAddTask(column.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] text-text-muted
                       hover:bg-white/[0.04] hover:text-text-secondary transition-all duration-150 mt-0.5"
          >
            <Plus className="w-3 h-3" />
            Add task
          </button>
        )}
      </div>
    </div>
  )
}
