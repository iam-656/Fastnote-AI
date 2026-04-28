'use client'

import { useEffect, useRef, useState } from 'react'
import { Play, Pause, Volume2, VolumeX, Maximize2, Video, Download } from 'lucide-react'

interface VideoPlayerProps {
  meetingId: string
}

export default function VideoPlayer({ meetingId }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Playback state
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)

  // Flag used for the Infinity-duration fix
  const fixingDuration = useRef(false)

  // Fetch signed URL from backend
  useEffect(() => {
    const fetchUrl = async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/meetings/${meetingId}/video-url`)
        if (!res.ok) {
          const data = await res.json()
          setError(data.detail || 'No recording found')
          return
        }
        const data = await res.json()
        setSignedUrl(data.signed_url)
      } catch (e: any) {
        setError('Could not load video. Is the backend running?')
      } finally {
        setLoading(false)
      }
    }
    fetchUrl()
  }, [meetingId])

  const togglePlay = () => {
    if (!videoRef.current) return
    if (playing) {
      videoRef.current.pause()
    } else {
      videoRef.current.play()
    }
    setPlaying(!playing)
  }

  const toggleMute = () => {
    if (!videoRef.current) return
    videoRef.current.muted = !muted
    setMuted(!muted)
  }

  const handleTimeUpdate = () => {
    if (!videoRef.current) return
    const vid = videoRef.current
    if (!isFinite(vid.duration) || vid.duration === 0) return
    setProgress((vid.currentTime / vid.duration) * 100)
  }

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return
    const vid = videoRef.current
    // Live WebM recordings from MediaRecorder have Infinity as duration.
    // The seek-to-huge-value trick forces the browser to scan for the real end.
    if (!isFinite(vid.duration)) {
      fixingDuration.current = true
      vid.currentTime = 1e101
    } else {
      setDuration(vid.duration)
    }
  }

  const handleDurationChange = () => {
    if (!videoRef.current) return
    const d = videoRef.current.duration
    if (isFinite(d) && d > 0) {
      setDuration(d)
    }
  }

  const handleSeeked = () => {
    if (!videoRef.current || !fixingDuration.current) return
    fixingDuration.current = false
    // After seeking to 1e101 the browser clamped to the real end — go back to start
    videoRef.current.currentTime = 0
    setDuration(videoRef.current.duration)
  }

  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const vid = e.currentTarget
    const err = vid.error
    console.error('[VideoPlayer] Video error:', err?.code, err?.message)
    if (err?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
      setError('Video format not supported by your browser (WebM). Try Chrome or Edge.')
    } else if (err) {
      setError(`Playback error: ${err.message}`)
    }
  }

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const ratio = x / rect.width
    videoRef.current.currentTime = ratio * videoRef.current.duration
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const handleFullscreen = () => {
    videoRef.current?.requestFullscreen?.()
  }

  const handleDownload = async () => {
    if (!signedUrl) return
    try {
      const res = await fetch(signedUrl)
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `meeting_${meetingId}.webm`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (e) {
      console.error("Download failed:", e)
    }
  }

  // ── Loading State ────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center animate-pulse">
        <div className="text-zinc-600 text-sm">Loading video…</div>
      </div>
    )
  }

  // ── Error / No Video State ───────────────────────────────────────────────────
  if (error || !signedUrl) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 flex flex-col items-center justify-center gap-3">
        <div className="rounded-full bg-zinc-800 p-4">
          <Video className="h-8 w-8 text-zinc-600" />
        </div>
        <p className="text-sm text-zinc-500 text-center px-4">
          {error || 'No video available'}
        </p>
      </div>
    )
  }

  // ── Video Player ─────────────────────────────────────────────────────────────
  return (
    <div className="rounded-2xl overflow-hidden bg-black border border-zinc-800 shadow-2xl group relative">
      <video
        ref={videoRef}
        src={signedUrl}
        className="w-full aspect-video object-contain"
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={handleDurationChange}
        onSeeked={handleSeeked}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={handleVideoError}
      />

      {/* Controls overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        {/* Progress bar */}
        <div
          className="w-full h-1.5 bg-zinc-700 rounded-full mb-3 cursor-pointer"
          onClick={handleSeek}
        >
          <div
            className="h-full bg-purple-500 rounded-full transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Buttons row */}
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            className="rounded-full bg-white/10 hover:bg-white/20 p-2 transition"
          >
            {playing
              ? <Pause className="h-4 w-4 text-white" />
              : <Play className="h-4 w-4 text-white" />
            }
          </button>

          <button
            onClick={toggleMute}
            className="rounded-full bg-white/10 hover:bg-white/20 p-2 transition"
          >
            {muted
              ? <VolumeX className="h-4 w-4 text-white" />
              : <Volume2 className="h-4 w-4 text-white" />
            }
          </button>

          <span className="text-xs text-zinc-400 ml-1 tabular-nums">
            {formatTime((progress / 100) * duration)} / {formatTime(duration)}
          </span>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="rounded-full bg-white/10 hover:bg-white/20 p-2 transition"
              title="Download Video"
            >
              <Download className="h-4 w-4 text-white" />
            </button>

            <button
              onClick={handleFullscreen}
              className="rounded-full bg-white/10 hover:bg-white/20 p-2 transition"
              title="Fullscreen"
            >
              <Maximize2 className="h-4 w-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
