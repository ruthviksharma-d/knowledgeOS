import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function formatDate(dateStr: string | Date): string {
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatRelativeTime(dateStr: string | Date): string {
  const date = typeof dateStr === 'string' ? new Date(dateStr) : dateStr
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.substring(0, length) + '...' : str
}

export const FILE_TYPE_COLORS: Record<string, string> = {
  PDF: 'text-red-400',
  DOCX: 'text-blue-400',
  PPTX: 'text-orange-400',
  TXT: 'text-gray-400',
  MD: 'text-purple-400',
  CSV: 'text-green-400',
  XLSX: 'text-emerald-400',
  HTML: 'text-yellow-400',
}

export const STATUS_COLORS: Record<string, string> = {
  READY: 'text-green-400 bg-green-400/10',
  PROCESSING: 'text-yellow-400 bg-yellow-400/10',
  PENDING: 'text-blue-400 bg-blue-400/10',
  FAILED: 'text-red-400 bg-red-400/10',
}
