import {
  createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode
} from 'react'
import { supabase, isDemoMode } from '../lib/supabase'
import { useAuth } from './AuthContext'
import type { Task, TeamMember, Label, Comment, ActivityLog, Status, Priority, FilterState } from '../types'

// ── Demo storage helpers (localStorage) ──────────────────────────────────────
function demoLoad<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem('planify_' + key) ?? 'null') ?? fallback }
  catch { return fallback }
}
function demoSave<T>(key: string, val: T) {
  localStorage.setItem('planify_' + key, JSON.stringify(val))
}
function uuid() {
  return crypto.randomUUID()
}
function now() {
  return new Date().toISOString()
}

interface BoardContextValue {
  tasks: Task[]
  teamMembers: TeamMember[]
  labels: Label[]
  loading: boolean
  error: string | null
  filter: FilterState
  setFilter: (f: FilterState) => void
  filteredTasks: Task[]
  createTask: (data: {
    title: string; description?: string; priority?: Priority
    due_date?: string | null; status?: Status; assigneeIds?: string[]; labelIds?: string[]
  }) => Promise<void>
  updateTask: (id: string, data: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'due_date' | 'status'>>) => Promise<void>
  moveTask: (taskId: string, newStatus: Status) => Promise<void>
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
  const [tasks, setTasks] = useState<Task[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [labels, setLabels] = useState<Label[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterState>({ search: '', priorities: [], labelIds: [], assigneeIds: [] })

  // ── Demo mode refs (comments & activity stored by task id) ───────────────────
  const demoComments = useRef<Record<string, Comment[]>>(demoLoad('comments', {}))
  const demoActivity = useRef<Record<string, ActivityLog[]>>(demoLoad('activity', {}))

  // ── Persist demo tasks/members/labels to localStorage ────────────────────────
  const persistDemo = useCallback((t: Task[], m: TeamMember[], l: Label[]) => {
    demoSave('tasks', t)
    demoSave('members', m)
    demoSave('labels', l)
  }, [])

  // ── Initial load ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return

    if (isDemoMode) {
      const t = demoLoad<Task[]>('tasks', [])
      const m = demoLoad<TeamMember[]>('members', [])
      const l = demoLoad<Label[]>('labels', [])
      setTasks(t)
      setTeamMembers(m)
      setLabels(l)
      setLoading(false)
      return
    }

    fetchAll()
  }, [user])

  // ── Supabase fetch ───────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    if (!user || isDemoMode) return
    setLoading(true)
    setError(null)
    try {
      const [tasksRes, membersRes, labelsRes] = await Promise.all([
        supabase
          .from('tasks')
          .select('*, task_assignees ( member_id, team_members(*) ), task_labels ( label_id, labels(*) )')
          .eq('user_id', user.id)
          .order('position', { ascending: true }),
        supabase.from('team_members').select('*').eq('user_id', user.id).order('created_at'),
        supabase.from('labels').select('*').eq('user_id', user.id).order('created_at'),
      ])
      if (tasksRes.error) throw tasksRes.error
      if (membersRes.error) throw membersRes.error
      if (labelsRes.error) throw labelsRes.error

      const formattedTasks: Task[] = (tasksRes.data ?? []).map((t: any) => ({
        ...t,
        assignees: (t.task_assignees ?? []).map((a: any) => a.team_members).filter(Boolean),
        labels: (t.task_labels ?? []).map((l: any) => l.labels).filter(Boolean),
      }))
      setTasks(formattedTasks)
      setTeamMembers(membersRes.data ?? [])
      setLabels(labelsRes.data ?? [])
    } catch (err: any) {
      setError(err.message ?? 'Failed to load board data')
    } finally {
      setLoading(false)
    }
  }, [user])

  // ── Activity helper ──────────────────────────────────────────────────────────
  const logActivity = async (taskId: string, action: string, details: Record<string, unknown> = {}) => {
    if (!user) return
    const entry: ActivityLog = { id: uuid(), task_id: taskId, action, details, user_id: user.id, created_at: now() }
    if (isDemoMode) {
      const updated = { ...demoActivity.current, [taskId]: [entry, ...(demoActivity.current[taskId] ?? [])] }
      demoActivity.current = updated
      demoSave('activity', updated)
      return
    }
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

    if (isDemoMode) {
      const allMembers = demoLoad<TeamMember[]>('members', [])
      const allLabels = demoLoad<Label[]>('labels', [])
      const assignees = allMembers.filter(m => data.assigneeIds?.includes(m.id))
      const taskLabels = allLabels.filter(l => data.labelIds?.includes(l.id))
      const newTask: Task = {
        id: uuid(), title: data.title, description: data.description ?? null,
        status: targetStatus, priority: data.priority ?? 'normal',
        due_date: data.due_date ?? null, position: maxPos + 1,
        user_id: user.id, created_at: now(), updated_at: now(),
        assignees, labels: taskLabels,
      }
      const updated = [...tasks, newTask]
      setTasks(updated)
      persistDemo(updated, teamMembers, labels)
      await logActivity(newTask.id, 'created', { title: data.title, status: targetStatus })
      return
    }

    const { data: task, error } = await supabase
      .from('tasks')
      .insert({
        title: data.title, description: data.description ?? null,
        priority: data.priority ?? 'normal', due_date: data.due_date ?? null,
        status: targetStatus, user_id: user.id, position: maxPos + 1,
      })
      .select().single()
    if (error) throw error
    if (data.assigneeIds?.length)
      await supabase.from('task_assignees').insert(data.assigneeIds.map(mid => ({ task_id: task.id, member_id: mid })))
    if (data.labelIds?.length)
      await supabase.from('task_labels').insert(data.labelIds.map(lid => ({ task_id: task.id, label_id: lid })))
    await logActivity(task.id, 'created', { title: data.title, status: targetStatus })
    await fetchAll()
  }

  // ── updateTask ───────────────────────────────────────────────────────────────
  const updateTask = async (id: string, data: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'due_date' | 'status'>>) => {
    const old = tasks.find(t => t.id === id)
    if (isDemoMode) {
      const updated = tasks.map(t => t.id === id ? { ...t, ...data, updated_at: now() } : t)
      setTasks(updated)
      persistDemo(updated, teamMembers, labels)
      const changes: Record<string, unknown> = {}
      if (data.status && old?.status !== data.status) changes.status = { from: old?.status, to: data.status }
      if (data.priority && old?.priority !== data.priority) changes.priority = { from: old?.priority, to: data.priority }
      if (data.title && old?.title !== data.title) changes.title = { from: old?.title, to: data.title }
      if (Object.keys(changes).length) await logActivity(id, 'updated', changes)
      return
    }
    const { error } = await supabase.from('tasks').update({ ...data, updated_at: now() }).eq('id', id)
    if (error) throw error
    const changes: Record<string, unknown> = {}
    if (data.status && old?.status !== data.status) changes.status = { from: old?.status, to: data.status }
    if (data.priority && old?.priority !== data.priority) changes.priority = { from: old?.priority, to: data.priority }
    if (data.title && old?.title !== data.title) changes.title = { from: old?.title, to: data.title }
    if (Object.keys(changes).length) await logActivity(id, 'updated', changes)
    await fetchAll()
  }

  // ── moveTask ─────────────────────────────────────────────────────────────────
  const moveTask = async (taskId: string, newStatus: Status) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task || task.status === newStatus) return
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
    if (isDemoMode) {
      const updated = tasks.map(t => t.id === taskId ? { ...t, status: newStatus, updated_at: now() } : t)
      persistDemo(updated, teamMembers, labels)
      await logActivity(taskId, 'moved', { from: task.status, to: newStatus })
      return
    }
    const { error } = await supabase.from('tasks').update({ status: newStatus, updated_at: now() }).eq('id', taskId)
    if (error) { setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: task.status } : t)); throw error }
    await logActivity(taskId, 'moved', { from: task.status, to: newStatus })
  }

  // ── deleteTask ───────────────────────────────────────────────────────────────
  const deleteTask = async (id: string) => {
    const updated = tasks.filter(t => t.id !== id)
    setTasks(updated)
    if (isDemoMode) { persistDemo(updated, teamMembers, labels); return }
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) { await fetchAll(); throw error }
  }

  // ── setTaskAssignees ─────────────────────────────────────────────────────────
  const setTaskAssignees = async (taskId: string, memberIds: string[]) => {
    if (isDemoMode) {
      const assignees = teamMembers.filter(m => memberIds.includes(m.id))
      const updated = tasks.map(t => t.id === taskId ? { ...t, assignees } : t)
      setTasks(updated)
      persistDemo(updated, teamMembers, labels)
      await logActivity(taskId, 'assignees_updated', { memberIds })
      return
    }
    await supabase.from('task_assignees').delete().eq('task_id', taskId)
    if (memberIds.length)
      await supabase.from('task_assignees').insert(memberIds.map(mid => ({ task_id: taskId, member_id: mid })))
    await logActivity(taskId, 'assignees_updated', { memberIds })
    await fetchAll()
  }

  // ── setTaskLabels ────────────────────────────────────────────────────────────
  const setTaskLabels = async (taskId: string, labelIds: string[]) => {
    if (isDemoMode) {
      const taskLabels = labels.filter(l => labelIds.includes(l.id))
      const updated = tasks.map(t => t.id === taskId ? { ...t, labels: taskLabels } : t)
      setTasks(updated)
      persistDemo(updated, teamMembers, labels)
      return
    }
    await supabase.from('task_labels').delete().eq('task_id', taskId)
    if (labelIds.length)
      await supabase.from('task_labels').insert(labelIds.map(lid => ({ task_id: taskId, label_id: lid })))
    await fetchAll()
  }

  // ── Comments ─────────────────────────────────────────────────────────────────
  const getComments = async (taskId: string): Promise<Comment[]> => {
    if (isDemoMode) return demoComments.current[taskId] ?? []
    const { data, error } = await supabase.from('comments').select('*').eq('task_id', taskId).order('created_at')
    if (error) throw error
    return data ?? []
  }

  const addComment = async (taskId: string, content: string) => {
    if (!user) return
    if (isDemoMode) {
      const c: Comment = { id: uuid(), task_id: taskId, content, user_id: user.id, created_at: now() }
      const updated = { ...demoComments.current, [taskId]: [...(demoComments.current[taskId] ?? []), c] }
      demoComments.current = updated
      demoSave('comments', updated)
      await logActivity(taskId, 'comment_added', { preview: content.slice(0, 60) })
      return
    }
    const { error } = await supabase.from('comments').insert({ task_id: taskId, content, user_id: user.id })
    if (error) throw error
    await logActivity(taskId, 'comment_added', { preview: content.slice(0, 60) })
  }

  const deleteComment = async (commentId: string) => {
    if (isDemoMode) {
      const updated: Record<string, Comment[]> = {}
      for (const [tid, cs] of Object.entries(demoComments.current))
        updated[tid] = cs.filter(c => c.id !== commentId)
      demoComments.current = updated
      demoSave('comments', updated)
      return
    }
    const { error } = await supabase.from('comments').delete().eq('id', commentId)
    if (error) throw error
  }

  // ── Activity ─────────────────────────────────────────────────────────────────
  const getActivity = async (taskId: string): Promise<ActivityLog[]> => {
    if (isDemoMode) return demoActivity.current[taskId] ?? []
    const { data, error } = await supabase.from('activity_log').select('*').eq('task_id', taskId).order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  }

  // ── Team members ─────────────────────────────────────────────────────────────
  const createTeamMember = async (name: string, color: string) => {
    if (!user) return
    if (isDemoMode) {
      const m: TeamMember = { id: uuid(), name, color, user_id: user.id, created_at: now() }
      const updated = [...teamMembers, m]
      setTeamMembers(updated)
      persistDemo(tasks, updated, labels)
      return
    }
    const { error } = await supabase.from('team_members').insert({ name, color, user_id: user.id })
    if (error) throw error
    await fetchAll()
  }

  const deleteTeamMember = async (id: string) => {
    if (isDemoMode) {
      const updated = teamMembers.filter(m => m.id !== id)
      setTeamMembers(updated)
      const updatedTasks = tasks.map(t => ({ ...t, assignees: t.assignees.filter(a => a.id !== id) }))
      setTasks(updatedTasks)
      persistDemo(updatedTasks, updated, labels)
      return
    }
    const { error } = await supabase.from('team_members').delete().eq('id', id)
    if (error) throw error
    await fetchAll()
  }

  // ── Labels ───────────────────────────────────────────────────────────────────
  const createLabel = async (name: string, color: string) => {
    if (!user) return
    if (isDemoMode) {
      const l: Label = { id: uuid(), name, color, user_id: user.id, created_at: now() }
      const updated = [...labels, l]
      setLabels(updated)
      persistDemo(tasks, teamMembers, updated)
      return
    }
    const { error } = await supabase.from('labels').insert({ name, color, user_id: user.id })
    if (error) throw error
    await fetchAll()
  }

  const deleteLabel = async (id: string) => {
    if (isDemoMode) {
      const updated = labels.filter(l => l.id !== id)
      setLabels(updated)
      const updatedTasks = tasks.map(t => ({ ...t, labels: t.labels.filter(l => l.id !== id) }))
      setTasks(updatedTasks)
      persistDemo(updatedTasks, teamMembers, updated)
      return
    }
    const { error } = await supabase.from('labels').delete().eq('id', id)
    if (error) throw error
    await fetchAll()
  }

  // ── Filtered tasks ────────────────────────────────────────────────────────────
  const filteredTasks = tasks.filter(task => {
    if (filter.search && !task.title.toLowerCase().includes(filter.search.toLowerCase())) return false
    if (filter.priorities.length && !filter.priorities.includes(task.priority)) return false
    if (filter.labelIds.length && !filter.labelIds.some(id => task.labels.some(l => l.id === id))) return false
    if (filter.assigneeIds.length && !filter.assigneeIds.some(id => task.assignees.some(a => a.id === id))) return false
    return true
  })

  return (
    <BoardContext.Provider value={{
      tasks, teamMembers, labels, loading, error, filter, setFilter, filteredTasks,
      createTask, updateTask, moveTask, deleteTask, setTaskAssignees, setTaskLabels,
      getComments, addComment, deleteComment, getActivity,
      createTeamMember, deleteTeamMember, createLabel, deleteLabel,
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
