import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import StatsCard from '@/components/StatsCard'
import DashboardHeaderActions from '@/components/DashboardHeaderActions'
import DashboardMeetingList from '@/components/DashboardMeetingList'
import { Video, Clock, CheckCircle } from '@/components/icons'
import { Badge } from '@/components/ui/badge'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: meetings } = await supabase
    .from('meetings')
    .select('*')
    .or(`user_id.eq.${user!.id},user_id.is.null`)
    .order('started_at', { ascending: false })

  const totalMeetings = meetings?.length || 0
  const totalMinutes = meetings?.reduce((acc, m) => acc + (m.duration_seconds || 0), 0) / 60 || 0
  const completedMeetings = meetings?.filter(m => m.status === 'done').length || 0

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">Fastnote AI</p>
              <p className="text-xs text-zinc-500">Meeting intelligence dashboard</p>
            </div>
          </div>
          <DashboardHeaderActions />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <section className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <Badge variant="secondary">Workspace overview</Badge>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground">
                Welcome back, {user.email?.split('@')[0]}
              </h1>
              <p className="mt-3 text-sm leading-6 text-zinc-500">
                Review recordings, search meeting transcripts, and turn conversations into clean action items.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted p-2 text-center">
              <div className="rounded-lg bg-card px-4 py-3 shadow-sm">
                <p className="text-lg font-semibold">{totalMeetings}</p>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Meetings</p>
              </div>
              <div className="rounded-lg bg-card px-4 py-3 shadow-sm">
                <p className="text-lg font-semibold">{Math.round(totalMinutes)}</p>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Minutes</p>
              </div>
              <div className="rounded-lg bg-primary px-4 py-3 text-primary-foreground shadow-sm">
                <p className="text-lg font-semibold">{completedMeetings}</p>
                <p className="text-[11px] uppercase tracking-wide text-zinc-400">Done</p>
              </div>
            </div>
          </div>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <StatsCard 
            title="Total Meetings" 
            value={totalMeetings} 
            icon={Video} 
            description="All-time recordings"
          />
          <StatsCard 
            title="Recording Time" 
            value={`${totalMinutes.toFixed(1)}m`} 
            icon={Clock} 
            description="Total duration"
          />
          <StatsCard 
            title="Completed" 
            value={completedMeetings} 
            icon={CheckCircle} 
            description="AI Summaries ready"
          />
        </div>

        <DashboardMeetingList initialMeetings={meetings || []} />
      </main>
    </div>
  )
}
