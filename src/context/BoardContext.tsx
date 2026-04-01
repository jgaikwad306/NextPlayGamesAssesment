import {
  createContext, useContext, useEffect, useState, useCallback, ReactNode
} from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import type { Task, TeamMember, Label, Comment, ActivityLog, Status, Priority, FilterState } from '../types'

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

  const fetchAll = useCallback(async () => {
    if (!user) return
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

  useEffect(() => { fetchAll() }, [fetchAll])

  const logActivity = async (taskId: string, action: string, details: Record<string, unknown> = {}) => {
    if (!user) return
    await supabase.from('activity_log').insert({ task_id: taskId, action, details, user_id: user.id })
  }

  const createTask = async (data: {
    title: string; description?: string; priority?: Priority
    due_date?: string | null; status?: Status; assigneeIds?: string[]; labelIds?: string[]
  }) => {
    if (!user) return
    const targetStatus = data.status ?? 'todo'
    const maxPos = tasks.filter(t => t.status === targetStatus).reduce((m, t) => Math.max(m, t.position), 0)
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

  const updateTask = async (id: string, data: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'due_date' | 'status'>>) => {
    const old = tasks.find(t => t.id === id)
    const { error } = await supabase.from('tasks').update({ ...data, updated_at: new Date().toISOString() }).eq('id', id)
    if (error) throw error
    const changes: Record<string, unknown> = {}
    if (data.status && old?.status !== data.status) changes.status = { from: old?.status, to: data.status }
    if (data.priority && old?.priority !== data.priority) changes.priority = { from: old?.priority, to: data.priority }
    if (data.title && old?.title !== data.title) changes.title = { from: old?.title, to: data.title }
    if (Object.keys(changes).length) await logActivity(id, 'updated', changes)
    await fetchAll()
  }

  const moveTask = async (taskId: string, newStatus: Status) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task || task.status === newStatus) return
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
    const { error } = await supabase.from('tasks').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', taskId)
    if (error) {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: task.status } : t))
      throw error
    }
    await logActivity(taskId, 'moved', { from: task.status, to: newStatus })
  }

  const deleteTask = async (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id))
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) { await fetchAll(); throw error }
  }

  const setTaskAssignees = async (taskId: string, memberIds: string[]) => {
    await supabase.from('task_assignees').delete().eq('task_id', taskId)
    if (memberIds.length)
      await supabase.from('task_assignees').insert(memberIds.map(mid => ({ task_id: taskId, member_id: mid })))
    await logActivity(taskId, 'assignees_updated', { memberIds })
    await fetchAll()
  }

  const setTaskLabels = async (taskId: string, labelIds: string[]) => {
    await supabase.from('task_labels').delete().eq('task_id', taskId)
    if (labelIds.length)
      await supabase.from('task_labels').insert(labelIds.map(lid => ({ task_id: taskId, label_id: lid })))
    await fetchAll()
  }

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

  const getActivity = async (taskId: string): Promise<ActivityLog[]> => {
    const { data, error } = await supabase.from('activity_log').select('*').eq('task_id', taskId).order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  }

  const createTeamMember = async (name: string, color: string) => {
    if (!user) return
    const { error } = await supabase.from('team_members').insert({ name, color, user_id: user.id })
    if (error) throw error
    await fetchAll()
  }

  const deleteTeamMember = async (id: string) => {
    const { error } = await supabase.from('team_members').delete().eq('id', id)
    if (error) throw error
    await fetchAll()
  }

  const createLabel = async (name: string, color: string) => {
    if (!user) return
    const { error } = await supabase.from('labels').insert({ name, color, user_id: user.id })
    if (error) throw error
    await fetchAll()
  }

  const deleteLabel = async (id: string) => {
    const { error } = await supabase.from('labels').delete().eq('id', id)
    if (error) throw error
    await fetchAll()
  }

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
