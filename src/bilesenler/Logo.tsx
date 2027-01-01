import { ElYazisi } from './ElYazisi'

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 28 26" className="h-7 w-auto" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path stroke="currentColor" d="M2 5q4-3 8 0t8 0 8 0" />
        <path stroke="var(--vurgu)" d="M25 11C20 12 17 15 14 17C10 14 6 13.500 2.500 17C6 20.500 10 20 14 17C17 19 20 22 25 23C23 19 23 15 25 11Z" />
      </svg>
      <ElYazisi className="kucuk" />
    </span>
  )
}
