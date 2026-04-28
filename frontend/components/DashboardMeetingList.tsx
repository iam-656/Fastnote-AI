'use client'

import { useState } from 'react'
import { Video, Search, Loader2 } from 'lucide-react'
import MeetingCard from './MeetingCard'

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
    <div className="mt-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">Recent Meetings</h2>
        
        <div className="relative w-full sm:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-zinc-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-10 py-2 border border-zinc-300 dark:border-zinc-700 rounded-xl leading-5 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 sm:text-sm transition-all"
            placeholder="Search meeting contents... (Press Enter)"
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
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <Loader2 className="h-4 w-4 text-purple-500 animate-spin" />
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {meetings && meetings.length > 0 ? (
          meetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} />
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/20 p-12 text-center">
            <div className="rounded-full bg-zinc-100 dark:bg-zinc-900 p-4">
              <Video className="h-8 w-8 text-zinc-400 dark:text-zinc-600" />
            </div>
            <h3 className="mt-4 text-lg font-medium text-zinc-900 dark:text-white">
              {initialMeetings.length > 0 ? "No matches found" : "No meetings yet"}
            </h3>
            <p className="mt-2 text-zinc-500">
              {initialMeetings.length > 0 
                ? "Try a different search query." 
                : "Install the Chrome extension to start recording your meetings."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
