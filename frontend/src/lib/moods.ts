/** Genre-cluster "moods" for games — shared between Analytics and browsing. */

export interface Mood {
  key: string
  icon: string
  label: string
  genres: string[]
}

export const MOODS: Mood[] = [
  { key: 'epic-quests', icon: '🗡️', label: 'Epic Quests', genres: ['RPG', 'Action RPG'] },
  { key: 'adrenaline', icon: '🔫', label: 'Adrenaline Rush', genres: ['First-Person Shooter', 'Shooter'] },
  { key: 'mastermind', icon: '♟️', label: 'Mastermind', genres: ['Strategy'] },
  { key: 'wanderlust', icon: '🌍', label: 'Wanderlust', genres: ['Open World'] },
  { key: 'builder', icon: '🏗️', label: 'Builder Mode', genres: ['Simulation'] },
  { key: 'game-day', icon: '🏆', label: 'Game Day', genres: ['Sports'] },
  { key: 'need-for-speed', icon: '🏎️', label: 'Need for Speed', genres: ['Racing'] },
  { key: 'explorer', icon: '🧭', label: "Explorer's Heart", genres: ['Adventure', 'Action-Adventure', 'Platformer'] },
  { key: 'spine-chillers', icon: '👻', label: 'Spine Chillers', genres: ['Survival Horror', 'Stealth', 'Fighting'] },
]

export function genresOf(attrs: Record<string, unknown> | undefined): string[] {
  const g = attrs?.Genres
  if (Array.isArray(g)) return g.map(String)
  return g ? String(g).split(',').map((s) => s.trim()) : []
}

export function moodMatches(mood: Mood, genres: string[]): boolean {
  const set = new Set(genres.map((g) => g.toLowerCase()))
  return mood.genres.some((g) => set.has(g.toLowerCase()))
}
