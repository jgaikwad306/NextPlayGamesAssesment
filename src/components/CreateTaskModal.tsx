import { useState } from 'react'
import { X } from 'lucide-react'
import { useBoard } from '../context/BoardContext'
import type { Status, Priority } from '../types'
import { COLUMNS, PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface CreateTaskModalProps {
  defaultStatus: Status
  onClose: () => void
}

export function CreateTaskModal({ defaultStatus, onClose }: CreateTaskModalProps) {
  const { createTask, teamMembers, labels } = useBoard()
  const [title,             setTitle]             = useState('')
  const [description,       setDescription]       = useState('')
  const [priority,          setPriority]          = useState<Priority>('normal')
  const [status,            setStatus]            = useState<Status>(defaultStatus)
  const [dueDate,           setDueDate]           = useState('')
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([])
  const [selectedLabels,    setSelectedLabels]    = useState<string[]>([])
  const [submitting,        setSubmitting]        = useState(false)
  const [error,             setError]             = useState('')

  const toggleAssignee = (id: string) =>
    setSelectedAssignees(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const toggleLabel = (id: string) =>
    setSelectedLabels(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('Title is required'); return }
    setSubmitting(true); setError('')
    try {
      await createTask({ title: title.trim(), description: description.trim() || undefined, priority, status, due_date: dueDate || null, assigneeIds: selectedAssignees, labelIds: selectedLabels })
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
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <span className="text-[14px] font-bold text-text-primary tracking-tight">New Task</span>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <input
            autoFocus
            className="w-full bg-transparent text-[15px] font-bold text-text-primary placeholder-text-muted
                       focus:outline-none border-b pb-2 transition-colors"
            style={{ borderColor: 'rgba(255,255,255,0.07)' }}
            placeholder="Task title"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          {/* Description */}
          <textarea
            className="w-full bg-transparent text-[13px] text-text-secondary placeholder-text-muted
                       focus:outline-none resize-none leading-relaxed"
            placeholder="Add description (optional)…"
            rows={2}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          {/* Meta row */}
          <div
            className="flex gap-2 pt-1 pb-3"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            {/* Status */}
            <div className="flex-1">
              <label className="section-label block mb-1.5">Status</label>
              <select className="input-base text-[12px] py-1.5" value={status} onChange={e => setStatus(e.target.value as Status)}>
                {COLUMNS.map(col => <option key={col.id} value={col.id}>{col.title}</option>)}
              </select>
            </div>
            {/* Priority */}
            <div className="flex-1">
              <label className="section-label block mb-1.5">Priority</label>
              <select className="input-base text-[12px] py-1.5" value={priority} onChange={e => setPriority(e.target.value as Priority)}>
                {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            {/* Due date */}
            <div className="flex-1">
              <label className="section-label block mb-1.5">Due Date</label>
              <input type="date" className="input-base text-[12px] py-1.5" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          </div>

          {/* Assignees */}
          {teamMembers.length > 0 && (
            <div>
              <label className="section-label block mb-2">Assignees</label>
              <div className="flex flex-wrap gap-1.5">
                {teamMembers.map(m => {
                  const sel = selectedAssignees.includes(m.id)
                  return (
                    <button
                      key={m.id} type="button" onClick={() => toggleAssignee(m.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                      style={{
                        background: sel ? m.color + '1A' : 'rgba(255,255,255,0.04)',
                        color: sel ? m.color : '#8A8AA8',
                        border: `1px solid ${sel ? m.color + '40' : 'transparent'}`,
                      }}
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
              <label className="section-label block mb-2">Labels</label>
              <div className="flex flex-wrap gap-1.5">
                {labels.map(l => {
                  const sel = selectedLabels.includes(l.id)
                  return (
                    <button
                      key={l.id} type="button" onClick={() => toggleLabel(l.id)}
                      className="badge border transition-all"
                      style={{
                        backgroundColor: l.color + (sel ? '28' : '12'),
                        color: l.color,
                        borderColor: l.color + (sel ? '55' : '22'),
                        opacity: sel ? 1 : 0.6,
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
            <p className="text-[12px] text-red-400 bg-red-500/8 px-3 py-2 rounded-lg border border-red-500/15">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-ghost text-[13px]">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary text-[13px]">
              {submitting ? 'Creating…' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
