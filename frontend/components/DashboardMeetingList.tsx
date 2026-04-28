'use client'

import { useState } from 'react'
import { Video, Search, Loader2 } from 'lucide-react'
import MeetingCard from './MeetingCard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default function DashboardMeetingList({ initialMeetings }: { initialMeetings: any[] }) {
  const [meetings, setMeetings] = useState(initialMeetings)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setMeetings(initialMeetings)
      return
    }

    setIsSearching(true)
    try {
      const res = await fetch(`http://localhost:8000/api/search?q=${encodeURIComponent(searchQuery)}`)
      if (res.ok) {
        const data = await res.json()
        const matchedMeetingIds = new Set(data.matches?.map((m: any) => m.meeting_id) || [])
        
        // Filter initial meetings to only show those that have a matching transcript chunk
        const filtered = initialMeetings.filter(m => matchedMeetingIds.has(m.id))
        setMeetings(filtered)
      } else {
        console.error("Search failed")
      }
    } catch (e) {
      console.error("Search error:", e)
    } finally {
      setIsSearching(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <section className="mt-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950">Recent meetings</h2>
          <p className="mt-1 text-sm text-zinc-500">Search transcript content and review your latest recordings.</p>
        </div>
        
        <div className="flex w-full gap-2 sm:w-[28rem]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              type="text"
              className="pl-9"
              placeholder="Search transcript content..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (e.target.value === '') {
                  setMeetings(initialMeetings)
                }
              }}
              onKeyDown={handleKeyDown}
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-zinc-500" />
            )}
          </div>
          <Button onClick={handleSearch} disabled={isSearching}>
            Search
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {meetings && meetings.length > 0 ? (
          meetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))
        ) : (
          <Card className="col-span-full flex flex-col items-center justify-center border-dashed p-12 text-center">
            <div className="rounded-full border border-zinc-200 bg-zinc-50 p-4">
              <Video className="h-8 w-8 text-zinc-400" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-zinc-950">
              {initialMeetings.length > 0 ? "No matches found" : "No meetings yet"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-zinc-500">
              {initialMeetings.length > 0 
                ? "Try a different search query or clear the search input." 
                : "Install the Chrome extension to start recording your meetings."}
            </p>
          </Card>
        )}
      </div>
    </section>
  )
}
