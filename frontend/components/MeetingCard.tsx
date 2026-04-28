'use client'

import Link from 'next/link'
import { Calendar, Clock, ChevronRight, Trash2 } from 'lucide-react'
import { format } from 'date-fns'

interface MeetingCardProps {
  meeting: {
    id: string
    title: string
    started_at: string
    status: string
    duration_seconds: number
  }
}

export default function MeetingCard({ meeting }: MeetingCardProps) {
  const statusColors: Record<string, string> = {
    recording: 'bg-red-500/10 text-red-500 border-red-500/20',
    processing: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    done: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault() // prevent navigating to the link
    e.stopPropagation()
    
    if (confirm("Are you sure you want to delete this meeting? This cannot be undone.")) {
      try {
        const res = await fetch(`http://localhost:8000/api/meetings/${meeting.id}`, {
          method: 'DELETE',
        })
        if (res.ok) {
          window.location.reload()
        } else {
          alert('Failed to delete meeting.')
        }
      } catch (err) {
        alert('An error occurred while deleting.')
      }
    }
  }

  return (
    <Link href={`/dashboard/meetings/${meeting.id}`}>
      <div className="group relative rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50 p-5 transition hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition">
            {meeting.title}
          </h3>
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${statusColors[meeting.status] || statusColors.done}`}>
            {meeting.status}
          </span>
        </div>
        
        <div className="mt-4 flex items-center gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {format(new Date(meeting.started_at), 'MMM d, yyyy')}
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {Math.floor(meeting.duration_seconds / 60)}m {meeting.duration_seconds % 60}s
          </div>
        </div>

        <div className="absolute bottom-5 right-5 opacity-0 transition group-hover:opacity-100 flex items-center gap-2">
          <button 
            onClick={handleDelete}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-500 transition"
            title="Delete Meeting"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <ChevronRight className="h-5 w-5 text-purple-500" />
        </div>
      </div>
    </Link>
  )
}
