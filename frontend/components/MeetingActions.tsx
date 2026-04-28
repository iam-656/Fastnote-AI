'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, CheckCircle, AlertCircle, Loader2, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'

type ActionState = 'idle' | 'loading' | 'success' | 'error'

interface MeetingActionsProps {
  meetingId: string
  hasVideo: boolean
  hasTranscript: boolean
  hasSummary: boolean
}

export default function MeetingActions({
  meetingId,
  hasVideo,
  hasTranscript,
  hasSummary,
}: MeetingActionsProps) {
  const router = useRouter()
  const [analyzeState, setAnalyzeState] = useState<ActionState>('idle')
  const [analyzeMsg, setAnalyzeMsg] = useState('')
  const [language, setLanguage] = useState('English')

  const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Hindi', 'Portuguese', 'Russian']

  const handleAnalyze = async () => {
    setAnalyzeState('loading')
    setAnalyzeMsg('')
    try {
      // If we already have a transcript, we just translate. Otherwise we run the full multimodal analysis.
      const endpoint = hasTranscript 
        ? `http://localhost:8000/api/meetings/${meetingId}/translate?language=${encodeURIComponent(language)}`
        : `http://localhost:8000/api/meetings/${meetingId}/analyze?language=${encodeURIComponent(language)}`

      const res = await fetch(endpoint, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || 'Processing failed')
      }
      setAnalyzeState('success')
      setAnalyzeMsg(`Meeting processed successfully.`)
      // Refresh the page data to show the new transcript and summary without losing client state
      setTimeout(() => router.refresh(), 1500)
    } catch (e: any) {
      setAnalyzeState('error')
      setAnalyzeMsg(e.message || 'Processing failed. Check backend logs.')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Actions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {/* Language Selector */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Globe className="h-3 w-3" />
            Language
          </label>
          <Select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={analyzeState === 'loading'}
          >
            {LANGUAGES.map(lang => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </Select>
        </div>

        {/* Analyze button */}
        <div>
          <Button
            onClick={handleAnalyze}
            disabled={!hasVideo || analyzeState === 'loading'}
            variant={analyzeState === 'success' ? 'secondary' : 'default'}
            className="w-full"
          >
            {analyzeState === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : analyzeState === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {analyzeState === 'loading'
              ? (hasTranscript ? 'Translating…' : 'Analyzing…')
              : analyzeState === 'success'
                ? 'Done'
                : hasTranscript
                  ? 'Translate Meeting'
                  : 'Analyze Meeting'
            }
          </Button>

          {/* Status message */}
          {analyzeMsg && (
            <div className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
              analyzeState === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}>
              {analyzeState === 'error'
                ? <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                : <CheckCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              }
              <span>{analyzeMsg}</span>
            </div>
          )}

          {!hasVideo && (
            <p className="mt-2 text-[11px] text-zinc-500">
              Record the meeting first to enable AI analysis.
            </p>
          )}
        </div>

      {/* Pipeline hint */}
      <div className="border-t border-zinc-200 pt-4">
        <p className="text-[11px] leading-relaxed text-zinc-500">
          <span className="font-medium text-zinc-900">Tip:</span>{' '}
          Select a language to translate the transcript and summary. First run takes longer.
        </p>
      </div>
      </CardContent>
    </Card>
  )
}
