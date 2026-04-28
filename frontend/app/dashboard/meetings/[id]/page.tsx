import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import TranscriptViewer from '@/components/TranscriptViewer'
import SummaryPanel from '@/components/SummaryPanel'
import VideoPlayer from '@/components/VideoPlayer'
import MeetingActions from '@/components/MeetingActions'
import MeetingChatbot from '@/components/MeetingChatbot'
import MeetingHeaderActions from '@/components/MeetingHeaderActions'
import { ChevronLeft, Share2, Download, Clock, FileText, CheckCircle2, Video } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { id } = await params

  const { data: meeting } = await supabase
    .from('meetings')
    .select('*, transcript_chunks(*), summaries(*)')
    .eq('id', id)
    .single()

  if (!meeting) {
    notFound()
  }

  const chunks = meeting.transcript_chunks ?? []
  
  // Supabase returns an object for 1-to-1 relationships (due to UNIQUE constraint), 
  // but we handle both object and array formats just to be safe.
  const rawSummary = meeting.summaries
  const summary = Array.isArray(rawSummary) ? rawSummary[0] : rawSummary

  const hasVideo = !!meeting.video_url
  const hasTranscript = chunks.length > 0
  const hasSummary = !!summary

  const statusColor =
    (meeting.status === 'done' || hasTranscript)
      ? 'text-emerald-400'
      : meeting.status === 'recording'
        ? 'text-red-400'
        : 'text-amber-400'
  const statusLabel =
    (meeting.status === 'done' || hasTranscript)
      ? 'Completed'
      : meeting.status === 'recording'
        ? 'Recording…'
        : 'Processing'

  // Format data for export
  const transcriptText = chunks.map((c: any) => `${c.speaker} [${Math.floor(c.start_time / 60)}:${(c.start_time % 60).toFixed(0).padStart(2, '0')}]: ${c.text}`).join('\n\n')
  let summaryText = ''
  if (summary) {
    summaryText += `Summary: ${summary.tldr}\n\n`
    summaryText += `Key Points:\n${summary.bullet_summary?.map((p: string) => `- ${p}`).join('\n') || ''}\n\n`
    summaryText += `Action Items:\n${summary.action_items?.map((a: any) => `- ${a.text} (Owner: ${a.owner || 'None'})`).join('\n') || ''}\n\n`
    summaryText += `Key Decisions:\n${summary.key_decisions?.map((d: string) => `- ${d}`).join('\n') || ''}\n`
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-background/80 backdrop-blur-md sticky top-0 z-10">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="rounded-full p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
              >
                <ChevronLeft className="h-6 w-6" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-foreground">{meeting.title}</h1>
                <p className="text-xs text-zinc-500">
                  {format(new Date(meeting.started_at), 'MMMM d, yyyy • h:mm a')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-semibold px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700 ${statusColor}`}>
                {statusLabel}
              </span>
              <MeetingHeaderActions 
                meetingTitle={meeting.title} 
                transcriptText={transcriptText} 
                summaryText={summaryText} 
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">

          {/* ── Left column: video + transcript ─────────────────────────── */}
          <div className="lg:col-span-2 space-y-8">

            {/* Video Player */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Video className="h-4 w-4 text-zinc-500" />
                <h2 className="text-sm font-medium text-zinc-400">Recording</h2>
              </div>
              <VideoPlayer meetingId={id} />
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 text-center">
                <Clock className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-foreground">
                  {meeting.duration_seconds
                    ? `${Math.round(meeting.duration_seconds / 60)}m`
                    : '—'}
                </p>
                <p className="text-xs text-zinc-500">Duration</p>
              </div>
              <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 text-center">
                <FileText className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-foreground">{chunks.length}</p>
                <p className="text-xs text-zinc-500">Transcript lines</p>
              </div>
              <div className="rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 text-center">
                <CheckCircle2 className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-bold text-foreground">{summary ? 'Ready' : 'Pending'}</p>
                <p className="text-xs text-zinc-500">AI Summary</p>
              </div>
            </div>

            {/* Transcript */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-6">Full Transcript</h2>
              {hasTranscript ? (
                <TranscriptViewer chunks={chunks} />
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/20 p-10 text-center">
                  <FileText className="h-8 w-8 text-zinc-400 dark:text-zinc-700 mx-auto mb-3" />
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">No transcript yet</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-600 mt-1">
                    Click &quot;Generate Transcription&quot; in the sidebar to create one.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* ── Right sidebar: actions + AI summary ─────────────────────── */}
          <div className="lg:col-span-1 space-y-6">
            <div className="sticky top-24 space-y-6">

              {/* Action Buttons */}
              <MeetingActions
                meetingId={id}
                hasVideo={hasVideo}
                hasTranscript={hasTranscript}
                hasSummary={hasSummary}
              />

              {/* Chatbot */}
              <MeetingChatbot 
                meetingId={id} 
                hasTranscript={hasTranscript} 
              />

              {/* AI Summary */}
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-4">AI Insights</h2>
                {summary ? (
                  <SummaryPanel summary={summary} />
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/20 p-8 text-center">
                    <div className="mx-auto h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
                      <CheckCircle2 className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                    </div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-white mb-1">No Summary Yet</p>
                    <p className="text-xs text-zinc-500">
                      Transcribe the recording first, then generate an AI summary.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
