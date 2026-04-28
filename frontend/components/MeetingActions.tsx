'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, CheckCircle, AlertCircle, Loader2, Globe } from 'lucide-react'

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
      setAnalyzeMsg(`✅ Meeting processed successfully!`)
      // Refresh the page data to show the new transcript and summary without losing client state
      setTimeout(() => router.refresh(), 1500)
    } catch (e: any) {
      setAnalyzeState('error')
      setAnalyzeMsg(e.message || 'Processing failed. Check backend logs.')
    }
  }

  return (
    <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-4">Actions</h2>

      <div className="flex flex-col gap-4">
        {/* Language Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="h-3 w-3" />
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={analyzeState === 'loading'}
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 disabled:opacity-50"
          >
            {LANGUAGES.map(lang => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>
        </div>

        {/* Analyze button */}
        <div>
          <button
            onClick={handleAnalyze}
            disabled={!hasVideo || analyzeState === 'loading'}
            className={`
              w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl
              font-semibold text-sm transition-all duration-200
              ${!hasVideo
                ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-600 cursor-not-allowed'
                : analyzeState === 'loading'
                    ? 'bg-purple-600/50 text-purple-300 cursor-wait'
                    : analyzeState === 'success'
                      ? 'bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-600/30'
                      : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-900/20'
              }
            `}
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
          </button>

          {/* Status message */}
          {analyzeMsg && (
            <div className={`mt-2 flex items-start gap-2 rounded-lg px-3 py-2 text-xs ${
              analyzeState === 'error'
                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            }`}>
              {analyzeState === 'error'
                ? <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                : <CheckCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              }
              <span>{analyzeMsg}</span>
            </div>
          )}

          {!hasVideo && (
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-600">
              Record the meeting first to enable AI analysis.
            </p>
          )}
        </div>
      </div>

      {/* Pipeline hint */}
      <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <p className="text-[11px] text-zinc-500 dark:text-zinc-600 leading-relaxed">
          <span className="text-zinc-800 dark:text-zinc-500 font-medium">Tip:</span>{' '}
          Select a language to translate the transcript and summary. First run takes longer.
        </p>
      </div>
    </div>
  )
}
