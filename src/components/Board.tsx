import { useState } from 'react'
import { isDemoMode } from '../lib/supabase'
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useBoard } from '../context/BoardContext'
import { Column } from './Column'
import { TaskCard, TaskCardOverlay } from './TaskCard'
import { TaskModal } from './TaskModal'
import { CreateTaskModal } from './CreateTaskModal'
import { TeamSidebar } from './TeamSidebar'
import { Header } from './Header'
import type { Task, Status } from '../types'
import { COLUMNS } from '../types'
import { AlertCircle, Loader2 } from 'lucide-react'

export function Board() {
  const { filteredTasks, moveTask, loading, error } = useBoard()
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [createStatus, setCreateStatus] = useState<Status | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const task = filteredTasks.find(t => t.id === event.active.id)
    if (task) setActiveTask(task)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null)
    const { active, over } = event
    if (!over) return

    const taskId = active.id as string
    const overId = over.id as string

    // Determine target column
    const targetColumn = COLUMNS.find(c => c.id === overId)
    if (targetColumn) {
      await moveTask(taskId, targetColumn.id)
      return
    }

    // Dropped over another task — figure out which column
    const overTask = filteredTasks.find(t => t.id === overId)
    if (overTask) {
      const sourceTask = filteredTasks.find(t => t.id === taskId)
      if (sourceTask && sourceTask.status !== overTask.status) {
        await moveTask(taskId, overTask.status)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-text-muted">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-sm">Loading your board...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center max-w-sm">
          <AlertCircle className="w-10 h-10 text-red-400" />
          <h3 className="font-semibold text-text-primary">Something went wrong</h3>
          <p className="text-sm text-text-muted">{error}</p>
          <p className="text-xs text-text-muted">Make sure your Supabase credentials are correct in your .env file.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {isDemoMode && (
        <div className="flex-shrink-0 bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-center text-xs text-amber-400">
          Demo mode — data saved locally in your browser. Add your Supabase keys to <code className="font-mono bg-amber-500/10 px-1 rounded">.env</code> to enable persistence.
        </div>
      )}
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <div className="w-52 min-w-52 border-r border-border-subtle p-4 overflow-y-auto bg-bg-surface/50">
          <TeamSidebar />
        </div>

        {/* Board */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
            <div className="flex gap-5 h-full px-6 py-5 min-w-max">
              {COLUMNS.map(column => {
                const columnTasks = filteredTasks.filter(t => t.status === column.id)
                return (
                  <Column
                    key={column.id}
                    column={column}
                    tasks={columnTasks}
                    onTaskClick={task => setSelectedTask(task)}
                    onAddTask={status => setCreateStatus(status)}
                  />
                )
              })}
            </div>
          </div>

          <DragOverlay>
            {activeTask && <TaskCardOverlay task={activeTask} />}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Task detail modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {/* Create task modal */}
      {createStatus && (
        <CreateTaskModal
          defaultStatus={createStatus}
          onClose={() => setCreateStatus(null)}
        />
      )}
    </div>
  )
}
