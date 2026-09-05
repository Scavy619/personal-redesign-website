/** Frontend-defined navigation: groups, sub-tabs, accents.
 *  Category slugs map to the Django API's category system. */

export interface SubTab {
  label: string
  path: string
  /** Highlight only on an exact path match (for parent paths with children). */
  exact?: boolean
}

export interface NavGroup {
  label: string
  icon: string
  path: string
  accent: string
  /** Path prefixes that highlight this group (defaults to [path]). */
  match?: string[]
  subtabs?: SubTab[]
  tagline?: string
}

export const NAV: NavGroup[] = [
  {
    label: 'Profile', icon: '🐾', path: '/profile', accent: '#38bdf8',
    match: ['/profile', '/info', '/analytics', '/discover'],
    subtabs: [
      { label: '🐾 Profile', path: '/profile' },
      { label: '📊 Analytics', path: '/analytics' },
      { label: '🧭 Discover', path: '/discover' },
      { label: '👤 Info', path: '/info' },
    ],
    tagline: 'Who I am, my stats, achievements and discoveries',
  },
  {
    label: 'Games', icon: '🎮', path: '/games', accent: '#8b5cf6',
    match: ['/games'],
    subtabs: [
      { label: '🎮 Home', path: '/games', exact: true },
      { label: '📊 Analytics', path: '/games/analytics' },
      { label: '🕹️ Titles', path: '/games/titles' },
    ],
    tagline: 'What I am playing now, plus the full library and analytics',
  },
  {
    label: 'Movies / TV', icon: '🎬', path: '/movies', accent: '#f43f5e',
    match: ['/movies', '/tv'],
    subtabs: [
      { label: '🎬 Movies', path: '/movies' },
      { label: '📺 TV Shows', path: '/tv' },
    ],
    tagline: 'Movies and shows I have watched',
  },
  {
    label: 'Anime / Manga', icon: '⛩️', path: '/anime', accent: '#06b6d4',
    match: ['/anime', '/manga'],
    subtabs: [
      { label: '⛩️ Anime', path: '/anime' },
      { label: '📖 Manga', path: '/manga' },
    ],
    tagline: 'Anime and manga I follow',
  },
  {
    label: 'Sports', icon: '🏆', path: '/sports/football', accent: '#22c55e',
    match: ['/sports'],
    subtabs: [
      { label: '⚽ Football', path: '/sports/football' },
      { label: '🏏 Cricket', path: '/sports/cricket' },
      { label: '🎯 More', path: '/sports/more' },
      { label: '🏟️ Teams', path: '/sports/teams' },
    ],
    tagline: 'Match notes, analysis and videos',
  },
  {
    label: 'Books', icon: '📚', path: '/books', accent: '#f59e0b',
    match: ['/books'],
    subtabs: [
      { label: '📚 Home', path: '/books', exact: true },
      { label: '🏛️ Library', path: '/books/library' },
      { label: '📝 Notes', path: '/books/notes' },
    ],
    tagline: 'What I am reading, the full library and my notes',
  },
  {
    label: 'Mystic', icon: '🔮', path: '/mystic', accent: '#eab308',
    tagline: 'Random entries and link drops',
  },
  {
    label: 'Blogs', icon: '✍️', path: '/blogs', accent: '#fb7185',
    tagline: 'Longer writing and link drops',
  },
]

export function groupForPath(pathname: string): NavGroup | null {
  for (const g of NAV) {
    const prefixes = g.match ?? [g.path]
    if (prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(`${p}?`))) {
      return g
    }
  }
  if (pathname.startsWith('/entry')) return null // accent decided by ?kind, handled in Layout
  return null
}

/** Category slug → route base + presentation, for collection-driven UI. */
export const SECTIONS: Record<string, { base: string; label: string; accent: string; icon: string }> = {
  games: { base: '/games', label: 'Games', accent: '#8b5cf6', icon: '🎮' },
  movies: { base: '/movies', label: 'Movies', accent: '#f43f5e', icon: '🎬' },
  tv: { base: '/tv', label: 'TV Shows', accent: '#a855f7', icon: '📺' },
  'tv-anime': { base: '/anime', label: 'Anime', accent: '#06b6d4', icon: '⛩️' },
  manga: { base: '/manga', label: 'Manga', accent: '#ec4899', icon: '📖' },
  books: { base: '/books/library', label: 'Books', accent: '#f59e0b', icon: '📚' },
  sports: { base: '/sports/teams', label: 'Teams', accent: '#22c55e', icon: '🏟️' },
}

/** Card link for a saved item: external detail if linked, else DB detail. */
export function savedItemLink(category: string, item: { id: number; external_id: string }): string {
  const base = SECTIONS[category]?.base ?? `/${category}`
  return item.external_id ? `${base}/${item.external_id}` : `${base}/item/${item.id}`
}

/** Entry kinds per section (Post.kind values on the backend). */
export const ENTRY_KINDS: Record<string, { kind: string; label: string; accent: string; icon: string; back: string }> = {
  football: { kind: 'football', label: 'Football', accent: '#22c55e', icon: '⚽', back: '/sports/football' },
  cricket: { kind: 'cricket', label: 'Cricket', accent: '#22c55e', icon: '🏏', back: '/sports/cricket' },
  sport: { kind: 'sport', label: 'More sports', accent: '#22c55e', icon: '🎯', back: '/sports/more' },
  book: { kind: 'book', label: 'Book notes', accent: '#f59e0b', icon: '📚', back: '/books/notes' },
  journal: { kind: 'journal', label: 'Mystic', accent: '#eab308', icon: '🔮', back: '/mystic' },
  blog: { kind: 'blog', label: 'Blogs', accent: '#fb7185', icon: '✍️', back: '/blogs' },
}
