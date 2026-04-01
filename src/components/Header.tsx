import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useBoard } from '../context/BoardContext'
import type { Priority } from '../types'
import { PRIORITY_CONFIG } from '../types'

export function Header() {
  const { tasks, filter, setFilter, teamMembers, labels } = useBoard()
  const [showFilters, setShowFilters] = useState(false)

  const total = tasks.length
  const done = tasks.filter(t => t.status === 'done').length
  const overdue = tasks.filter(t => {
    if (!t.due_date || t.status === 'done') return false
    return new Date(t.due_date) < new Date(new Date().toDateString())
  }).length

  const hasActiveFilters = filter.priorities.length > 0 || filter.labelIds.length > 0 || filter.assigneeIds.length > 0

  const togglePriority = (p: Priority) =>
    setFilter({
      ...filter,
      priorities: filter.priorities.includes(p)
        ? filter.priorities.filter(x => x !== p)
        : [...filter.priorities, p],
    })

  const toggleLabel = (id: string) =>
    setFilter({
      ...filter,
      labelIds: filter.labelIds.includes(id)
        ? filter.labelIds.filter(x => x !== id)
        : [...filter.labelIds, id],
    })

  const toggleAssignee = (id: string) =>
    setFilter({
      ...filter,
      assigneeIds: filter.assigneeIds.includes(id)
        ? filter.assigneeIds.filter(x => x !== id)
        : [...filter.assigneeIds, id],
    })

  const clearAll = () => setFilter({ search: '', priorities: [], labelIds: [], assigneeIds: [] })

  return (
    <header className="flex-shrink-0 border-b border-border-subtle bg-bg-surface">
      <div className="flex items-center justify-between px-6 py-3.5">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="4" width="3" height="8" rx="1" fill="white" opacity="0.9"/>
              <rect x="6.5" y="5.5" width="3" height="6.5" rx="1" fill="white" opacity="0.7"/>
              <rect x="11" y="3" width="3" height="10" rx="1" fill="white" opacity="0.5"/>
            </svg>
          </div>
          <span className="text-sm font-bold text-text-primary tracking-tight">Planify</span>
        </div>

        {/* Search */}
        <div className="flex-1 max-w-sm mx-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
            <input
              className="input-base pl-9 py-1.5 text-sm"
              placeholder="Search tasks..."
              value={filter.search}
              onChange={e => setFilter({ ...filter, search: e.target.value })}
            />
            {filter.search && (
              <button
                onClick={() => setFilter({ ...filter, search: '' })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Stats + Filters */}
        <div className="flex items-center gap-3">
          {/* Stats */}
          <div className="hidden md:flex items-center gap-3 text-xs text-text-muted">
            <span className="flex items-center gap-1">
              <span className="font-semibold text-text-secondary">{total}</span> tasks
            </span>
            <span className="flex items-center gap-1">
              <span className="font-semibold text-emerald-400">{done}</span> done
            </span>
            {overdue > 0 && (
              <span className="flex items-center gap-1">
                <span className="font-semibold text-red-400">{overdue}</span> overdue
              </span>
            )}
          </div>

          {/* Filter button */}
          <div className="relative">
            <button
              onClick={() => setShowFilters(o => !o)}
              className={`btn-ghost relative ${hasActiveFilters ? 'text-accent' : ''}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {hasActiveFilters && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-accent" />
              )}
            </button>

            {showFilters && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-bg-surface border border-border-default rounded-xl shadow-modal z-30 p-4 space-y-4 animate-scale-in">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-text-primary">Filters</span>
                  {hasActiveFilters && (
                    <button onClick={clearAll} className="text-xs text-accent hover:text-accent-hover">
                      Clear all
                    </button>
                  )}
                </div>

                {/* Priority */}
                <div>
                  <p className="text-xs text-text-muted font-medium mb-2">Priority</p>
                  <div className="flex gap-2">
                    {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([key, val]) => {
                      const active = filter.priorities.includes(key)
                      return (
                        <button
                          key={key}
                          onClick={() => togglePriority(key)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all
                            ${active ? 'ring-1' : 'bg-white/5 text-text-muted hover:text-text-secondary'}`}
                          style={active ? { backgroundColor: val.color + '22', color: val.color, boxShadow: `0 0 0 1px ${val.color}55` } : {}}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: val.color }} />
                          {val.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Labels */}
                {labels.length > 0 && (
                  <div>
                    <p className="text-xs text-text-muted font-medium mb-2">Labels</p>
                    <div className="flex flex-wrap gap-1.5">
                      {labels.map(l => {
                        const active = filter.labelIds.includes(l.id)
                        return (
                          <button
                            key={l.id}
                            onClick={() => toggleLabel(l.id)}
                            className="badge border transition-all"
                            style={{
                              backgroundColor: l.color + (active ? '33' : '14'),
                              color: l.color,
                              borderColor: l.color + (active ? '66' : '28'),
                              opacity: active ? 1 : 0.65,
                            }}
                          >
                            {l.name}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Assignees */}
                {teamMembers.length > 0 && (
                  <div>
                    <p className="text-xs text-text-muted font-medium mb-2">Assignees</p>
                    <div className="space-y-1">
                      {teamMembers.map(m => {
                        const active = filter.assigneeIds.includes(m.id)
                        return (
                          <button
                            key={m.id}
                            onClick={() => toggleAssignee(m.id)}
                            className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs transition-all
                              ${active ? 'bg-accent/10 text-accent' : 'text-text-secondary hover:bg-white/5'}`}
                          >
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                            {m.name}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
