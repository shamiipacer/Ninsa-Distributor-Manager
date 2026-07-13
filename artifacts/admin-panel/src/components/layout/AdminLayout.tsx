import { ReactNode, useEffect } from "react"
import { Sidebar } from "./Sidebar"
import { useGetMe } from "@workspace/api-client-react"
import { useLocation } from "wouter"
import { Loader2 } from "lucide-react"

export function AdminLayout({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation()
  const { data: user, isLoading, isError } = useGetMe()

  useEffect(() => {
    if (!isLoading && (isError || !user || user.role !== 'admin')) {
      setLocation("/login")
    }
  }, [isLoading, isError, user, setLocation])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (isError || !user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-muted/30">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 shrink-0 border-b bg-card flex items-center px-8 justify-between shadow-sm z-10">
          <h1 className="text-xl font-semibold text-foreground">
            Command Center
          </h1>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">Welcome, <span className="font-medium text-foreground">{user.name}</span></span>
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-8 relative z-0">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
