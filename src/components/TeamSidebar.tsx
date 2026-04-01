import { useState } from 'react'
import { X, Plus, Users, Tag, ChevronDown, ChevronRight } from 'lucide-react'
import { useBoard } from '../context/BoardContext'
import { Avatar } from './Avatar'

const MEMBER_COLORS = [
  '#5E6AD2', '#EF4444', '#10B981', '#F59E0B',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
]

const LABEL_COLORS = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
]

export function TeamSidebar() {
  const { teamMembers, labels, createTeamMember, deleteTeamMember, createLabel, deleteLabel } = useBoard()

  const [membersOpen, setMembersOpen] = useState(true)
  const [labelsOpen, setLabelsOpen] = useState(true)

  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberColor, setNewMemberColor] = useState(MEMBER_COLORS[0])
  const [addingMember, setAddingMember] = useState(false)
  const [memberSaving, setMemberSaving] = useState(false)

  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0])
  const [addingLabel, setAddingLabel] = useState(false)
  const [labelSaving, setLabelSaving] = useState(false)

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMemberName.trim()) return
    setMemberSaving(true)
    try {
      await createTeamMember(newMemberName.trim(), newMemberColor)
      setNewMemberName('')
      setAddingMember(false)
    } finally {
      setMemberSaving(false)
    }
  }

  const handleAddLabel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLabelName.trim()) return
    setLabelSaving(true)
    try {
      await createLabel(newLabelName.trim(), newLabelColor)
      setNewLabelName('')
      setAddingLabel(false)
    } finally {
      setLabelSaving(false)
    }
  }

  return (
    <div className="w-52 min-w-52 flex flex-col gap-4 h-full overflow-y-auto pb-4">
      {/* Team Members */}
      <div>
        <button
          onClick={() => setMembersOpen(o => !o)}
          className="flex items-center justify-between w-full px-1 mb-2 group"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-text-muted uppercase tracking-wider">
            <Users className="w-3 h-3" />
            Team
          </div>
          {membersOpen ? <ChevronDown className="w-3 h-3 text-text-muted" /> : <ChevronRight className="w-3 h-3 text-text-muted" />}
        </button>

        {membersOpen && (
          <div className="space-y-1">
            {teamMembers.map(m => (
              <div key={m.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg group hover:bg-white/5 transition-colors">
                <Avatar name={m.name} color={m.color} size="sm" />
                <span className="flex-1 text-xs text-text-secondary truncate">{m.name}</span>
                <button
                  onClick={() => deleteTeamMember(m.id)}
                  className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-400 transition-all"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {addingMember ? (
              <form onSubmit={handleAddMember} className="mt-2 space-y-2 bg-bg-card rounded-lg p-2.5 border border-border-subtle">
                <input
                  autoFocus
                  className="input-base text-xs py-1"
                  placeholder="Member name"
                  value={newMemberName}
                  onChange={e => setNewMemberName(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {MEMBER_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewMemberColor(c)}
                      className="w-5 h-5 rounded-full transition-transform hover:scale-110"
                      style={{
                        backgroundColor: c,
                        boxShadow: newMemberColor === c ? `0 0 0 2px #0D0D12, 0 0 0 3px ${c}` : 'none',
                      }}
                    />
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setAddingMember(false)} className="btn-ghost text-xs py-1 flex-1">
                    Cancel
                  </button>
                  <button type="submit" disabled={memberSaving} className="btn-primary text-xs py-1 flex-1">
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setAddingMember(true)}
                className="flex items-center gap-1.5 px-2 py-1.5 w-full rounded-lg text-xs text-text-muted
                           hover:bg-white/5 hover:text-text-secondary transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add member
              </button>
            )}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-border-subtle" />

      {/* Labels */}
      <div>
        <button
          onClick={() => setLabelsOpen(o => !o)}
          className="flex items-center justify-between w-full px-1 mb-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-text-muted uppercase tracking-wider">
            <Tag className="w-3 h-3" />
            Labels
          </div>
          {labelsOpen ? <ChevronDown className="w-3 h-3 text-text-muted" /> : <ChevronRight className="w-3 h-3 text-text-muted" />}
        </button>

        {labelsOpen && (
          <div className="space-y-1">
            {labels.map(l => (
              <div key={l.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg group hover:bg-white/5 transition-colors">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: l.color }} />
                <span className="flex-1 text-xs text-text-secondary truncate">{l.name}</span>
                <button
                  onClick={() => deleteLabel(l.id)}
                  className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-red-400 transition-all"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {addingLabel ? (
              <form onSubmit={handleAddLabel} className="mt-2 space-y-2 bg-bg-card rounded-lg p-2.5 border border-border-subtle">
                <input
                  autoFocus
                  className="input-base text-xs py-1"
                  placeholder="Label name"
                  value={newLabelName}
                  onChange={e => setNewLabelName(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {LABEL_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewLabelColor(c)}
                      className="w-5 h-5 rounded-full transition-transform hover:scale-110"
                      style={{
                        backgroundColor: c,
                        boxShadow: newLabelColor === c ? `0 0 0 2px #0D0D12, 0 0 0 3px ${c}` : 'none',
                      }}
                    />
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => setAddingLabel(false)} className="btn-ghost text-xs py-1 flex-1">
                    Cancel
                  </button>
                  <button type="submit" disabled={labelSaving} className="btn-primary text-xs py-1 flex-1">
                    Add
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setAddingLabel(true)}
                className="flex items-center gap-1.5 px-2 py-1.5 w-full rounded-lg text-xs text-text-muted
                           hover:bg-white/5 hover:text-text-secondary transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add label
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
