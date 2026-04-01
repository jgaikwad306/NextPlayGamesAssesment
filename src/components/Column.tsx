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
    <div className="flex flex-col w-72 min-w-72 h-full">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: column.color }} />
          <h3 className="text-sm font-semibold text-text-primary">{column.title}</h3>
          <span
            className="badge text-[11px] font-medium"
            style={{ backgroundColor: column.accentColor, color: column.color }}
          >
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(column.id)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted
                     hover:bg-white/8 hover:text-text-secondary transition-all duration-150"
          title="Add task"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Top accent line */}
      <div className="h-0.5 rounded-full mb-3 opacity-60" style={{ backgroundColor: column.color }} />

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 flex flex-col gap-2.5 rounded-xl p-2 min-h-[120px] transition-colors duration-150
          ${isOver ? 'bg-white/4 ring-1 ring-white/10' : 'bg-transparent'}`}
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>

        {/* Empty state */}
        {tasks.length === 0 && (
          <button
            onClick={() => onAddTask(column.id)}
            className="flex flex-col items-center justify-center gap-2 py-8 rounded-xl border border-dashed
                       border-border-subtle text-text-muted hover:border-border-default hover:text-text-secondary
                       hover:bg-white/3 transition-all duration-200 group"
          >
            <Plus
              className="w-5 h-5 group-hover:scale-110 transition-transform"
              style={{ color: column.color, opacity: 0.6 }}
            />
            <span className="text-xs">Add task</span>
          </button>
        )}

        {/* Add task button at bottom (when tasks exist) */}
        {tasks.length > 0 && (
          <button
            onClick={() => onAddTask(column.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-text-muted
                       hover:bg-white/5 hover:text-text-secondary transition-all duration-150 mt-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add task
          </button>
        )}
      </div>
    </div>
  )
}
