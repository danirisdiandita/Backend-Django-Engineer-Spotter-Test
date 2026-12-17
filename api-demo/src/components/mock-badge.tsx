import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type Props = { label: string; note?: string; file?: string }

export function MockBadge({ label, note, file }: Props) {
  const badge = <Badge variant="mock">{label}</Badge>
  if (!note) return badge
  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent className="max-w-xs flex-col items-start">
        <p>{note}</p>
        {file && <p className="font-mono text-xs opacity-80">{file}</p>}
      </TooltipContent>
    </Tooltip>
  )
}
