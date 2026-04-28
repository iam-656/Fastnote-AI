import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import TranscriptViewer from '@/components/TranscriptViewer'
import SummaryPanel from '@/components/SummaryPanel'
import VideoPlayer from '@/components/VideoPlayer'
import MeetingActions from '@/components/MeetingActions'
import MeetingChatbot from '@/components/MeetingChatbot'
import MeetingHeaderActions from '@/components/MeetingHeaderActions'
import { ChevronLeft, Clock, FileText, CheckCircle2, Video } from '@/components/icons'
import Link from 'next/link'
import { format } from 'date-fns'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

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

  const statusVariant: 'success' | 'destructive' | 'warning' =
    (meeting.status === 'done' || hasTranscript)
      ? 'success'
      : meeting.status === 'recording'
        ? 'destructive'
        : 'warning'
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
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                aria-label="Back to dashboard"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 bg-white shadow-sm transition hover:bg-zinc-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </Link>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-950">{meeting.title}</h1>
                <p className="text-xs text-zinc-500">
                  {format(new Date(meeting.started_at), 'MMMM d, yyyy • h:mm a')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={statusVariant}>
                {statusLabel}
              </Badge>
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
            <Card>
              <CardHeader className="pb-3">
              <div className="flex items-center gap-2 mb-3">
                <Video className="h-4 w-4 text-zinc-500" />
                <CardTitle className="text-base">Recording</CardTitle>
              </div>
              </CardHeader>
              <CardContent>
              <VideoPlayer meetingId={id} />
              </CardContent>
            </Card>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center shadow-sm">
                <Clock className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-semibold text-zinc-950">
                  {meeting.duration_seconds
                    ? `${Math.round(meeting.duration_seconds / 60)}m`
                    : '—'}
                </p>
                <p className="text-xs text-zinc-500">Duration</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center shadow-sm">
                <FileText className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-semibold text-zinc-950">{chunks.length}</p>
                <p className="text-xs text-zinc-500">Transcript lines</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center shadow-sm">
                <CheckCircle2 className="h-5 w-5 text-zinc-500 mx-auto mb-2" />
                <p className="text-lg font-semibold text-zinc-950">{summary ? 'Ready' : 'Pending'}</p>
                <p className="text-xs text-zinc-500">AI Summary</p>
              </div>
            </div>

            {/* Transcript */}
            <Card>
              <CardHeader>
                <CardTitle>Full Transcript</CardTitle>
              </CardHeader>
              <CardContent>
              {hasTranscript ? (
                <TranscriptViewer chunks={chunks} />
              ) : (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-10 text-center">
                  <FileText className="h-8 w-8 text-zinc-400 mx-auto mb-3" />
                  <p className="text-sm font-medium text-zinc-600">No transcript yet</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Click &quot;Generate Transcription&quot; in the sidebar to create one.
                  </p>
                </div>
              )}
              </CardContent>
            </Card>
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
              <Card>
                <CardHeader>
                  <CardTitle>AI Insights</CardTitle>
                </CardHeader>
                <CardContent>
                {summary ? (
                  <SummaryPanel summary={summary} />
                ) : (
                  <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-8 text-center">
                    <div className="mx-auto h-10 w-10 rounded-full border border-zinc-200 bg-white flex items-center justify-center mb-4">
                      <CheckCircle2 className="h-5 w-5 text-zinc-400" />
                    </div>
                    <p className="text-sm font-medium text-zinc-900 mb-1">No Summary Yet</p>
                    <p className="text-xs text-zinc-500">
                      Transcribe the recording first, then generate an AI summary.
                    </p>
                  </div>
                )}
                </CardContent>
              </Card>
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}
