export type Status = 'todo' | 'in_progress' | 'in_review' | 'done'
export type Priority = 'low' | 'normal' | 'high'

export interface TeamMember {
  id: string
  name: string
  color: string
  user_id: string
  created_at: string
}

export interface Label {
  id: string
  name: string
  color: string
  user_id: string
  created_at: string
}

export interface Comment {
  id: string
  task_id: string
  content: string
  user_id: string
  created_at: string
}

export interface ActivityLog {
  id: string
  task_id: string
  action: string
  details: Record<string, unknown>
  user_id: string
  created_at: string
}

export interface Task {
  id: string
  title: string
  description: string | null
  status: Status
  priority: Priority
  due_date: string | null
  user_id: string
  position: number
  created_at: string
  updated_at: string
  // joined relations
  assignees: TeamMember[]
  labels: Label[]
}

export interface Column {
  id: Status
  title: string
  color: string
  accentColor: string
}

export const COLUMNS: Column[] = [
  { id: 'todo', title: 'To Do', color: '#6B7280', accentColor: 'rgba(107,114,128,0.15)' },
  { id: 'in_progress', title: 'In Progress', color: '#5E6AD2', accentColor: 'rgba(94,106,210,0.15)' },
  { id: 'in_review', title: 'In Review', color: '#F59E0B', accentColor: 'rgba(245,158,11,0.15)' },
  { id: 'done', title: 'Done', color: '#10B981', accentColor: 'rgba(16,185,129,0.15)' },
]

export interface FilterState {
  search: string
  priorities: Priority[]
  labelIds: string[]
  assigneeIds: string[]
}

export const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; dot: string }> = {
  high: { label: 'High', color: '#EF4444', dot: 'bg-red-500' },
  normal: { label: 'Normal', color: '#F59E0B', dot: 'bg-amber-500' },
  low: { label: 'Low', color: '#6B7280', dot: 'bg-gray-500' },
}
