/** Open Library subject tags are noisy and multilingual, so books are bucketed
 *  into a small readable set of genres by keyword. First match wins. */
import type { SavedItem } from '../types'

export interface GenreDef {
  key: string; label: string; color: string; test: RegExp
  /** Specific genres outrank the broad "Literary Fiction" catch-all: a Dune
   *  record carries more generic "Fiction" tags than "Science Fiction" ones. */
  weight?: number
}

export const BOOK_GENRES: GenreDef[] = [
  { key: 'scifi',    label: 'Sci-Fi & Fantasy', color: '#8b5cf6', test: /science[ -]?fiction|sci-fi|fantasy|dystopi|space opera/i },
  { key: 'horror',   label: 'Horror & Thriller', color: '#ef4444', test: /horror|thriller|suspense|crime|detective|mystery|murder/i },
  { key: 'history',  label: 'History & Civilisation', color: '#f59e0b', test: /histor|civilisation|civilization|antiquit|archaeolog|ancient|empire|indus|harappa|war/i },
  { key: 'religion', label: 'Myth & Religion', color: '#eab308', test: /hindu|myth|religio|spiritual|philosoph|veda|epic|god|buddh|islam|christian/i },
  { key: 'science',  label: 'Science & Nature', color: '#06b6d4', test: /science|physics|astronom|cosmos|biolog|brain|nature|evolution|mathemat|universe/i },
  { key: 'politics', label: 'Politics & Society', color: '#22c55e', test: /politic|government|society|social|economic|law|justice|feminis|caste/i },
  { key: 'bio',      label: 'Biography & Memoir', color: '#38bdf8', test: /biograph|memoir|autobiograph|life of|diaries|letters/i },
  { key: 'business', label: 'Business & Tech', color: '#a855f7', test: /business|management|technolog|comput|softwar|startup|devops|econom/i },
  { key: 'litfic',   label: 'Literary Fiction', color: '#ec4899', weight: 0.5, test: /fiction|novel|literature|literary|stories|romance|love/i },
]

const OTHER: GenreDef = { key: 'other', label: 'Other', color: '#64748b', test: /.^/ }

/** The genre bucket a book belongs to.
 *  Books carry many subject tags at once (Cosmos is tagged Astronomy, Science,
 *  Cosmology *and* History), so the bucket with the most matching tags wins
 *  rather than whichever pattern happens to be listed first. */
export function genreOf(b: SavedItem): GenreDef {
  const subs = Array.isArray(b.attrs?.Subjects)
    ? (b.attrs.Subjects as unknown[]).filter((s): s is string => typeof s === 'string')
    : []
  const tags = [b.title, ...subs]
  let best: GenreDef = OTHER
  let bestScore = 0
  for (const g of BOOK_GENRES) {
    const score = tags.reduce((n, t) => n + (g.test.test(t) ? 1 : 0), 0) * (g.weight ?? 1)
    if (score > bestScore) {
      best = g
      bestScore = score
    }
  }
  return best
}

/** "3.77/5" -> 3.77 ; null when absent or unparseable. */
export function ratingOf(b: SavedItem): number | null {
  const raw = b.attrs?.Rating
  if (typeof raw !== 'string') return null
  const n = Number.parseFloat(raw.split('/')[0])
  return Number.isFinite(n) ? n : null
}

export const RATING_BANDS = [
  { key: '45', label: '4.5 – 5.0', min: 4.5, max: 5.01, color: '#22c55e' },
  { key: '40', label: '4.0 – 4.5', min: 4.0, max: 4.5, color: '#84cc16' },
  { key: '35', label: '3.5 – 4.0', min: 3.5, max: 4.0, color: '#f59e0b' },
  { key: '30', label: '3.0 – 3.5', min: 3.0, max: 3.5, color: '#f97316' },
  { key: '00', label: 'Under 3.0', min: 0, max: 3.0, color: '#ef4444' },
]

export function bandOf(r: number) {
  return RATING_BANDS.find((b) => r >= b.min && r < b.max) ?? RATING_BANDS[RATING_BANDS.length - 1]
}

export function authorsOf(b: SavedItem): string[] {
  const v = b.attrs?.Authors
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}
