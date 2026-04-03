import { useState } from 'react'
import {
  DndContext, DragEndEvent, DragStartEvent, DragOverlay,
  PointerSensor, useSensor, useSensors,
  pointerWithin, rectIntersection, getFirstCollision,
  type CollisionDetection,
} from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'
import { useBoard } from '../context/BoardContext'
import { Column } from './Column'
import { TaskCardOverlay } from './TaskCard'
import { TaskModal } from './TaskModal'
import { CreateTaskModal } from './CreateTaskModal'
import { TeamSidebar } from './TeamSidebar'
import { Header } from './Header'
import type { Task, Status, Column as ColumnType } from '../types'
import { AlertCircle, Loader2, Plus, X, Check, GripVertical } from 'lucide-react'

const COLUMN_COLORS = ['#6366F1','#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#06B6D4','#84CC16','#F97316']

function AddColumnButton() {
  const { createColumn } = useBoard()
  const [open, setOpen]   = useState(false)
  const [name, setName]   = useState('')
  const [color, setColor] = useState(COLUMN_COLORS[0])

  const handleAdd = () => {
    if (!name.trim()) return
    createColumn(name.trim(), color)
    setName('')
    setColor(COLUMN_COLORS[0])
    setOpen(false)
  }

  if (!open) {
    return (
      <div className="flex items-start pt-0.5">
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[13px] font-semibold transition-all duration-150 whitespace-nowrap"
          style={{
            background: 'var(--c-item-bg)',
            border: '1.5px dashed var(--c-border-default)',
            color: 'var(--c-text-muted)',
          }}
          onMouseEnter={e => {
            const b = e.currentTarget
            b.style.borderColor = 'rgba(59,130,246,0.45)'
            b.style.color = 'var(--c-text-secondary)'
            b.style.background = 'var(--c-item-hover-bg)'
          }}
          onMouseLeave={e => {
            const b = e.currentTarget
            b.style.borderColor = 'var(--c-border-default)'
            b.style.color = 'var(--c-text-muted)'
            b.style.background = 'var(--c-item-bg)'
          }}
        >
          <Plus className="w-4 h-4" />
          Add column
        </button>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col w-[240px] min-w-[240px] rounded-2xl p-4 gap-3 animate-scale-in"
      style={{
        background: 'var(--c-card-bg)',
        border: '1px solid var(--c-card-border)',
        boxShadow: 'var(--c-card-shadow)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-text-primary">New Column</span>
        <button onClick={() => setOpen(false)} className="btn-ghost p-1">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <input
        autoFocus
        className="input-base text-[13px]"
        placeholder="Column name…"
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') handleAdd(); if (e.key === 'Escape') setOpen(false) }}
      />

      <div>
        <p className="section-label mb-2">Color</p>
        <div className="flex flex-wrap gap-1.5">
          {COLUMN_COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="w-5 h-5 rounded-full transition-transform hover:scale-110 flex-shrink-0 flex items-center justify-center"
              style={{
                backgroundColor: c,
                boxShadow: color === c ? `0 0 0 2px var(--c-bg-base), 0 0 0 3.5px ${c}` : 'none',
              }}
            >
              {color === c && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <button onClick={() => setOpen(false)} className="btn-ghost text-[12px] flex-1 justify-center">Cancel</button>
        <button onClick={handleAdd} disabled={!name.trim()} className="btn-primary text-[12px] flex-1 justify-center">Add</button>
      </div>
    </div>
  )
}

function ColumnDragOverlay({ column }: { column: ColumnType }) {
  return (
    <div
      className="flex items-center gap-2 px-4 py-3 rounded-2xl cursor-grabbing rotate-[1.5deg] scale-[1.02]"
      style={{
        background: `linear-gradient(135deg, ${column.color}22, var(--c-card-bg))`,
        border: `1.5px solid ${column.color}50`,
        boxShadow: `0 20px 60px rgba(0,0,0,0.5), 0 0 30px ${column.color}20`,
        width: 280,
      }}
    >
      <GripVertical className="w-3.5 h-3.5" style={{ color: 'var(--c-text-muted)' }} />
      <div
        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: column.color, boxShadow: `0 0 8px ${column.color}80` }}
      />
      <span className="text-[13px] font-bold text-text-primary">{column.title}</span>
    </div>
  )
}

export function Board() {
  const { filteredTasks, columns, moveTask, reorderTasks, reorderColumns, loading, error } = useBoard()
  const [activeTask,     setActiveTask]     = useState<Task | null>(null)
  const [activeColumn,   setActiveColumn]   = useState<ColumnType | null>(null)
  const [selectedTask,   setSelectedTask]   = useState<Task | null>(null)
  const [createStatus,   setCreateStatus]   = useState<Status | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const collisionDetection: CollisionDetection = (args) => {
    // Column dragging: use rect intersection so columns swap cleanly
    if (activeColumn) {
      return rectIntersection(args)
    }

    const pointerHits = pointerWithin(args)

    // Task dragging: prefer card hits for same-column sorting
    const taskHit = pointerHits.find(c => !columns.some(col => col.id === c.id))
    if (taskHit) return [taskHit]

    const columnHit = pointerHits.find(c => columns.some(col => col.id === c.id))
    if (columnHit) return [columnHit]

    return getFirstCollision(rectIntersection(args)) ? rectIntersection(args) : []
  }

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'column') {
      const col = columns.find(c => c.id === event.active.id)
      if (col) setActiveColumn(col)
      return
    }
    const task = filteredTasks.find(t => t.id === event.active.id)
    if (task) setActiveTask(task)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (activeColumn) {
      setActiveColumn(null)
      if (over && active.id !== over.id) {
        reorderColumns(active.id as string, over.id as string)
      }
      return
    }

    setActiveTask(null)
    if (!over || active.id === over.id) return

    const taskId     = active.id as string
    const overId     = over.id  as string
    const sourceTask = filteredTasks.find(t => t.id === taskId)

    const targetColumn = columns.find(c => c.id === overId)
    if (targetColumn) {
      await moveTask(taskId, targetColumn.id)
      return
    }

    const overTask = filteredTasks.find(t => t.id === overId)
    if (!overTask || !sourceTask) return

    if (sourceTask.status !== overTask.status) {
      await moveTask(taskId, overTask.status)
    } else {
      await reorderTasks(taskId, overId, sourceTask.status)
    }
  }

  const handleDragCancel = () => {
    setActiveTask(null)
    setActiveColumn(null)
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(37,99,235,0.1)' }}>
            <Loader2 className="w-5 h-5 animate-spin text-accent" />
          </div>
          <p className="text-[13px] font-medium text-text-muted">Loading your board…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center max-w-xs">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(244,63,94,0.1)' }}>
            <AlertCircle className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h3 className="text-[15px] font-bold text-text-primary mb-1">Failed to load board</h3>
            <p className="text-[13px] text-text-muted leading-relaxed">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div
          className="w-[184px] min-w-[184px] p-4 overflow-y-auto flex-shrink-0"
          style={{
            borderRight: '1px solid rgba(37,99,235,0.1)',
            background:  'var(--c-sidebar-bg)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <TeamSidebar />
        </div>

        {/* Board canvas */}
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
            <div className="flex-1 overflow-x-auto overflow-y-hidden">
              <div className="flex gap-4 h-full px-6 py-5 min-w-max items-start">
                {columns.map(column => (
                  <Column
                    key={column.id}
                    column={column}
                    tasks={filteredTasks.filter(t => t.status === column.id)}
                    onTaskClick={task => setSelectedTask(task)}
                    onAddTask={status => setCreateStatus(status)}
                  />
                ))}
                <AddColumnButton />
              </div>
            </div>
          </SortableContext>

          <DragOverlay dropAnimation={{ duration: 160, easing: 'cubic-bezier(0.16,1,0.3,1)' }}>
            {activeTask   && <TaskCardOverlay task={activeTask} />}
            {activeColumn && <ColumnDragOverlay column={activeColumn} />}
          </DragOverlay>
        </DndContext>
      </div>

      {selectedTask && <TaskModal task={selectedTask} onClose={() => setSelectedTask(null)} />}
      {createStatus  && <CreateTaskModal defaultStatus={createStatus} onClose={() => setCreateStatus(null)} />}
    </div>
  )
}
