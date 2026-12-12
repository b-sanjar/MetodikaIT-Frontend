const MONTHS_UZ = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
]

const WEEKDAYS_UZ = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba']

/** "2026-05-12" -> "seshanba" */
export function weekday(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return WEEKDAYS_UZ[new Date(y, m - 1, d).getDay()]
}

/** "2026-05-12" -> "12-may" */
export function formatDateShort(iso: string): string {
  if (!iso || typeof iso !== 'string') return '—'
  const parts = iso.split('-').map(Number)
  if (parts.length < 3 || isNaN(parts[1]) || isNaN(parts[2])) return iso
  const [, m, d] = parts
  const monthName = MONTHS_UZ[m - 1] || ''
  return monthName ? `${d}-${monthName}` : iso
}

/** "2026-05-12" -> "12-may, 2026" */
export function formatDateLong(iso: string): string {
  if (!iso || typeof iso !== 'string') return '—'
  const parts = iso.split('-').map(Number)
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return iso
  const [y, m, d] = parts
  const monthName = MONTHS_UZ[m - 1] || ''
  return monthName ? `${d}-${monthName}, ${y}` : iso
}

/** Today's date in the user's time zone (toISOString() would give yesterday's date before 5:00 in Tashkent). */
export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function initials(name: string): string {
  if (!name || typeof name !== 'string') return '?'
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  )
}
