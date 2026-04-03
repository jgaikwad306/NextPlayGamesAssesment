import { ThemeProvider } from './context/ThemeContext'
import { useAuth } from './context/AuthContext'
import { BoardProvider } from './context/BoardContext'
import { Board } from './components/Board'
import { Loader2 } from 'lucide-react'

function AppInner() {
  const { loading, user } = useAuth()

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <rect x="2" y="4" width="3" height="8" rx="1" fill="white" opacity="0.9"/>
              <rect x="6.5" y="5.5" width="3" height="6.5" rx="1" fill="white" opacity="0.7"/>
              <rect x="11" y="3" width="3" height="10" rx="1" fill="white" opacity="0.5"/>
            </svg>
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-accent" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-text-muted text-sm">Failed to create guest session. Check your Supabase config.</p>
      </div>
    )
  }

  return (
    <BoardProvider>
      <Board />
    </BoardProvider>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  )
}
