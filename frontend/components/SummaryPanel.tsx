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
          <Lightbulb className="h-5 w-5 text-foreground" />
          <h2 className="text-sm font-semibold text-foreground">Summary</h2>
        </div>
        <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm leading-relaxed text-foreground">
          {summary.tldr}
        </div>
      </section>

      {/* Key Points */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <List className="h-5 w-5 text-foreground" />
          <h2 className="text-sm font-semibold text-foreground">Key Points</h2>
        </div>
        <ul className="space-y-3">
          {summary.bullet_summary.map((point, i) => (
            <li key={i} className="flex gap-3 text-sm text-foreground">
              <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-foreground" />
              {point}
            </li>
          ))}
        </ul>
      </section>

      {/* Action Items */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 className="h-5 w-5 text-foreground" />
          <h2 className="text-sm font-semibold text-foreground">Action Items</h2>
        </div>
        <div className="space-y-3">
          {summary.action_items.map((item, i) => (
            <div key={i} className="rounded-lg border border-border bg-card p-3 text-sm shadow-sm">
              <p className="text-foreground">{item.text}</p>
              {item.owner && (
                <span className="mt-2 inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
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
          <AlertCircle className="h-5 w-5 text-foreground" />
          <h2 className="text-sm font-semibold text-foreground">Key Decisions</h2>
        </div>
        <ul className="space-y-3">
          {summary.key_decisions.map((decision, i) => (
            <li key={i} className="flex gap-3 text-sm text-foreground">
              <CheckCircle2 className="mt-1 h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
              {decision}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
