# Planify — Kanban Task Board

A polished, fully-featured Kanban board built for the Next Play Games internship assessment.

## Tech Stack

- **React + TypeScript + Vite** — frontend
- **Tailwind CSS** — styling (Linear-inspired dark theme)
- **@dnd-kit** — drag-and-drop
- **Supabase** — database, auth (anonymous sign-in), RLS
- **Vercel** — hosting

## Features

### Required
- 4-column Kanban board (To Do, In Progress, In Review, Done)
- Drag-and-drop between columns
- Supabase anonymous auth (auto guest session on first load)
- Row Level Security — each user only sees their own data
- Task CRUD (create, read, update, delete)

### Advanced (all 7)
1. **Team Members & Assignees** — add members with color avatars, assign to tasks
2. **Task Comments** — comment thread inside task detail panel
3. **Task Activity Log** — full history of status changes, edits, assignments
4. **Labels / Tags** — custom colored labels, assign to tasks, filter by label
5. **Due Date Indicators** — overdue = red, today = amber, soon = yellow
6. **Search & Filtering** — search by title, filter by priority/label/assignee
7. **Board Summary / Stats** — total, done, overdue counts in the header

## Local Setup

1. Clone the repo
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your Supabase credentials:
   ```bash
   cp .env.example .env
   ```
4. In your Supabase project:
   - Run `supabase/schema.sql` in the SQL editor
   - Enable **Anonymous Sign-ins**: Authentication > Providers > Anonymous Sign-ins
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Database Schema

See [`supabase/schema.sql`](./supabase/schema.sql) for the full schema with RLS policies.

Tables:
- `tasks` — main task data
- `team_members` — team member profiles (name + color)
- `task_assignees` — many-to-many: tasks ↔ members
- `labels` — custom colored labels
- `task_labels` — many-to-many: tasks ↔ labels
- `comments` — per-task comment threads
- `activity_log` — immutable audit trail of task changes

## Project Structure

```
src/
├── components/    # React UI components
├── context/       # AuthContext + BoardContext (state management)
├── lib/           # Supabase client
└── types/         # TypeScript types and constants
supabase/
└── schema.sql     # Full database schema + RLS policies
```
