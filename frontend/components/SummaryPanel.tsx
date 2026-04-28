import { CheckCircle2, AlertCircle, Lightbulb, List } from '@/components/icons'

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
    <div className="space-y-6">
      {/* Summary */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-950">Summary</h2>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-700">
          {summary.tldr}
        </div>
      </section>

      {/* Key Points */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <List className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-950">Key Points</h2>
        </div>
        <ul className="space-y-3">
          {summary.bullet_summary.map((point, i) => (
            <li key={i} className="flex gap-3 text-sm text-zinc-700">
              <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-zinc-950" />
              {point}
            </li>
          ))}
        </ul>
      </section>

      {/* Action Items */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-950">Action Items</h2>
        </div>
        <div className="space-y-3">
          {summary.action_items.map((item, i) => (
            <div key={i} className="rounded-lg border border-zinc-200 bg-white p-3 text-sm shadow-sm">
              <p className="text-zinc-900">{item.text}</p>
              {item.owner && (
                <span className="mt-2 inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-600">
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
          <AlertCircle className="h-5 w-5 text-zinc-900" />
          <h2 className="text-sm font-semibold text-zinc-950">Key Decisions</h2>
        </div>
        <ul className="space-y-3">
          {summary.key_decisions.map((decision, i) => (
            <li key={i} className="flex gap-3 text-sm text-zinc-700">
              <CheckCircle2 className="mt-1 h-3.5 w-3.5 flex-shrink-0 text-zinc-500" />
              {decision}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
