import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus, Trash2, GripVertical } from 'lucide-react'
import type { Column as ColumnType, Task } from '../types'
import { TaskCard } from './TaskCard'
import { useBoard } from '../context/BoardContext'

const LOCKED_IDS = new Set(['todo', 'in_progress', 'in_review', 'done'])

interface ColumnProps {
  column: ColumnType
  tasks: Task[]
  onTaskClick: (task: Task) => void
  onAddTask: (status: ColumnType['id']) => void
}

export function Column({ column, tasks, onTaskClick, onAddTask }: ColumnProps) {
  const { deleteColumn } = useBoard()
  const isCustom  = !LOCKED_IDS.has(column.id)
  const canDelete = isCustom && tasks.length === 0

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isOver,
    isDragging,
  } = useSortable({ id: column.id, data: { type: 'column' } })

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col w-[280px] min-w-[280px] h-full column-glass"
      style={{
        transform:  CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
        background: `linear-gradient(170deg, ${column.color}0D 0%, var(--c-card-bg) 35%, transparent 100%)`,
        border: `1px solid ${column.color}20`,
        boxShadow: `0 0 40px ${column.color}06, inset 0 1px 0 rgba(255,255,255,0.04)`,
      }}
    >
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-1.5 min-w-0">
          {/* Drag handle */}
          <div
            {...listeners}
            {...attributes}
            className="cursor-grab active:cursor-grabbing flex-shrink-0 rounded p-0.5 transition-colors duration-100"
            style={{ color: 'var(--c-text-muted)', touchAction: 'none' }}
            onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.color = 'var(--c-text-secondary)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.color = 'var(--c-text-muted)' }}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          <div
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{
              backgroundColor: column.color,
              boxShadow: `0 0 0 3px ${column.color}20, 0 0 12px ${column.color}60`,
            }}
          />
          <h3 className="text-[13px] font-bold text-text-primary tracking-tight truncate">{column.title}</h3>
          {tasks.length > 0 && (
            <span
              className="text-[11px] font-bold tabular-nums min-w-[20px] text-center px-1.5 py-0.5 rounded-md flex-shrink-0"
              style={{
                background: column.color + '22',
                color: column.color,
                border: `1px solid ${column.color}30`,
              }}
            >
              {tasks.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {canDelete && (
            <button
              onClick={() => deleteColumn(column.id)}
              className="w-6 h-6 rounded-md flex items-center justify-center transition-all duration-150"
              style={{ background: 'transparent', color: 'var(--c-text-muted)' }}
              onMouseEnter={e => {
                const b = e.currentTarget as HTMLButtonElement
                b.style.background = 'rgba(244,63,94,0.12)'
                b.style.color = '#F87171'
              }}
              onMouseLeave={e => {
                const b = e.currentTarget as HTMLButtonElement
                b.style.background = 'transparent'
                b.style.color = 'var(--c-text-muted)'
              }}
              title="Delete column"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={() => onAddTask(column.id)}
            className="w-6 h-6 rounded-md flex items-center justify-center transition-all duration-150"
            style={{ background: 'transparent', color: 'var(--c-text-muted)' }}
            onMouseEnter={e => {
              const b = e.currentTarget as HTMLButtonElement
              b.style.background = column.color + '20'
              b.style.color = column.color
            }}
            onMouseLeave={e => {
              const b = e.currentTarget as HTMLButtonElement
              b.style.background = 'transparent'
              b.style.color = 'var(--c-text-muted)'
            }}
            title="Add task"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Accent line */}
      <div
        className="h-px mb-3.5 mx-1"
        style={{ background: `linear-gradient(to right, ${column.color}80, ${column.color}20, transparent)` }}
      />

      {/* Drop zone */}
      <div
        className="flex-1 flex flex-col gap-2 min-h-[100px] overflow-y-auto rounded-xl p-1 transition-all duration-200"
        style={{
          background: isOver
            ? `linear-gradient(to bottom, ${column.color}12, ${column.color}06)`
            : 'transparent',
          boxShadow: isOver ? `inset 0 0 0 2px ${column.color}40` : 'none',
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
            className="flex flex-col items-center justify-center gap-2.5 py-10 rounded-xl
                       transition-all duration-200 group w-full"
            style={{ border: `1.5px dashed var(--c-border-subtle)` }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = column.color + '40' }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--c-border-subtle)' }}
          >
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center
                         group-hover:scale-105 transition-transform duration-200"
              style={{ background: column.color + '15' }}
            >
              <Plus className="w-4 h-4" style={{ color: column.color }} />
            </div>
            <span className="text-[12px] font-medium text-text-muted group-hover:text-text-secondary transition-colors">
              New task
            </span>
          </button>
        )}

        {/* Add at bottom when tasks exist */}
        {tasks.length > 0 && (
          <button
            onClick={() => onAddTask(column.id)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-medium text-text-muted
                       hover:text-text-secondary transition-all duration-150 mt-0.5"
            style={{ background: 'transparent' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-bg)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add task
          </button>
        )}
      </div>
    </div>
  )
}
