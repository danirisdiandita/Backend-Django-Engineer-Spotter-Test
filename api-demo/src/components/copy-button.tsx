import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  text: string
  label: string
  showLabel?: boolean
  className?: string
}

export function CopyButton({ text, label, showLabel = false, className }: Props) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Button
      type="button"
      variant={showLabel ? 'outline' : 'ghost'}
      size={showLabel ? 'default' : 'icon-sm'}
      aria-label={copied ? 'Copied' : label}
      title={label}
      onClick={copy}
      className={cn(className)}
    >
      {copied ? <Check /> : <Copy />}
      {showLabel && label}
    </Button>
  )
}
