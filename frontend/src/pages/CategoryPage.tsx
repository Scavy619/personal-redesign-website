import { useMemo, useState } from 'react'
import { useAuth } from '../api/auth'
import { useFetch, useCategoryConfig } from '../api/hooks'
import { CardGrid } from '../components/shared/CardGrid'
import { ItemCard } from '../components/shared/ItemCard'
import { AddTitleModal } from '../components/shared/AddTitleModal'
import { Loading, Notice } from '../components/shared/Notice'
import { Shelf } from '../components/shared/Shelf'
import { SubTabs } from '../components/shared/SubTabs'
import { Toast } from '../components/shared/Toast'
import { genresOf, moodMatches, MOODS } from '../lib/moods'
import { savedItemLink } from '../nav'
import type { SubTab } from '../nav'
import type { SavedItem } from '../types'
import styles from './CategoryPage.module.css'

interface Props {
  /** Django category slug, e.g. "tv-anime". */
  category: string
  subtabs?: SubTab[]
  wallTitle?: string
  /** Show genre-cluster "mood" browsing chips (games only, for now). */
  moods?: boolean
}

function byRatingFirst(a: SavedItem, b: SavedItem) {
  const ar = a.rating ?? -1
  const br = b.rating ?? -1
  if (br !== ar) return br - ar
  return b.id - a.id
}

/** Platform display order for games — consoles newest-first, then PC, then anything else. */
const PLATFORM_ORDER = ['PS5', 'PS4', 'PC']

function platformOf(it: SavedItem): string {
  const p = it.attrs.Platform
  return typeof p === 'string' && p ? p : 'Other'
}

function groupByPlatform(items: SavedItem[]): { platform: string; items: SavedItem[] }[] {
  const buckets = new Map<string, SavedItem[]>()
  for (const it of items) {
    const p = platformOf(it)
    if (!buckets.has(p)) buckets.set(p, [])
    buckets.get(p)!.push(it)
  }
  const known = PLATFORM_ORDER.filter((p) => buckets.has(p))
  const rest = [...buckets.keys()].filter((p) => !PLATFORM_ORDER.includes(p)).sort()
  return [...known, ...rest].map((platform) => ({ platform, items: buckets.get(platform)! }))
}

export function CategoryPage({ category, subtabs, wallTitle, moods }: Props) {
  const isStaff = useAuth().user?.is_staff ?? false
  const cfg = useCategoryConfig(category)
  const { data, loading, error, refresh } = useFetch<{ items: SavedItem[] }>(
    `/api/${category}/collection/?all=1`,
  )
  const [filter, setFilter] = useState('')
  const [mood, setMood] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const items = useMemo(() => [...(data?.items ?? [])].sort(byRatingFirst), [data])
  const topRated = items.slice(0, 12)

  const activeMood = moods ? MOODS.find((m) => m.key === mood) : undefined

  const wall = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return items.filter((it) => {
      if (f && !it.title.toLowerCase().includes(f)) return false
      if (activeMood && !moodMatches(activeMood, genresOf(it.attrs))) return false
      return true
    })
  }, [items, filter, activeMood])

  // Games are grouped PS5 → PS4 → PC (→ other), highest rated first within each
  // platform — `wall` is already rating-sorted, so buckets inherit that order.
  const platformGroups = useMemo(
    () => (category === 'games' ? groupByPlatform(wall) : null),
    [category, wall],
  )

  if (!cfg) return <Loading />

  return (
    <div className={category === 'books' ? 'booksCozy' : undefined}>
      <div className={styles.head}>
        {category === 'games' ? (
          <>
            <h1 className={styles.title}>
              <span className={styles.icon}>{cfg.icon}</span>
              Personal Museum
            </h1>
            <p className={styles.tagline}>{cfg.tagline}</p>
          </>
        ) : (
          <>
            <h1 className={styles.title}>
              <span className={styles.icon}>{cfg.icon}</span> {cfg.label}
            </h1>
            <p className={styles.tagline}>{cfg.tagline}</p>
          </>
        )}
        {isStaff && <button className="btn-accent" onClick={() => setAdding(true)}>＋ Add title</button>}
      </div>

      {subtabs && <SubTabs tabs={subtabs} />}

      {loading && <Loading />}
      {error && <Notice>Could not load the collection.</Notice>}

      {!loading && items.length === 0 && (
        <Notice>Nothing here yet — hit “＋ Add title” to start this shelf.</Notice>
      )}

      {category === 'games' && topRated.length > 0 && (
        <div className={styles.featuredSection}>
          <div className={styles.featuredTitle}>Curatorial Picks</div>
          <div className={styles.featuredGrid}>
            {topRated.slice(0, 8).map((it, i) => (
              <a
                key={it.id}
                href={savedItemLink(category, it)}
                className={`${styles.featuredCard} ${i === 0 ? styles.featuredCardHero : ''}`}
              >
                {it.cover_url && <img src={it.cover_url} alt={it.title} loading="lazy" />}
                <div className={styles.featuredCardOverlay}>
                  {i === 0 && <div className={styles.featuredCardBadge}>Top Exhibit</div>}
                  <div className={styles.featuredCardTitle}>{it.title}</div>
                  {it.rating && <div className={styles.featuredCardRating}>★ {it.rating}/10</div>}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {category !== 'games' && topRated.length > 0 && (
        <Shelf
          title="⭐ Top rated"
          icon={cfg.icon}
          items={topRated.map((it) => ({
            key: it.id,
            to: savedItemLink(category, it),
            title: it.title,
            cover: it.cover_url || null,
            rating: it.rating,
          }))}
        />
      )}

      {moods && items.length > 0 && (
        <div className={styles.moodRow}>
          <span className={styles.moodLabel}>Browse by mood</span>
          <button
            className={!mood ? `${styles.moodChip} ${styles.moodChipOn}` : styles.moodChip}
            onClick={() => setMood(null)}
          >
            All
          </button>
          {MOODS.map((m) => (
            <button
              key={m.key}
              className={mood === m.key ? `${styles.moodChip} ${styles.moodChipOn}` : styles.moodChip}
              onClick={() => setMood(mood === m.key ? null : m.key)}
            >
              {m.icon} {m.label}
            </button>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <>
          <h2 className="section-title">
            {activeMood ? `${activeMood.icon} ${activeMood.label}` : wallTitle ?? `All ${cfg.label.toLowerCase()}`}
            {' '}· {wall.length}
          </h2>
          {items.length > 12 && (
            <input
              className={`glass ${styles.filterInput}`}
              type="search"
              placeholder={`Filter ${cfg.label.toLowerCase()}…`}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter collection"
            />
          )}
          {wall.length === 0 && <Notice>No titles match{filter ? ` “${filter}”` : ' this mood'}.</Notice>}

          {platformGroups ? (
            platformGroups.map((group) => (
              <div key={group.platform} className={styles.platformGroup}>
                <h3 className={styles.platformTitle}>
                  {group.platform} <span className={styles.platformCount}>{group.items.length}</span>
                </h3>
                <CardGrid wide>
                  {group.items.map((item, i) => (
                    <ItemCard
                      key={item.id}
                      to={savedItemLink(category, item)}
                      title={item.title}
                      cover={item.cover_url || null}
                      subtitle={item.rating != null ? `★ ${item.rating}/10` : null}
                      icon={cfg.icon}
                      index={Math.min(i, 24)}
                      variant="landscape"
                    />
                  ))}
                </CardGrid>
              </div>
            ))
          ) : (
            <CardGrid>
              {wall.map((item, i) => (
                <ItemCard
                  key={item.id}
                  to={savedItemLink(category, item)}
                  title={item.title}
                  cover={item.cover_url || null}
                  subtitle={item.rating != null ? `★ ${item.rating}/10` : null}
                  icon={cfg.icon}
                  index={Math.min(i, 24)}
                />
              ))}
            </CardGrid>
          )}
        </>
      )}

      <AddTitleModal
        category={category}
        label={cfg.label}
        placeholder={cfg.placeholder}
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(msg) => { setToast(msg); refresh() }}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
