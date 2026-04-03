import {
  createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode
} from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import type { Task, TeamMember, Label, Comment, ActivityLog, Column, Status, Priority, FilterState } from '../types'
import { COLUMNS } from '../types'

interface BoardContextValue {
  tasks: Task[]
  teamMembers: TeamMember[]
  labels: Label[]
  columns: Column[]
  loading: boolean
  error: string | null
  filter: FilterState
  setFilter: (f: FilterState) => void
  filteredTasks: Task[]
  createColumn: (title: string, color: string) => void
  deleteColumn: (id: string) => void
  reorderColumns: (activeId: string, overId: string) => void
  createTask: (data: {
    title: string; description?: string; priority?: Priority
    due_date?: string | null; status?: Status; assigneeIds?: string[]; labelIds?: string[]
  }) => Promise<void>
  updateTask: (id: string, data: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'due_date' | 'status'>>) => Promise<void>
  moveTask: (taskId: string, newStatus: Status) => Promise<void>
  reorderTasks: (activeId: string, overId: string, status: Status) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  setTaskAssignees: (taskId: string, memberIds: string[]) => Promise<void>
  setTaskLabels: (taskId: string, labelIds: string[]) => Promise<void>
  getComments: (taskId: string) => Promise<Comment[]>
  addComment: (taskId: string, content: string) => Promise<void>
  deleteComment: (commentId: string) => Promise<void>
  getActivity: (taskId: string) => Promise<ActivityLog[]>
  createTeamMember: (name: string, color: string) => Promise<void>
  deleteTeamMember: (id: string) => Promise<void>
  createLabel: (name: string, color: string) => Promise<void>
  deleteLabel: (id: string) => Promise<void>
}

const BoardContext = createContext<BoardContextValue | null>(null)

export function BoardProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [tasks, setTasks]             = useState<Task[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [labels, setLabels]           = useState<Label[]>([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [filter, setFilter]           = useState<FilterState>({ search: '', priorities: [], labelIds: [], assigneeIds: [] })
  const [columns, setColumns]         = useState<Column[]>(() => {
    try {
      const saved = localStorage.getItem('planify_columns')
      return saved ? JSON.parse(saved) : COLUMNS
    } catch { return COLUMNS }
  })

  // Keep a ref to the latest tasks so real-time callbacks can read them without stale closures
  const tasksRef = useRef<Task[]>([])
  tasksRef.current = tasks

  // ── Fetch (full load with spinner) ──────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      await _loadData()
    } catch (err: any) {
      setError(err.message ?? 'Failed to load board data')
    } finally {
      setLoading(false)
    }
  }, [user])

  // ── Silent refresh (no spinner — used by real-time subscription) ────────────
  const silentRefresh = useCallback(async () => {
    if (!user) return
    try { await _loadData() } catch { /* silent */ }
  }, [user])

  const _loadData = async () => {
    if (!user) return
    const [tasksRes, membersRes, labelsRes] = await Promise.all([
      supabase
        .from('tasks')
        .select('*, task_assignees ( member_id, team_members(*) ), task_labels ( label_id, labels(*) )')
        .eq('user_id', user.id)
        .order('position', { ascending: true }),
      supabase.from('team_members').select('*').eq('user_id', user.id).order('created_at'),
      supabase.from('labels').select('*').eq('user_id', user.id).order('created_at'),
    ])
    if (tasksRes.error)   throw tasksRes.error
    if (membersRes.error) throw membersRes.error
    if (labelsRes.error)  throw labelsRes.error

    const formattedTasks: Task[] = (tasksRes.data ?? []).map((t: any) => ({
      ...t,
      assignees: (t.task_assignees ?? []).map((a: any) => a.team_members).filter(Boolean),
      labels:    (t.task_labels    ?? []).map((l: any) => l.labels).filter(Boolean),
    }))
    setTasks(formattedTasks)
    setTeamMembers(membersRes.data ?? [])
    setLabels(labelsRes.data ?? [])
  }

  // ── Initial load + real-time subscription ───────────────────────────────────
  useEffect(() => {
    if (!user) return
    fetchAll()

    // Debounce rapid real-time events into a single refresh
    let debounce: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(debounce)
      debounce = setTimeout(silentRefresh, 250)
    }

    const channel = supabase
      .channel(`board:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks',         filter: `user_id=eq.${user.id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'team_members',  filter: `user_id=eq.${user.id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'labels',        filter: `user_id=eq.${user.id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_assignees' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_labels'    }, refresh)
      .subscribe()

    return () => {
      clearTimeout(debounce)
      supabase.removeChannel(channel)
    }
  }, [user])

  // ── Activity helper ──────────────────────────────────────────────────────────
  const logActivity = async (taskId: string, action: string, details: Record<string, unknown> = {}) => {
    if (!user) return
    await supabase.from('activity_log').insert({ task_id: taskId, action, details, user_id: user.id })
  }

  // ── createTask ───────────────────────────────────────────────────────────────
  const createTask = async (data: {
    title: string; description?: string; priority?: Priority
    due_date?: string | null; status?: Status; assigneeIds?: string[]; labelIds?: string[]
  }) => {
    if (!user) return
    const targetStatus = data.status ?? 'todo'
    const maxPos = tasks.filter(t => t.status === targetStatus).reduce((m, t) => Math.max(m, t.position), 0)
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({ title: data.title, description: data.description ?? null, priority: data.priority ?? 'normal', due_date: data.due_date ?? null, status: targetStatus, user_id: user.id, position: maxPos + 1 })
      .select().single()
    if (error) throw error

    // Optimistically add the new task to local state immediately
    const selectedAssignees = data.assigneeIds?.length
      ? teamMembers.filter(m => data.assigneeIds!.includes(m.id))
      : []
    const selectedLabels = data.labelIds?.length
      ? labels.filter(l => data.labelIds!.includes(l.id))
      : []
    const newTask: Task = { ...task, assignees: selectedAssignees, labels: selectedLabels }
    setTasks(prev => [...prev, newTask])

    if (data.assigneeIds?.length)
      await supabase.from('task_assignees').insert(data.assigneeIds.map(mid => ({ task_id: task.id, member_id: mid })))
    if (data.labelIds?.length)
      await supabase.from('task_labels').insert(data.labelIds.map(lid => ({ task_id: task.id, label_id: lid })))
    await logActivity(task.id, 'created', { title: data.title, status: targetStatus })
  }

  // ── updateTask ───────────────────────────────────────────────────────────────
  const updateTask = async (id: string, data: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'due_date' | 'status'>>) => {
    const old = tasksRef.current.find(t => t.id === id)
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...data } : t))
    const { error } = await supabase.from('tasks').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) { setTasks(tasksRef.current); throw error }
    const changes: Record<string, unknown> = {}
    if (data.status   && old?.status   !== data.status)   changes.status   = { from: old?.status,   to: data.status }
    if (data.priority && old?.priority !== data.priority) changes.priority = { from: old?.priority, to: data.priority }
    if (data.title    && old?.title    !== data.title)    changes.title    = { from: old?.title,    to: data.title }
    if (Object.keys(changes).length) await logActivity(id, 'updated', changes)
  }

  // ── moveTask (between columns) ───────────────────────────────────────────────
  const moveTask = async (taskId: string, newStatus: Status) => {
    const task = tasksRef.current.find(t => t.id === taskId)
    if (!task || task.status === newStatus) return
    // Optimistic
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
    const { error } = await supabase.from('tasks').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', taskId)
    if (error) { setTasks(tasksRef.current); throw error }
    await logActivity(taskId, 'moved', { from: task.status, to: newStatus })
  }

  // ── reorderTasks (within the same column) ───────────────────────────────────
  const reorderTasks = async (activeId: string, overId: string, status: Status) => {
    const columnTasks = tasksRef.current
      .filter(t => t.status === status)
      .sort((a, b) => a.position - b.position)

    const oldIndex = columnTasks.findIndex(t => t.id === activeId)
    const newIndex = columnTasks.findIndex(t => t.id === overId)
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return

    const reordered = arrayMove(columnTasks, oldIndex, newIndex)

    // Optimistic update
    setTasks(prev => {
      const others = prev.filter(t => t.status !== status)
      return [...others, ...reordered.map((t, i) => ({ ...t, position: i }))]
    })

    // Persist all new positions
    await Promise.all(
      reordered.map((task, i) =>
        supabase.from('tasks').update({ position: i }).eq('id', task.id)
      )
    )
  }

  // ── deleteTask ───────────────────────────────────────────────────────────────
  const deleteTask = async (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id))
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) { await fetchAll(); throw error }
  }

  // ── setTaskAssignees ─────────────────────────────────────────────────────────
  const setTaskAssignees = async (taskId: string, memberIds: string[]) => {
    await supabase.from('task_assignees').delete().eq('task_id', taskId)
    if (memberIds.length)
      await supabase.from('task_assignees').insert(memberIds.map(mid => ({ task_id: taskId, member_id: mid })))
    await logActivity(taskId, 'assignees_updated', { memberIds })
    await silentRefresh()
  }

  // ── setTaskLabels ────────────────────────────────────────────────────────────
  const setTaskLabels = async (taskId: string, labelIds: string[]) => {
    await supabase.from('task_labels').delete().eq('task_id', taskId)
    if (labelIds.length)
      await supabase.from('task_labels').insert(labelIds.map(lid => ({ task_id: taskId, label_id: lid })))
    await silentRefresh()
  }

  // ── Comments ─────────────────────────────────────────────────────────────────
  const getComments = async (taskId: string): Promise<Comment[]> => {
    const { data, error } = await supabase.from('comments').select('*').eq('task_id', taskId).order('created_at')
    if (error) throw error
    return data ?? []
  }

  const addComment = async (taskId: string, content: string) => {
    if (!user) return
    const { error } = await supabase.from('comments').insert({ task_id: taskId, content, user_id: user.id })
    if (error) throw error
    await logActivity(taskId, 'comment_added', { preview: content.slice(0, 60) })
  }

  const deleteComment = async (commentId: string) => {
    const { error } = await supabase.from('comments').delete().eq('id', commentId)
    if (error) throw error
  }

  // ── Activity ─────────────────────────────────────────────────────────────────
  const getActivity = async (taskId: string): Promise<ActivityLog[]> => {
    const { data, error } = await supabase.from('activity_log').select('*').eq('task_id', taskId).order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  }

  // ── Team members ─────────────────────────────────────────────────────────────
  const createTeamMember = async (name: string, color: string) => {
    if (!user) return
    const { data, error } = await supabase.from('team_members').insert({ name, color, user_id: user.id }).select().single()
    if (error) throw error
    setTeamMembers(prev => [...prev, data])
  }

  const deleteTeamMember = async (id: string) => {
    setTeamMembers(prev => prev.filter(m => m.id !== id))
    const { error } = await supabase.from('team_members').delete().eq('id', id)
    if (error) { await silentRefresh(); throw error }
  }

  // ── Labels ───────────────────────────────────────────────────────────────────
  const createLabel = async (name: string, color: string) => {
    if (!user) return
    const { data, error } = await supabase.from('labels').insert({ name, color, user_id: user.id }).select().single()
    if (error) throw error
    setLabels(prev => [...prev, data])
  }

  const deleteLabel = async (id: string) => {
    setLabels(prev => prev.filter(l => l.id !== id))
    const { error } = await supabase.from('labels').delete().eq('id', id)
    if (error) { await silentRefresh(); throw error }
  }

  // ── Columns ──────────────────────────────────────────────────────────────────
  const LOCKED_IDS = new Set(['todo', 'in_progress', 'in_review', 'done'])

  const createColumn = (title: string, color: string) => {
    const id = title.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Date.now()
    const col: Column = { id, title, color, accentColor: color + '26' }
    const next = [...columns, col]
    setColumns(next)
    localStorage.setItem('planify_columns', JSON.stringify(next))
  }

  const deleteColumn = (id: string) => {
    if (LOCKED_IDS.has(id)) return
    if (tasks.some(t => t.status === id)) return
    const next = columns.filter(c => c.id !== id)
    setColumns(next)
    localStorage.setItem('planify_columns', JSON.stringify(next))
  }

  const reorderColumns = (activeId: string, overId: string) => {
    setColumns(prev => {
      const oldIndex = prev.findIndex(c => c.id === activeId)
      const newIndex = prev.findIndex(c => c.id === overId)
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return prev
      const next = arrayMove(prev, oldIndex, newIndex)
      localStorage.setItem('planify_columns', JSON.stringify(next))
      return next
    })
  }

  // ── Filtered tasks ────────────────────────────────────────────────────────────
  const filteredTasks = tasks.filter(task => {
    if (filter.search      && !task.title.toLowerCase().includes(filter.search.toLowerCase())) return false
    if (filter.priorities.length && !filter.priorities.includes(task.priority))               return false
    if (filter.labelIds.length   && !filter.labelIds.some(id => task.labels.some(l => l.id === id)))     return false
    if (filter.assigneeIds.length && !filter.assigneeIds.some(id => task.assignees.some(a => a.id === id))) return false
    return true
  })

  return (
    <BoardContext.Provider value={{
      tasks, teamMembers, labels, columns, loading, error, filter, setFilter, filteredTasks,
      createTask, updateTask, moveTask, reorderTasks, deleteTask, setTaskAssignees, setTaskLabels,
      getComments, addComment, deleteComment, getActivity,
      createTeamMember, deleteTeamMember, createLabel, deleteLabel,
      createColumn, deleteColumn, reorderColumns,
    }}>
      {children}
    </BoardContext.Provider>
  )
}

export function useBoard() {
  const ctx = useContext(BoardContext)
  if (!ctx) throw new Error('useBoard must be used within BoardProvider')
  return ctx
}
