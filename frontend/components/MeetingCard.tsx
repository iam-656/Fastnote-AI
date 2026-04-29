'use client'

import Link from 'next/link'
import { Calendar, Clock, ChevronRight, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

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
  const statusVariants: Record<string, 'destructive' | 'warning' | 'success'> = {
    recording: 'destructive',
    processing: 'warning',
    done: 'success',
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
      <Card className="group relative h-full overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-1 font-semibold tracking-tight text-foreground">
                {meeting.title}
              </h3>
              <p className="mt-1 text-xs text-zinc-500">Meeting recording</p>
            </div>
            <Badge variant={statusVariants[meeting.status] || 'success'}>
              {meeting.status}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-xs text-zinc-500">
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Date
              </div>
              <p className="mt-1 font-medium text-foreground">{format(new Date(meeting.started_at), 'MMM d, yyyy')}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Duration
              </div>
              <p className="mt-1 font-medium text-foreground">
                {Math.floor((meeting.duration_seconds || 0) / 60)}m {(meeting.duration_seconds || 0) % 60}s
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              className="text-zinc-500 hover:text-red-600"
              title="Delete Meeting"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
            <div className="flex items-center gap-1 text-sm font-medium text-foreground">
              Open
              <ChevronRight className="h-4 w-4" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
