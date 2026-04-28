import { CheckCircle2, AlertCircle, Lightbulb, List } from 'lucide-react'

interface Summary {
  tldr: string
  bullet_summary: string[]
  action_items: { text: string; owner?: string; dueDate?: string }[]
  key_decisions: string[]
}

interface SummaryPanelProps {
  summary: Summary
}

export default function SummaryPanel({ summary }: SummaryPanelProps) {
  return (
    <div className="space-y-8">
      {/* Summary */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="h-5 w-5 text-amber-500 dark:text-amber-400" />
          <h2 className="text-lg font-semibold text-foreground">Summary</h2>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 dark:bg-amber-500/5 p-4 text-sm leading-relaxed text-zinc-800 dark:text-zinc-300">
          {summary.tldr}
        </div>
      </section>

      {/* Key Points */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <List className="h-5 w-5 text-purple-500 dark:text-purple-400" />
          <h2 className="text-lg font-semibold text-foreground">Key Points</h2>
        </div>
        <ul className="space-y-3">
          {summary.bullet_summary.map((point, i) => (
            <li key={i} className="flex gap-3 text-sm text-zinc-700 dark:text-zinc-300">
              <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-purple-500" />
              {point}
            </li>
          ))}
        </ul>
      </section>

      {/* Action Items */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          <h2 className="text-lg font-semibold text-foreground">Action Items</h2>
        </div>
        <div className="space-y-3">
          {summary.action_items.map((item, i) => (
            <div key={i} className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 text-sm">
              <p className="text-zinc-900 dark:text-white">{item.text}</p>
              {item.owner && (
                <span className="mt-2 inline-block rounded-full bg-zinc-200 dark:bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-600 dark:text-zinc-400">
                  Owner: {item.owner}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Key Decisions */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="h-5 w-5 text-blue-500 dark:text-blue-400" />
          <h2 className="text-lg font-semibold text-foreground">Key Decisions</h2>
        </div>
        <ul className="space-y-3">
          {summary.key_decisions.map((decision, i) => (
            <li key={i} className="flex gap-3 text-sm text-zinc-700 dark:text-zinc-300">
              <CheckCircle2 className="mt-1 h-3.5 w-3.5 flex-shrink-0 text-blue-400" />
              {decision}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
