import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import { useBoard } from '../context/BoardContext'
import { Column } from './Column'
import { TaskCardOverlay } from './TaskCard'
import { TaskModal } from './TaskModal'
import { CreateTaskModal } from './CreateTaskModal'
import { TeamSidebar } from './TeamSidebar'
import { Header } from './Header'
import type { Task, Status } from '../types'
import { COLUMNS } from '../types'
import { AlertCircle, Loader2 } from 'lucide-react'

export function Board() {
  const { filteredTasks, moveTask, loading, error } = useBoard()
  const [activeTask, setActiveTask]     = useState<Task | null>(null)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [createStatus, setCreateStatus] = useState<Status | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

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
    const targetColumn = COLUMNS.find(c => c.id === overId)
    if (targetColumn) { await moveTask(taskId, targetColumn.id); return }
    const overTask = filteredTasks.find(t => t.id === overId)
    if (overTask) {
      const sourceTask = filteredTasks.find(t => t.id === taskId)
      if (sourceTask && sourceTask.status !== overTask.status) await moveTask(taskId, overTask.status)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
          </div>
          <p className="text-[13px] text-text-muted">Loading board…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center max-w-xs">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
          <h3 className="text-[15px] font-semibold text-text-primary">Failed to load board</h3>
          <p className="text-[13px] text-text-muted leading-relaxed">{error}</p>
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
          className="w-48 min-w-48 p-4 overflow-y-auto flex-shrink-0"
          style={{ borderRight: '1px solid rgba(255,255,255,0.05)', background: 'rgba(7,7,15,0.6)' }}
        >
          <TeamSidebar />
        </div>

        {/* Board canvas */}
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
            <div className="flex gap-4 h-full px-5 py-5 min-w-max">
              {COLUMNS.map(column => (
                <Column
                  key={column.id}
                  column={column}
                  tasks={filteredTasks.filter(t => t.status === column.id)}
                  onTaskClick={task => setSelectedTask(task)}
                  onAddTask={status => setCreateStatus(status)}
                />
              ))}
            </div>
          </div>

          <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.16,1,0.3,1)' }}>
            {activeTask && <TaskCardOverlay task={activeTask} />}
          </DragOverlay>
        </DndContext>
      </div>

      {selectedTask && <TaskModal task={selectedTask} onClose={() => setSelectedTask(null)} />}
      {createStatus  && <CreateTaskModal defaultStatus={createStatus} onClose={() => setCreateStatus(null)} />}
    </div>
  )
}
