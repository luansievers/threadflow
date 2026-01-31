import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getPlatformModKey(): string {
  if (typeof window === 'undefined') return 'Ctrl'
  return navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'
}

export function isMac(): boolean {
  if (typeof window === 'undefined') return false
  return navigator.platform.includes('Mac')
}
