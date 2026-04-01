import { useState } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { useBoard } from '../context/BoardContext'
import type { Status, Priority } from '../types'
import { COLUMNS, PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface CreateTaskModalProps {
  defaultStatus: Status
  onClose: () => void
}

const LABEL_COLORS = ['#EF4444','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#06B6D4','#84CC16']

export function CreateTaskModal({ defaultStatus, onClose }: CreateTaskModalProps) {
  const { createTask, teamMembers, labels } = useBoard()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<Priority>('normal')
  const [status, setStatus] = useState<Status>(defaultStatus)
  const [dueDate, setDueDate] = useState('')
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([])
  const [selectedLabels, setSelectedLabels] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const toggleAssignee = (id: string) =>
    setSelectedAssignees(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const toggleLabel = (id: string) =>
    setSelectedLabels(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('Title is required'); return }
    setSubmitting(true)
    setError('')
    try {
      await createTask({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        status,
        due_date: dueDate || null,
        assigneeIds: selectedAssignees,
        labelIds: selectedLabels,
      })
      onClose()
    } catch (err: any) {
      setError(err.message ?? 'Failed to create task')
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal max-w-lg w-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
          <h2 className="text-base font-semibold text-text-primary">Create Task</h2>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <input
              autoFocus
              className="input-base text-base font-medium"
              placeholder="Task title"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          {/* Description */}
          <div>
            <textarea
              className="input-base resize-none"
              placeholder="Add a description (optional)"
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {/* Row: Status, Priority, Due Date */}
          <div className="grid grid-cols-3 gap-3">
            {/* Status */}
            <div>
              <label className="block text-xs text-text-muted mb-1.5 font-medium">Status</label>
              <select
                className="input-base py-1.5"
                value={status}
                onChange={e => setStatus(e.target.value as Status)}
              >
                {COLUMNS.map(col => (
                  <option key={col.id} value={col.id}>{col.title}</option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs text-text-muted mb-1.5 font-medium">Priority</label>
              <select
                className="input-base py-1.5"
                value={priority}
                onChange={e => setPriority(e.target.value as Priority)}
              >
                {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs text-text-muted mb-1.5 font-medium">Due Date</label>
              <input
                type="date"
                className="input-base py-1.5"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Assignees */}
          {teamMembers.length > 0 && (
            <div>
              <label className="block text-xs text-text-muted mb-2 font-medium">Assignees</label>
              <div className="flex flex-wrap gap-2">
                {teamMembers.map(m => {
                  const selected = selectedAssignees.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleAssignee(m.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all
                        ${selected ? 'ring-2 ring-accent bg-accent/10 text-accent' : 'bg-white/5 text-text-secondary hover:bg-white/8'}`}
                    >
                      <Avatar name={m.name} color={m.color} size="sm" />
                      {m.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Labels */}
          {labels.length > 0 && (
            <div>
              <label className="block text-xs text-text-muted mb-2 font-medium">Labels</label>
              <div className="flex flex-wrap gap-2">
                {labels.map(l => {
                  const selected = selectedLabels.includes(l.id)
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => toggleLabel(l.id)}
                      className={`badge border transition-all ${
                        selected ? 'ring-1' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: l.color + '22',
                        color: l.color,
                        borderColor: l.color + (selected ? '88' : '33'),
                        boxShadow: selected ? `0 0 0 1px ${l.color}55` : 'none',
                      }}
                    >
                      {l.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-lg">{error}</p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
