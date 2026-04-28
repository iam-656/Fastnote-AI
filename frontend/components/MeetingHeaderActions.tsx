'use client'

import { Download } from 'lucide-react'

interface MeetingHeaderActionsProps {
  meetingTitle: string
  transcriptText: string
  summaryText: string
}

export default function MeetingHeaderActions({ meetingTitle, transcriptText, summaryText }: MeetingHeaderActionsProps) {
  const handleExport = () => {
    let content = `# ${meetingTitle}\n\n`
    if (summaryText) {
      content += `## AI Summary\n\n${summaryText}\n\n`
    }
    if (transcriptText) {
      content += `## Full Transcript\n\n${transcriptText}\n`
    }
    
    if (!summaryText && !transcriptText) {
      content += `No transcript or summary available yet.`
    }

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${meetingTitle.replace(/\s+/g, '_')}_export.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <button 
        onClick={handleExport}
        className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 transition"
      >
        <Download className="h-4 w-4" />
        Export
      </button>
    </>
  )
}
