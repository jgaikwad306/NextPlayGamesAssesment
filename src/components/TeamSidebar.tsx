import { useState } from 'react'
import { X, Plus, Users, Tag, ChevronDown, ChevronRight } from 'lucide-react'
import { useBoard } from '../context/BoardContext'
import { Avatar } from './Avatar'

const MEMBER_COLORS = ['#6366F1','#F43F5E','#10B981','#F59E0B','#8B5CF6','#EC4899','#06B6D4','#84CC16']
const LABEL_COLORS  = ['#F43F5E','#F59E0B','#10B981','#3B82F6','#8B5CF6','#EC4899','#06B6D4','#84CC16']

function ColorDot({ colors, selected, onSelect }: { colors: string[]; selected: string; onSelect: (c: string) => void }) {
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

function SectionHeader({ icon, label, count, open, onToggle }: {
  icon: React.ReactNode; label: string; count: number; open: boolean; onToggle: () => void
}) {
  return (
    <button
      onClick={onToggle}
      className="flex items-center justify-between w-full px-1 py-1.5 group mb-0.5 rounded-md transition-colors"
      style={{ background: 'transparent' }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-bg)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
    >
      <div className="flex items-center gap-1.5 section-label">
        {icon}
        {label}
        {count > 0 && (
          <span
            className="font-bold text-[9px] px-1 py-0.5 rounded tabular-nums"
            style={{ background: 'var(--c-item-bg)', color: 'var(--c-text-muted)' }}
          >
            {count}
          </span>
        )}
      </div>
      <span className="text-text-muted opacity-50 group-hover:opacity-80 transition-opacity">
        {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </span>
    </button>
  )
}

export function TeamSidebar() {
  const { teamMembers, labels, createTeamMember, deleteTeamMember, createLabel, deleteLabel } = useBoard()

  const [membersOpen, setMembersOpen] = useState(true)
  const [labelsOpen,  setLabelsOpen]  = useState(true)

  const [newMemberName,  setNewMemberName]  = useState('')
  const [newMemberColor, setNewMemberColor] = useState(MEMBER_COLORS[0])
  const [addingMember,   setAddingMember]   = useState(false)
  const [memberSaving,   setMemberSaving]   = useState(false)

  const [newLabelName,  setNewLabelName]  = useState('')
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0])
  const [addingLabel,   setAddingLabel]   = useState(false)
  const [labelSaving,   setLabelSaving]   = useState(false)

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMemberName.trim()) return
    setMemberSaving(true)
    try {
      await createTeamMember(newMemberName.trim(), newMemberColor)
      setNewMemberName('')
      setAddingMember(false)
    } finally { setMemberSaving(false) }
  }

  const handleAddLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLabelName.trim()) return
    setLabelSaving(true)
    try {
      await createLabel(newLabelName.trim(), newLabelColor)
      setNewLabelName('')
      setAddingLabel(false)
    } finally { setLabelSaving(false) }
  }

  const inlineForm = (
    name: string, setName: (v: string) => void,
    colors: string[], selColor: string, setColor: (c: string) => void,
    saving: boolean, onCancel: () => void
  ) => (
    <div
      className="mt-1.5 p-2.5 space-y-2.5 rounded-lg animate-slide-up"
      style={{ background: 'var(--c-form-bg)', border: '1px solid var(--c-form-border)' }}
    >
      <input
        autoFocus
        className="input-base text-[12px] py-1.5"
        placeholder="Name…"
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') onCancel() }}
      />
      <ColorDot colors={colors} selected={selColor} onSelect={setColor} />
      <div className="flex gap-1.5">
        <button type="button" onClick={onCancel} className="btn-ghost text-[12px] py-1 flex-1 justify-center">
          Cancel
        </button>
        <button type="submit" disabled={saving || !name.trim()} className="btn-primary text-[12px] py-1 flex-1 justify-center">
          {saving ? '…' : 'Add'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto pb-4">
      {/* Team Members */}
      <div>
        <SectionHeader
          icon={<Users className="w-3 h-3" />}
          label="Team"
          count={teamMembers.length}
          open={membersOpen}
          onToggle={() => setMembersOpen(o => !o)}
        />

        {membersOpen && (
          <div className="space-y-0.5 mt-0.5">
            {teamMembers.length === 0 && !addingMember && (
              <p className="text-[11px] text-text-muted px-2 py-1.5">No members yet</p>
            )}
            {teamMembers.map(m => (
              <div
                key={m.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg group transition-colors"
                style={{ background: 'transparent' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'var(--c-item-hover-bg)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent' }}
              >
                <Avatar name={m.name} color={m.color} size="sm" />
                <span className="flex-1 text-[12px] text-text-secondary truncate font-medium">{m.name}</span>
                <button
                  onClick={() => deleteTeamMember(m.id)}
                  className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-400 transition-all p-0.5 rounded"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {addingMember ? (
              <form onSubmit={handleAddMember}>
                {inlineForm(newMemberName, setNewMemberName, MEMBER_COLORS, newMemberColor, setNewMemberColor, memberSaving, () => setAddingMember(false))}
              </form>
            ) : (
              <button
                onClick={() => setAddingMember(true)}
                className="flex items-center gap-1.5 px-2 py-1.5 w-full rounded-lg text-[12px] font-medium
                           text-text-muted hover:text-text-secondary transition-all mt-0.5"
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-hover-bg)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
              >
                <Plus className="w-3 h-3" />
                Add member
              </button>
            )}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px" style={{ background: 'var(--c-divider)' }} />

      {/* Labels */}
      <div>
        <SectionHeader
          icon={<Tag className="w-3 h-3" />}
          label="Labels"
          count={labels.length}
          open={labelsOpen}
          onToggle={() => setLabelsOpen(o => !o)}
        />

        {labelsOpen && (
          <div className="space-y-0.5 mt-0.5">
            {labels.length === 0 && !addingLabel && (
              <p className="text-[11px] text-text-muted px-2 py-1.5">No labels yet</p>
            )}
            {labels.map(l => (
              <div
                key={l.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg group transition-colors"
                style={{ background: 'transparent' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'var(--c-item-hover-bg)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent' }}
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: l.color, boxShadow: `0 0 5px ${l.color}55` }}
                />
                <span className="flex-1 text-[12px] text-text-secondary truncate font-medium">{l.name}</span>
                <button
                  onClick={() => deleteLabel(l.id)}
                  className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-400 transition-all p-0.5 rounded"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {addingLabel ? (
              <form onSubmit={handleAddLabel}>
                {inlineForm(newLabelName, setNewLabelName, LABEL_COLORS, newLabelColor, setNewLabelColor, labelSaving, () => setAddingLabel(false))}
              </form>
            ) : (
              <button
                onClick={() => setAddingLabel(true)}
                className="flex items-center gap-1.5 px-2 py-1.5 w-full rounded-lg text-[12px] font-medium
                           text-text-muted hover:text-text-secondary transition-all mt-0.5"
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--c-item-hover-bg)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
              >
                <Plus className="w-3 h-3" />
                Add label
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
