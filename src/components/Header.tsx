import { Search, SlidersHorizontal, X } from 'lucide-react'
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
    setFilter({ ...filter, priorities: filter.priorities.includes(p) ? filter.priorities.filter(x => x !== p) : [...filter.priorities, p] })

  const toggleLabel = (id: string) =>
    setFilter({ ...filter, labelIds: filter.labelIds.includes(id) ? filter.labelIds.filter(x => x !== id) : [...filter.labelIds, id] })

  const toggleAssignee = (id: string) =>
    setFilter({ ...filter, assigneeIds: filter.assigneeIds.includes(id) ? filter.assigneeIds.filter(x => x !== id) : [...filter.assigneeIds, id] })

  const clearAll = () => setFilter({ search: '', priorities: [], labelIds: [], assigneeIds: [] })

  return (
    <header
      className="flex-shrink-0 flex items-center gap-4 px-5 h-12"
      style={{
        background: 'rgba(7,7,15,0.9)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #6366F1 0%, #4F52D9 100%)', boxShadow: '0 0 12px rgba(99,102,241,0.4)' }}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <rect x="1" y="3" width="2.5" height="7" rx="1" fill="white" opacity="0.95"/>
            <rect x="5" y="4.5" width="2.5" height="5.5" rx="1" fill="white" opacity="0.7"/>
            <rect x="9" y="2" width="2.5" height="9" rx="1" fill="white" opacity="0.45"/>
          </svg>
        </div>
        <span className="text-[13px] font-bold text-text-primary tracking-tight">Planify</span>
      </div>

      {/* Divider */}
      <div className="w-px h-4 bg-border-subtle" />

      {/* Search */}
      <div className="flex-1 max-w-xs relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
        <input
          className="w-full pl-8 pr-3 py-1.5 rounded-lg text-[13px] text-text-primary placeholder-text-muted
                     bg-white/[0.04] border border-border-subtle
                     focus:outline-none focus:ring-1 focus:ring-accent/40 focus:border-accent/40 focus:bg-white/[0.06]
                     transition-all duration-150"
          placeholder="Search tasks…"
          value={filter.search}
          onChange={e => setFilter({ ...filter, search: e.target.value })}
        />
        {filter.search && (
          <button onClick={() => setFilter({ ...filter, search: '' })} className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Stats */}
      <div className="hidden md:flex items-center gap-2">
        <span className="stat-pill">
          <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
          {total} tasks
        </span>
        {done > 0 && (
          <span className="stat-pill" style={{ color: '#10B981', borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.06)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {done} done
          </span>
        )}
        {overdue > 0 && (
          <span className="stat-pill" style={{ color: '#F43F5E', borderColor: 'rgba(244,63,94,0.2)', background: 'rgba(244,63,94,0.06)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            {overdue} overdue
          </span>
        )}
      </div>

      {/* Divider */}
      <div className="w-px h-4 bg-border-subtle" />

      {/* Filter */}
      <div className="relative">
        <button
          onClick={() => setShowFilters(o => !o)}
          className={`btn-ghost text-[13px] relative ${hasActiveFilters ? 'text-accent' : ''}`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filter</span>
          {hasActiveFilters && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-accent" />}
        </button>

        {showFilters && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setShowFilters(false)} />
            <div
              className="absolute right-0 top-full mt-2 w-64 z-30 p-3.5 space-y-4 animate-slide-up"
              style={{
                background: '#0E0E1C',
                border: '1px solid rgba(255,255,255,0.09)',
                borderRadius: '12px',
                boxShadow: '0 24px 60px rgba(0,0,0,0.7)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-text-primary">Filter</span>
                {hasActiveFilters && (
                  <button onClick={clearAll} className="text-[11px] font-medium text-accent hover:text-accent-hover transition-colors">
                    Clear all
                  </button>
                )}
              </div>

              {/* Priority */}
              <div>
                <p className="section-label mb-2">Priority</p>
                <div className="flex gap-1.5">
                  {(Object.entries(PRIORITY_CONFIG) as [Priority, typeof PRIORITY_CONFIG[Priority]][]).map(([key, val]) => {
                    const active = filter.priorities.includes(key)
                    return (
                      <button
                        key={key}
                        onClick={() => togglePriority(key)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all"
                        style={{
                          backgroundColor: active ? val.color + '20' : 'rgba(255,255,255,0.04)',
                          color: active ? val.color : '#8A8AA8',
                          border: `1px solid ${active ? val.color + '40' : 'transparent'}`,
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: val.color }} />
                        {val.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {labels.length > 0 && (
                <div>
                  <p className="section-label mb-2">Labels</p>
                  <div className="flex flex-wrap gap-1.5">
                    {labels.map(l => {
                      const active = filter.labelIds.includes(l.id)
                      return (
                        <button
                          key={l.id}
                          onClick={() => toggleLabel(l.id)}
                          className="badge border transition-all"
                          style={{
                            backgroundColor: l.color + (active ? '28' : '0f'),
                            color: l.color,
                            borderColor: l.color + (active ? '55' : '22'),
                            opacity: active ? 1 : 0.6,
                          }}
                        >
                          {l.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {teamMembers.length > 0 && (
                <div>
                  <p className="section-label mb-2">Assignees</p>
                  <div className="space-y-0.5">
                    {teamMembers.map(m => {
                      const active = filter.assigneeIds.includes(m.id)
                      return (
                        <button
                          key={m.id}
                          onClick={() => toggleAssignee(m.id)}
                          className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                          style={{
                            backgroundColor: active ? m.color + '14' : 'transparent',
                            color: active ? m.color : '#8A8AA8',
                          }}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                          {m.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  )
}
