import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import StatsCard from '@/components/StatsCard'
import MeetingCard from '@/components/MeetingCard'
import DashboardHeaderActions from '@/components/DashboardHeaderActions'
import DashboardMeetingList from '@/components/DashboardMeetingList'
import { Video, Clock, CheckCircle } from 'lucide-react'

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
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-zinc-500 dark:text-zinc-400">Welcome back, {user.email?.split('@')[0]}</p>
          </div>
          <DashboardHeaderActions />
        </div>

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
      </div>
    </div>
  )
}
