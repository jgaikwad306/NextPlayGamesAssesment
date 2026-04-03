import { useState, useEffect, useRef } from 'react'
import { X, Trash2, Calendar, Flag, Tag, Users, MessageSquare, Clock, Send, Loader2, Check } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import { useBoard } from '../context/BoardContext'
import type { Task, Comment, ActivityLog, Status, Priority } from '../types'
import { PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface TaskModalProps {
  task: Task
  onClose: () => void
}

function formatStatus(s: string) {
  return s?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) ?? s
}

function ActivityItem({ log }: { log: ActivityLog }) {
  const d = log.details as any
  let msg = log.action
  if      (log.action === 'created')           msg = 'Created this task'
  else if (log.action === 'moved')             msg = `Moved ${formatStatus(d?.from)} → ${formatStatus(d?.to)}`
  else if (log.action === 'updated') {
    const parts: string[] = []
    if (d?.status)   parts.push(`Status → ${formatStatus(d.status.to)}`)
    if (d?.priority) parts.push(`Priority → ${d.priority.to}`)
    if (d?.title)    parts.push('Title updated')
    msg = parts.join(', ') || 'Updated task'
  }
  else if (log.action === 'comment_added')     msg = 'Added a comment'
  else if (log.action === 'assignees_updated') msg = 'Updated assignees'

  return (
    <div className="flex items-start gap-3 py-2.5" style={{ borderBottom: '1px solid var(--c-divider)' }}>
      <div className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0" style={{ background: 'var(--c-text-muted)' }} />
      <div>
        <p className="text-[12px] text-text-secondary leading-snug">{msg}</p>
        <p className="text-[11px] text-text-muted mt-0.5">{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</p>
      </div>
    </div>
  )
}

type Tab = 'comments' | 'activity'

export function TaskModal({ task, onClose }: TaskModalProps) {
  const { updateTask, deleteTask, setTaskAssignees, setTaskLabels, getComments, addComment, deleteComment, getActivity, teamMembers, labels, columns } = useBoard()

  const [title,             setTitle]             = useState(task.title)
  const [description,       setDescription]       = useState(task.description ?? '')
  const [status,            setStatus]            = useState<Status>(task.status)
  const [priority,          setPriority]          = useState<Priority>(task.priority)
  const [dueDate,           setDueDate]           = useState(task.due_date ?? '')
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>(task.assignees.map(a => a.id))
  const [selectedLabels,    setSelectedLabels]    = useState<string[]>(task.labels.map(l => l.id))

  const [comments,      setComments]      = useState<Comment[]>([])
  const [activity,      setActivity]      = useState<ActivityLog[]>([])
  const [tab,           setTab]           = useState<Tab>('comments')
  const [newComment,    setNewComment]    = useState('')
  const [saving,        setSaving]        = useState(false)
  const [commentSaving, setCommentSaving] = useState(false)
  const [saved,         setSaved]         = useState(false)

  const saveTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    getComments(task.id).then(setComments)
    getActivity(task.id).then(setActivity)
  }, [task.id])

  const triggerSave = () => {
    clearTimeout(saveTimeout.current)
    saveTimeout.current = setTimeout(async () => {
      setSaving(true)
      try {
        await updateTask(task.id, {
          title: title.trim() || task.title,
          description: description.trim() || null,
          status, priority,
          due_date: dueDate || null,
        })
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } finally { setSaving(false) }
    }, 900)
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
    setActivity(await getActivity(task.id))
  }

  const handlePriorityChange = async (p: Priority) => {
    setPriority(p)
    await updateTask(task.id, { priority: p })
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setCommentSaving(true)
    try {
      await addComment(task.id, newComment.trim())
      setComments(await getComments(task.id))
      setNewComment('')
    } finally { setCommentSaving(false) }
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

  const currentCol = columns.find(c => c.id === status) ?? columns[0]

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal max-w-2xl w-full max-h-[88vh] flex flex-col">
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--c-divider)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="badge text-[11px] font-bold"
              style={{
                background: currentCol.color + '18',
                color:      currentCol.color,
                border:    `1px solid ${currentCol.color}30`,
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: currentCol.color }} />
              {currentCol.title}
            </span>
            {saving && <span className="text-[11px] font-medium text-text-muted">Saving…</span>}
            {saved && (
              <span className="text-[11px] font-semibold text-emerald-500 flex items-center gap-1">
                <Check className="w-3 h-3" /> Saved
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleDelete} className="btn-danger p-1.5 rounded-lg" title="Delete task">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg" title="Close">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Main content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <input
              className="w-full bg-transparent text-[17px] font-bold text-text-primary placeholder-text-muted
                         focus:outline-none pb-2 leading-snug"
              style={{ borderBottom: '1px solid var(--c-divider)' }}
              value={title}
              onChange={e => { setTitle(e.target.value); triggerSave() }}
              placeholder="Task title"
            />

            <textarea
              className="w-full bg-transparent text-[13px] text-text-secondary placeholder-text-muted
                         focus:outline-none resize-none leading-relaxed min-h-[56px]"
              value={description}
              onChange={e => { setDescription(e.target.value); triggerSave() }}
              placeholder="Add a description…"
              rows={3}
            />

            {/* Tabs */}
            <div style={{ borderTop: '1px solid var(--c-divider)', paddingTop: '16px' }}>
              <div
                className="flex gap-0.5 mb-4 p-0.5 rounded-lg w-fit"
                style={{ background: 'var(--c-item-bg)' }}
              >
                {(['comments', 'activity'] as Tab[]).map(t => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold capitalize transition-all"
                    style={{
                      background: tab === t ? 'var(--c-modal-bg)' : 'transparent',
                      color:      tab === t ? 'var(--c-text-primary)' : 'var(--c-text-muted)',
                      boxShadow:  tab === t ? '0 1px 3px rgba(0,0,0,0.15)' : 'none',
                    }}
                  >
                    {t === 'comments'
                      ? <MessageSquare className="w-3 h-3" />
                      : <Clock className="w-3 h-3" />
                    }
                    {t}
                    {t === 'comments' && comments.length > 0 && (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                        style={{ background: 'var(--c-form-border)', color: 'var(--c-text-muted)' }}
                      >
                        {comments.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {tab === 'comments' && (
                <div className="space-y-3">
                  {comments.length === 0 && (
                    <p className="text-[12px] text-text-muted text-center py-6">No comments yet — start the conversation</p>
                  )}
                  {comments.map(c => (
                    <div key={c.id} className="group flex gap-3">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold"
                        style={{ background: 'rgba(37,99,235,0.15)', color: '#2563EB' }}
                      >
                        G
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1.5 gap-2">
                          <span className="text-[11px] font-bold text-text-muted">Guest</span>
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
                        <p
                          className="text-[13px] text-text-primary px-3 py-2.5 rounded-xl leading-relaxed"
                          style={{ background: 'var(--c-item-bg)', border: '1px solid var(--c-card-border)' }}
                        >
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}

                  <form onSubmit={handleAddComment} className="flex gap-2 mt-3">
                    <input
                      className="input-base flex-1 text-[13px]"
                      placeholder="Write a comment…"
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                    />
                    <button type="submit" disabled={commentSaving || !newComment.trim()} className="btn-primary px-3">
                      {commentSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    </button>
                  </form>
                </div>
              )}

              {tab === 'activity' && (
                <div>
                  {activity.length === 0 && (
                    <p className="text-[12px] text-text-muted text-center py-6">No activity recorded yet</p>
                  )}
                  {activity.map(log => <ActivityItem key={log.id} log={log} />)}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div
            className="w-52 flex-shrink-0 p-4 space-y-5 overflow-y-auto"
            style={{ borderLeft: '1px solid var(--c-divider)', background: 'var(--c-sidebar-bg)' }}
          >
            {/* Status */}
            <div>
              <label className="section-label flex items-center gap-1.5 mb-2.5">
                <Flag className="w-3 h-3" />Status
              </label>
              <select
                className="input-base text-[12px] py-1.5"
                value={status}
                onChange={e => handleStatusChange(e.target.value as Status)}
              >
                {columns.map(col => <option key={col.id} value={col.id}>{col.title}</option>)}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="section-label flex items-center gap-1.5 mb-2.5">
                <Flag className="w-3 h-3" />Priority
              </label>
              <div className="flex flex-col gap-1">
                {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => handlePriorityChange(k)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] font-semibold transition-all"
                    style={{
                      background: priority === k ? v.color + '18' : 'transparent',
                      color:      priority === k ? v.color : 'var(--c-text-muted)',
                      border:    `1px solid ${priority === k ? v.color + '35' : 'transparent'}`,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: v.color }} />
                    {v.label}
                    {priority === k && <Check className="w-3 h-3 ml-auto" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="section-label flex items-center gap-1.5 mb-2.5">
                <Calendar className="w-3 h-3" />Due Date
              </label>
              <input
                type="date"
                className="input-base text-[12px] py-1.5"
                value={dueDate}
                onChange={e => { setDueDate(e.target.value); triggerSave() }}
              />
            </div>

            {/* Assignees */}
            <div>
              <label className="section-label flex items-center gap-1.5 mb-2.5">
                <Users className="w-3 h-3" />Assignees
              </label>
              {teamMembers.length === 0 ? (
                <p className="text-[11px] text-text-muted">No team members yet</p>
              ) : (
                <div className="space-y-0.5">
                  {teamMembers.map(m => {
                    const sel = selectedAssignees.includes(m.id)
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleAssigneeToggle(m.id)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                        style={{
                          background: sel ? m.color + '14' : 'transparent',
                          color:      sel ? m.color : 'var(--c-text-muted)',
                        }}
                      >
                        <Avatar name={m.name} color={m.color} size="sm" />
                        <span className="flex-1 text-left truncate">{m.name}</span>
                        {sel && <Check className="w-3 h-3 flex-shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Labels */}
            <div>
              <label className="section-label flex items-center gap-1.5 mb-2.5">
                <Tag className="w-3 h-3" />Labels
              </label>
              {labels.length === 0 ? (
                <p className="text-[11px] text-text-muted">No labels yet</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {labels.map(l => {
                    const sel = selectedLabels.includes(l.id)
                    return (
                      <button
                        key={l.id}
                        onClick={() => handleLabelToggle(l.id)}
                        className="badge border transition-all"
                        style={{
                          background:  l.color + (sel ? '28' : '10'),
                          color:       l.color,
                          borderColor: l.color + (sel ? '50' : '20'),
                          opacity:     sel ? 1 : 0.6,
                        }}
                      >
                        {l.name}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Created */}
            <div style={{ borderTop: '1px solid var(--c-divider)', paddingTop: '12px' }}>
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
