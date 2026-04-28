interface Chunk {
  id: string
  speaker: string
  text: string
  start_time: number
  end_time: number
}

interface TranscriptViewerProps {
  chunks: Chunk[]
}

export default function TranscriptViewer({ chunks }: TranscriptViewerProps) {
  return (
    <div className="flex flex-col gap-6">
      {chunks.map((chunk) => (
        <div key={chunk.id} className="flex gap-4">
          <div className="flex-shrink-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-purple-500/10 text-[10px] font-bold text-purple-500 border border-purple-500/20">
              {chunk.speaker.substring(0, 2).toUpperCase()}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-zinc-900 dark:text-white">{chunk.speaker}</span>
              <span className="text-[10px] text-zinc-500">
                {Math.floor(chunk.start_time / 60)}:{(chunk.start_time % 60).toFixed(0).padStart(2, '0')}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{chunk.text}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
