import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Shartli sinflarni birlashtiradi va Tailwind ziddiyatlarini yechadi. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
