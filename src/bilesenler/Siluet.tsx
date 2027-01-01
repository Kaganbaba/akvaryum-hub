/** Fotoğrafı olmayan kartta görünen sade balık. */
export function Siluet({ etiket = 'Fotoğraf eklenmemiş' }: { etiket?: string }) {
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full siluet" role="img" aria-label={etiket}>
      <path
        fill="var(--siluet)"
        stroke="var(--siluet-cizgi)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        d="M72 148C92 124 124 116 150 119C162 98 190 88 226 92C220 104 214 116 204 127C212 131 220 134 230 135C262 128 290 104 312 82C334 108 338 126 336 148C338 172 332 194 312 216C290 194 262 164 230 159C206 166 180 176 150 176C118 176 90 166 72 148Z"
      />
      <circle cx="102" cy="143" r="5" fill="var(--siluet-cizgi)" />
    </svg>
  )
}
