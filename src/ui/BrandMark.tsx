import { ScanFace } from 'lucide-react'
import { cn } from '../lib/cn'

/** Tizim belgisi: asosiy rangdagi kvadrat ichida yuz skaneri. */
function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg shadow-soft nyff:size-9',
        className,
      )}
    >
      <ScanFace className="size-[18px]" strokeWidth={2.2} />
    </span>
  )
}

export default BrandMark
export { BrandMark }
