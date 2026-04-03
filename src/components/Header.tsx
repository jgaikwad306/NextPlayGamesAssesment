import { Search, SlidersHorizontal, X, CheckCircle2, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useBoard } from '../context/BoardContext'
import { useTheme } from '../context/ThemeContext'
import type { Priority } from '../types'
import { PRIORITY_CONFIG } from '../types'
import { Avatar } from './Avatar'

export function Header() {
  const { tasks, filter, setFilter, teamMembers, labels } = useBoard()
  const { theme, toggleTheme } = useTheme()
  const [showFilters, setShowFilters] = useState(false)

  const total   = tasks.length
  const done    = tasks.filter(t => t.status === 'done').length
  const overdue = tasks.filter(t => {
    if (!t.due_date || t.status === 'done') return false
    return new Date(t.due_date) < new Date(new Date().toDateString())
  }).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0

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
      className="flex-shrink-0 relative z-40"
      style={{
        background:           'var(--c-header-bg)',
        borderBottom:         '1px solid var(--c-header-border)',
        backdropFilter:       'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        boxShadow:            '0 1px 0 rgba(37,99,235,0.12), 0 4px 24px rgba(0,0,0,0.3)',
      }}
    >
      <div className="flex items-center gap-3 px-5 h-[52px]">
        {/* Logo */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{
              background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
              boxShadow:  '0 2px 14px rgba(37,99,235,0.50), inset 0 1px 0 rgba(255,255,255,0.22)',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1.5" y="3.5" width="2.5" height="7" rx="1.25" fill="white" fillOpacity="0.95"/>
              <rect x="5.75" y="5" width="2.5" height="5.5" rx="1.25" fill="white" fillOpacity="0.75"/>
              <rect x="10" y="2" width="2.5" height="10" rx="1.25" fill="white" fillOpacity="0.5"/>
            </svg>
          </div>
          <span className="text-[14px] font-bold text-text-primary tracking-tight">Planify</span>
        </div>

        <div className="w-px h-5 flex-shrink-0" style={{ background: 'var(--c-border-subtle)' }} />

        {/* Search */}
        <div className="relative w-52">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted pointer-events-none" />
          <input
            className="w-full pl-8 pr-8 py-1.5 rounded-lg text-[13px] text-text-primary placeholder-text-muted
                       transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-accent/25"
            style={{ background: 'var(--c-input-bg)', border: '1px solid var(--c-input-border)' }}
            placeholder="Search tasks…"
            value={filter.search}
            onChange={e => setFilter({ ...filter, search: e.target.value })}
          />
          {filter.search && (
            <button
              onClick={() => setFilter({ ...filter, search: '' })}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex-1" />

        {/* Stats */}
        <div className="hidden md:flex items-center gap-2">
          {total > 0 && (
            <div
              className="flex items-center gap-2 px-3 py-1 rounded-full"
              style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.22)' }}
            >
              <div
                className="relative w-20 h-1.5 rounded-full overflow-hidden"
                style={{ background: 'rgba(37,99,235,0.12)' }}
              >
                <div
                  className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
                  style={{
                    width:      `${pct}%`,
                    background: 'linear-gradient(to right, #3B82F6, #93C5FD)',
                    boxShadow:  '0 0 8px rgba(37,99,235,0.6)',
                  }}
                />
              </div>
              <span className="text-[12px] font-bold tabular-nums" style={{ color: '#93C5FD' }}>{pct}%</span>
            </div>
          )}

          <span className="stat-pill">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--c-text-muted)' }} />
            {total} task{total !== 1 ? 's' : ''}
          </span>

          {done > 0 && (
            <span className="stat-pill" style={{ color: '#10B981', borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.07)' }}>
              <CheckCircle2 className="w-3 h-3" />
              {done} done
            </span>
          )}

          {overdue > 0 && (
            <span className="stat-pill" style={{ color: '#F43F5E', borderColor: 'rgba(244,63,94,0.2)', background: 'rgba(244,63,94,0.07)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              {overdue} overdue
            </span>
          )}
        </div>

        <div className="w-px h-5 flex-shrink-0" style={{ background: 'var(--c-border-subtle)' }} />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="btn-ghost p-1.5 rounded-lg"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark'
            ? <Sun className="w-4 h-4" />
            : <Moon className="w-4 h-4" />
          }
        </button>

        <div className="w-px h-5 flex-shrink-0" style={{ background: 'var(--c-border-subtle)' }} />

        {/* Filter */}
        <div className="relative">
          <button
            onClick={() => setShowFilters(o => !o)}
            className={`btn-ghost text-[13px] relative ${hasActiveFilters ? 'text-accent' : ''}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter</span>
            {hasActiveFilters && (
              <span
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border-2"
                style={{ background: '#6366F1', borderColor: 'var(--c-bg-base)' }}
              />
            )}
          </button>

          {showFilters && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowFilters(false)} />
              <div
                className="absolute right-0 top-full mt-2 z-30 p-4 space-y-4 animate-slide-up"
                style={{
                  width:     '272px',
                  background: 'var(--c-modal-bg)',
                  border:    '1px solid var(--c-modal-border)',
                  borderRadius: '14px',
                  boxShadow: '0 28px 72px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.2)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-text-primary">Filter by</span>
                  {hasActiveFilters && (
                    <button onClick={clearAll} className="text-[11px] font-semibold text-accent hover:text-accent-hover transition-colors">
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
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all"
                          style={{
                            background:   active ? val.color + '20' : 'var(--c-item-bg)',
                            color:        active ? val.color : 'var(--c-text-muted)',
                            border:      `1px solid ${active ? val.color + '45' : 'transparent'}`,
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: val.color }} />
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
                              background:  l.color + (active ? '28' : '10'),
                              color:       l.color,
                              borderColor: l.color + (active ? '55' : '22'),
                              opacity:     active ? 1 : 0.65,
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
                            className="flex items-center gap-2.5 w-full px-2 py-1.5 rounded-lg text-[12px] font-medium transition-all"
                            style={{
                              background: active ? m.color + '12' : 'transparent',
                              color:      active ? m.color : 'var(--c-text-muted)',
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
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
