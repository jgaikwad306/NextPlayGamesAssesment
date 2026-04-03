import { useState } from 'react'
import { X, Plus, Check } from 'lucide-react'
import { useBoard } from '../context/BoardContext'
import type { Status, Priority } from '../types'
import { PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

interface CreateTaskModalProps {
  defaultStatus: Status
  onClose: () => void
}

const MEMBER_COLORS = ['#6366F1','#F43F5E','#10B981','#F59E0B','#8B5CF6','#EC4899','#06B6D4','#84CC16']
const LABEL_COLORS  = ['#F43F5E','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#06B6D4','#84CC16']

function ColorPicker({ colors, selected, onSelect }: { colors: string[]; selected: string; onSelect: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {colors.map(c => (
        <button
          key={c} type="button" onClick={() => onSelect(c)}
          className="w-[18px] h-[18px] rounded-full transition-transform hover:scale-110 flex-shrink-0"
          style={{
            backgroundColor: c,
            boxShadow: selected === c ? `0 0 0 2px var(--c-bg-base), 0 0 0 3.5px ${c}` : 'none',
          }}
        />
      ))}
    </div>
  )
}

export function CreateTaskModal({ defaultStatus, onClose }: CreateTaskModalProps) {
  const { createTask, teamMembers, labels, columns, createTeamMember, createLabel } = useBoard()

  const [title,             setTitle]             = useState('')
  const [description,       setDescription]       = useState('')
  const [priority,          setPriority]          = useState<Priority>('normal')
  const [status,            setStatus]            = useState<Status>(defaultStatus)
  const [dueDate,           setDueDate]           = useState('')
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([])
  const [selectedLabels,    setSelectedLabels]    = useState<string[]>([])
  const [submitting,        setSubmitting]        = useState(false)
  const [error,             setError]             = useState('')

  const [addingMember,   setAddingMember]   = useState(false)
  const [newMemberName,  setNewMemberName]  = useState('')
  const [newMemberColor, setNewMemberColor] = useState(MEMBER_COLORS[0])
  const [memberSaving,   setMemberSaving]   = useState(false)

  const [addingLabel,   setAddingLabel]   = useState(false)
  const [newLabelName,  setNewLabelName]  = useState('')
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0])
  const [labelSaving,   setLabelSaving]   = useState(false)

  const toggleAssignee = (id: string) =>
    setSelectedAssignees(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const toggleLabel = (id: string) =>
    setSelectedLabels(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleAddMember = async () => {
    if (!newMemberName.trim()) return
    setMemberSaving(true)
    try {
      await createTeamMember(newMemberName.trim(), newMemberColor)
      setNewMemberName('')
      setAddingMember(false)
    } finally { setMemberSaving(false) }
  }

  const handleAddLabel = async () => {
    if (!newLabelName.trim()) return
    setLabelSaving(true)
    try {
      await createLabel(newLabelName.trim(), newLabelColor)
      setNewLabelName('')
      setAddingLabel(false)
    } finally { setLabelSaving(false) }
  }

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
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--c-divider)' }}
        >
          <span className="text-[14px] font-bold text-text-primary tracking-tight">New Task</span>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <input
            autoFocus
            className="w-full bg-transparent text-[15px] font-bold text-text-primary placeholder-text-muted focus:outline-none border-b pb-2"
            style={{ borderColor: 'var(--c-divider)' }}
            placeholder="Task title"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />

          {/* Description */}
          <textarea
            className="w-full bg-transparent text-[13px] text-text-secondary placeholder-text-muted focus:outline-none resize-none leading-relaxed"
            placeholder="Add description (optional)…"
            rows={2}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />

          {/* Meta row */}
          <div className="flex gap-2 pt-1 pb-3" style={{ borderBottom: '1px solid var(--c-divider)' }}>
            <div className="flex-1">
              <label className="section-label block mb-1.5">Status</label>
              <select className="input-base text-[12px] py-1.5" value={status} onChange={e => setStatus(e.target.value as Status)}>
                {columns.map(col => <option key={col.id} value={col.id}>{col.title}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="section-label block mb-1.5">Priority</label>
              <select className="input-base text-[12px] py-1.5" value={priority} onChange={e => setPriority(e.target.value as Priority)}>
                {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="section-label block mb-1.5">Due Date</label>
              <input type="date" className="input-base text-[12px] py-1.5" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          </div>

          {/* Assignees */}
          <div>
            <label className="section-label block mb-2">Assignees</label>
            <div className="flex flex-wrap gap-1.5 items-center">
              {teamMembers.map(m => {
                const sel = selectedAssignees.includes(m.id)
                return (
                  <button
                    key={m.id} type="button" onClick={() => toggleAssignee(m.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                    style={{
                      background: sel ? m.color + '1A' : 'var(--c-item-bg)',
                      color:      sel ? m.color : 'var(--c-text-muted)',
                      border:    `1px solid ${sel ? m.color + '40' : 'transparent'}`,
                    }}
                  >
                    <Avatar name={m.name} color={m.color} size="sm" />
                    {m.name}
                    {sel && <Check className="w-3 h-3 ml-0.5" />}
                  </button>
                )
              })}

              {addingMember ? (
                <div
                  className="w-full mt-1 p-3 rounded-lg space-y-2.5 animate-slide-up"
                  style={{ background: 'var(--c-form-bg)', border: '1px solid var(--c-form-border)' }}
                >
                  <input
                    autoFocus
                    className="input-base text-[12px] py-1.5"
                    placeholder="Name…"
                    value={newMemberName}
                    onChange={e => setNewMemberName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddMember() } if (e.key === 'Escape') setAddingMember(false) }}
                  />
                  <ColorPicker colors={MEMBER_COLORS} selected={newMemberColor} onSelect={setNewMemberColor} />
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setAddingMember(false)} className="btn-ghost text-[12px] py-1 flex-1 justify-center">Cancel</button>
                    <button type="button" onClick={handleAddMember} disabled={memberSaving || !newMemberName.trim()} className="btn-primary text-[12px] py-1 flex-1 justify-center">
                      {memberSaving ? '…' : 'Add'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button" onClick={() => setAddingMember(true)}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[12px] text-text-muted hover:text-text-secondary transition-all"
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-hover-bg)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                >
                  <Plus className="w-3 h-3" /> New
                </button>
              )}
            </div>
          </div>

          {/* Labels */}
          <div>
            <label className="section-label block mb-2">Labels</label>
            <div className="flex flex-wrap gap-1.5 items-center">
              {labels.map(l => {
                const sel = selectedLabels.includes(l.id)
                return (
                  <button
                    key={l.id} type="button" onClick={() => toggleLabel(l.id)}
                    className="badge border transition-all"
                    style={{
                      backgroundColor: l.color + (sel ? '28' : '12'),
                      color:           l.color,
                      borderColor:     l.color + (sel ? '55' : '22'),
                      opacity:         sel ? 1 : 0.6,
                    }}
                  >
                    {l.name}
                  </button>
                )
              })}

              {addingLabel ? (
                <div
                  className="w-full mt-1 p-3 rounded-lg space-y-2.5 animate-slide-up"
                  style={{ background: 'var(--c-form-bg)', border: '1px solid var(--c-form-border)' }}
                >
                  <input
                    autoFocus
                    className="input-base text-[12px] py-1.5"
                    placeholder="Label name…"
                    value={newLabelName}
                    onChange={e => setNewLabelName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddLabel() } if (e.key === 'Escape') setAddingLabel(false) }}
                  />
                  <ColorPicker colors={LABEL_COLORS} selected={newLabelColor} onSelect={setNewLabelColor} />
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setAddingLabel(false)} className="btn-ghost text-[12px] py-1 flex-1 justify-center">Cancel</button>
                    <button type="button" onClick={handleAddLabel} disabled={labelSaving || !newLabelName.trim()} className="btn-primary text-[12px] py-1 flex-1 justify-center">
                      {labelSaving ? '…' : 'Add'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button" onClick={() => setAddingLabel(true)}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[12px] text-text-muted hover:text-text-secondary transition-all"
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-hover-bg)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                >
                  <Plus className="w-3 h-3" /> New
                </button>
              )}
            </div>
          </div>

          {error && (
            <p className="text-[12px] text-red-500 bg-red-500/[0.08] px-3 py-2 rounded-lg border border-red-500/20">{error}</p>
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
