'use client'

import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'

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
      <Button
        type="button"
        onClick={handleExport}
        size="sm"
      >
        <Download className="h-4 w-4" />
        Export
      </Button>
    </>
  )
}
