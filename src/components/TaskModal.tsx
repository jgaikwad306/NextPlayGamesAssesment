import { useState, useEffect, useRef } from 'react'
import {
  X, Trash2, ChevronDown, Calendar, Flag, Tag, Users,
  MessageSquare, Clock, Send, Loader2, Check
} from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import { useBoard } from '../context/BoardContext'
import type { Task, Comment, ActivityLog, Status, Priority } from '../types'
import { COLUMNS, PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface TaskModalProps {
  task: Task
  onClose: () => void
}

function ActivityItem({ log }: { log: ActivityLog }) {
  const details = log.details as any
  let message = log.action

  if (log.action === 'created') message = `Created this task`
  else if (log.action === 'moved') message = `Moved from ${formatStatus(details?.from)} → ${formatStatus(details?.to)}`
  else if (log.action === 'updated') {
    const parts: string[] = []
    if (details?.status) parts.push(`Status → ${formatStatus(details.status.to)}`)
    if (details?.priority) parts.push(`Priority → ${details.priority.to}`)
    if (details?.title) parts.push('Title updated')
    message = parts.join(', ') || 'Updated task'
  }
  else if (log.action === 'comment_added') message = 'Added a comment'
  else if (log.action === 'assignees_updated') message = 'Updated assignees'

  return (
    <div className="flex items-start gap-3 py-2">
      <div className="w-1.5 h-1.5 rounded-full bg-border-strong mt-2 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-text-secondary">{message}</p>
        <p className="text-[11px] text-text-muted mt-0.5">
          {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
        </p>
      </div>
    </div>
  )
}

function formatStatus(s: string) {
  return s?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) ?? s
}

type Tab = 'comments' | 'activity'

export function TaskModal({ task, onClose }: TaskModalProps) {
  const { updateTask, deleteTask, setTaskAssignees, setTaskLabels, getComments, addComment, deleteComment, getActivity, teamMembers, labels } = useBoard()

  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [status, setStatus] = useState<Status>(task.status)
  const [priority, setPriority] = useState<Priority>(task.priority)
  const [dueDate, setDueDate] = useState(task.due_date ?? '')
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>(task.assignees.map(a => a.id))
  const [selectedLabels, setSelectedLabels] = useState<string[]>(task.labels.map(l => l.id))

  const [comments, setComments] = useState<Comment[]>([])
  const [activity, setActivity] = useState<ActivityLog[]>([])
  const [tab, setTab] = useState<Tab>('comments')
  const [newComment, setNewComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [commentSaving, setCommentSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const titleRef = useRef<HTMLInputElement>(null)
  const saveTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    getComments(task.id).then(setComments)
    getActivity(task.id).then(setActivity)
  }, [task.id])

  // Auto-save title/description after 800ms idle
  const triggerSave = () => {
    clearTimeout(saveTimeout.current)
    saveTimeout.current = setTimeout(async () => {
      setSaving(true)
      try {
        await updateTask(task.id, {
          title: title.trim() || task.title,
          description: description.trim() || null,
          status,
          priority,
          due_date: dueDate || null,
        })
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } finally {
        setSaving(false)
      }
    }, 800)
  }

  const handleAssigneeToggle = async (id: string) => {
    const next = selectedAssignees.includes(id)
      ? selectedAssignees.filter(x => x !== id)
      : [...selectedAssignees, id]
    setSelectedAssignees(next)
    await setTaskAssignees(task.id, next)
  }

  const handleLabelToggle = async (id: string) => {
    const next = selectedLabels.includes(id)
      ? selectedLabels.filter(x => x !== id)
      : [...selectedLabels, id]
    setSelectedLabels(next)
    await setTaskLabels(task.id, next)
  }

  const handleStatusChange = async (s: Status) => {
    setStatus(s)
    await updateTask(task.id, { status: s })
    const updated = await getActivity(task.id)
    setActivity(updated)
  }

  const handlePriorityChange = async (p: Priority) => {
    setPriority(p)
    await updateTask(task.id, { priority: p })
  }

  const handleDueDateChange = async (d: string) => {
    setDueDate(d)
    await updateTask(task.id, { due_date: d || null })
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setCommentSaving(true)
    try {
      await addComment(task.id, newComment.trim())
      const updated = await getComments(task.id)
      setComments(updated)
      setNewComment('')
    } finally {
      setCommentSaving(false)
    }
  }

  const handleDeleteComment = async (id: string) => {
    await deleteComment(id)
    setComments(prev => prev.filter(c => c.id !== id))
  }

  const handleDelete = async () => {
    if (!confirm('Delete this task? This cannot be undone.')) return
    await deleteTask(task.id)
    onClose()
  }

  const currentStatus = COLUMNS.find(c => c.id === status)!

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal max-w-2xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle flex-shrink-0">
          <div className="flex items-center gap-2">
            <span
              className="badge text-[11px]"
              style={{ backgroundColor: currentStatus.accentColor, color: currentStatus.color }}
            >
              {currentStatus.title}
            </span>
            {saving && <span className="text-xs text-text-muted">Saving...</span>}
            {saved && (
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <Check className="w-3 h-3" /> Saved
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleDelete} className="btn-danger p-1.5 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Main content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Title */}
            <input
              ref={titleRef}
              className="w-full bg-transparent text-lg font-semibold text-text-primary
                         focus:outline-none border-b border-transparent focus:border-border-default
                         pb-1 transition-colors"
              value={title}
              onChange={e => { setTitle(e.target.value); triggerSave() }}
              placeholder="Task title"
            />

            {/* Description */}
            <textarea
              className="w-full bg-transparent text-sm text-text-secondary focus:outline-none
                         resize-none placeholder-text-muted min-h-[80px] leading-relaxed"
              value={description}
              onChange={e => { setDescription(e.target.value); triggerSave() }}
              placeholder="Add a description..."
              rows={4}
            />

            {/* Comments / Activity tabs */}
            <div className="border-t border-border-subtle pt-4">
              <div className="flex gap-1 mb-4">
                {(['comments', 'activity'] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all
                      ${tab === t ? 'bg-white/8 text-text-primary' : 'text-text-muted hover:text-text-secondary'}`}
                  >
                    {t === 'comments' ? (
                      <span className="flex items-center gap-1.5"><MessageSquare className="w-3 h-3" /> Comments {comments.length > 0 && `(${comments.length})`}</span>
                    ) : (
                      <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> Activity</span>
                    )}
                  </button>
                ))}
              </div>

              {tab === 'comments' && (
                <div className="space-y-3">
                  {comments.map(c => (
                    <div key={c.id} className="group flex gap-3">
                      <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 text-xs text-accent font-medium">
                        G
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-text-secondary">Guest</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-text-muted">
                              {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                            </span>
                            <button
                              onClick={() => handleDeleteComment(c.id)}
                              className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-400 transition-all"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-text-primary bg-white/4 rounded-lg px-3 py-2 leading-relaxed">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}

                  {comments.length === 0 && (
                    <p className="text-sm text-text-muted text-center py-4">No comments yet</p>
                  )}

                  <form onSubmit={handleAddComment} className="flex gap-2 mt-3">
                    <input
                      className="input-base flex-1 text-sm"
                      placeholder="Add a comment..."
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                    />
                    <button type="submit" disabled={commentSaving || !newComment.trim()} className="btn-primary px-3">
                      {commentSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                  </form>
                </div>
              )}

              {tab === 'activity' && (
                <div className="space-y-0 divide-y divide-border-subtle">
                  {activity.length === 0 && (
                    <p className="text-sm text-text-muted text-center py-4">No activity yet</p>
                  )}
                  {activity.map(log => <ActivityItem key={log.id} log={log} />)}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-56 border-l border-border-subtle p-4 space-y-5 overflow-y-auto flex-shrink-0 bg-bg-primary/30">
            {/* Status */}
            <div>
              <label className="flex items-center gap-1.5 text-xs text-text-muted font-medium mb-2">
                <Flag className="w-3 h-3" /> Status
              </label>
              <select
                className="input-base text-xs py-1.5"
                value={status}
                onChange={e => handleStatusChange(e.target.value as Status)}
              >
                {COLUMNS.map(col => (
                  <option key={col.id} value={col.id}>{col.title}</option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="flex items-center gap-1.5 text-xs text-text-muted font-medium mb-2">
                <Flag className="w-3 h-3" /> Priority
              </label>
              <select
                className="input-base text-xs py-1.5"
                value={priority}
                onChange={e => handlePriorityChange(e.target.value as Priority)}
              >
                {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label className="flex items-center gap-1.5 text-xs text-text-muted font-medium mb-2">
                <Calendar className="w-3 h-3" /> Due Date
              </label>
              <input
                type="date"
                className="input-base text-xs py-1.5"
                value={dueDate}
                onChange={e => handleDueDateChange(e.target.value)}
              />
            </div>

            {/* Assignees */}
            <div>
              <label className="flex items-center gap-1.5 text-xs text-text-muted font-medium mb-2">
                <Users className="w-3 h-3" /> Assignees
              </label>
              {teamMembers.length === 0 ? (
                <p className="text-xs text-text-muted">No team members yet</p>
              ) : (
                <div className="space-y-1">
                  {teamMembers.map(m => {
                    const selected = selectedAssignees.includes(m.id)
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleAssigneeToggle(m.id)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all
                          ${selected ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-white/5'}`}
                      >
                        <Avatar name={m.name} color={m.color} size="sm" />
                        <span className="flex-1 text-left truncate">{m.name}</span>
                        {selected && <Check className="w-3 h-3 flex-shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Labels */}
            <div>
              <label className="flex items-center gap-1.5 text-xs text-text-muted font-medium mb-2">
                <Tag className="w-3 h-3" /> Labels
              </label>
              {labels.length === 0 ? (
                <p className="text-xs text-text-muted">No labels yet</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {labels.map(l => {
                    const selected = selectedLabels.includes(l.id)
                    return (
                      <button
                        key={l.id}
                        onClick={() => handleLabelToggle(l.id)}
                        className="badge border transition-all"
                        style={{
                          backgroundColor: l.color + (selected ? '33' : '14'),
                          color: l.color,
                          borderColor: l.color + (selected ? '66' : '28'),
                          opacity: selected ? 1 : 0.6,
                        }}
                      >
                        {l.name}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Created at */}
            <div className="pt-2 border-t border-border-subtle">
              <p className="text-[11px] text-text-muted">
                Created {format(new Date(task.created_at), 'MMM d, yyyy')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
