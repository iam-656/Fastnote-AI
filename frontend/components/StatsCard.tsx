import { ComponentType } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface StatsCardProps {
  title: string
  value: string | number
  icon: ComponentType<{ className?: string }>
  description?: string
}

export default function StatsCard({ title, value, icon: Icon, description }: StatsCardProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-medium text-zinc-500">{title}</CardTitle>
        <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
          <Icon className="h-4 w-4 text-zinc-900" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tracking-tight text-zinc-950">{value}</div>
        {description && <p className="mt-1 text-xs text-zinc-500">{description}</p>}
      </CardContent>
    </Card>
  )
}
