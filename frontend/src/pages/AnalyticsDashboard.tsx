import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS,
  Filler, Legend, LinearScale, LineElement, PointElement, Tooltip,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { useAuth } from '../api/auth'
import { useGamesAnalytics } from '../api/hooks'
import { AddTitleModal } from '../components/shared/AddTitleModal'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Toast } from '../components/shared/Toast'
import { NAV } from '../nav'
import { MOODS, moodMatches } from '../lib/moods'
import type { GameAnalytics } from '../types'
import { GameModal } from '../components/analytics/GameModal'
import styles from './Analytics.module.css'

ChartJS.register(
  ArcElement, BarElement, CategoryScale, Filler, Legend,
  LinearScale, LineElement, PointElement, Tooltip,
)

/* Palette validated for this dark surface (ported from analytics.html). */
const C = { blue: '#3987e5', aqua: '#199e70', yellow: '#c98500', violet: '#9085e9' }
const SURFACE = '#16161f'
const GRID = '#23232f'
const INK_DIM = '#9a9aad'

ChartJS.defaults.color = INK_DIM
ChartJS.defaults.borderColor = GRID
ChartJS.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const TIP = {
  backgroundColor: '#12121c', borderColor: GRID, borderWidth: 1,
  titleColor: '#e8e8f0', bodyColor: INK_DIM, padding: 10, cornerRadius: 8, displayColors: false,
}

const score = (g: GameAnalytics) => g.metacritic ?? g.steam ?? null
const scoreClass = (v: number | null) =>
  v == null ? styles.scNa : v >= 80 ? styles.scHi : v >= 60 ? styles.scMid : styles.scLo
const byScore = (a: GameAnalytics, b: GameAnalytics) =>
  (b.metacritic ?? -1) - (a.metacritic ?? -1) || (b.steam ?? -1) - (a.steam ?? -1)

const STATUS_ORDER = ['Playing', 'Completed', 'Backlog', 'Dropped']
const STATUS_COLORS: Record<string, string> = {
  Playing: '#3987e5', Completed: '#199e70', Backlog: '#c98500', Dropped: '#e5527a', Untracked: '#4b4b5a',
}

export function AnalyticsDashboard() {
  const isStaff = useAuth().user?.is_staff ?? false
  const { data, loading, error, refresh } = useGamesAnalytics()
  const [openId, setOpenId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const games = useMemo(() => data?.games ?? [], [data])

  const topGames = useMemo(() => {
    const scored = games.filter((g) => (g.metacritic ?? g.steam ?? null) != null)
    return [...scored].sort(byScore).slice(0, 20)
  }, [games])

  const stats = useMemo(() => {
    const rated = games.filter((g) => g.metacritic != null)
    const steamRated = games.filter((g) => g.steam != null)
    const myRated = games.filter((g) => g.rating != null)
    const genreCount: Record<string, number> = {}
    games.forEach((g) => g.genres.forEach((x) => (genreCount[x] = (genreCount[x] || 0) + 1)))
    const topGenre = Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0] ?? ['—', 0]
    const best = [...rated].sort(byScore)[0] ?? null
    const avg = (arr: GameAnalytics[], f: (g: GameAnalytics) => number) =>
      arr.length ? arr.reduce((s, g) => s + f(g), 0) / arr.length : 0
    return { rated, steamRated, myRated, genreCount, topGenre, best, avg }
  }, [games])

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return null
    return games.filter((g) => g.title.toLowerCase().includes(q)).slice(0, 8)
  }, [games, query])

  if (loading) return <Loading />
  if (error || !data) return <Notice>Could not load analytics.</Notice>

  const { rated, steamRated, myRated, genreCount, topGenre, best, avg } = stats

  const genresTop = Object.entries(genreCount).sort((a, b) => b[1] - a[1]).slice(0, 10)

  const moodCounts = MOODS.map((m) => ({
    mood: m, n: games.filter((g) => moodMatches(m, g.genres)).length,
  })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)

  const statusCounts: Record<string, number> = { Playing: 0, Completed: 0, Backlog: 0, Dropped: 0, Untracked: 0 }
  games.forEach((g) => {
    const s = STATUS_ORDER.includes(g.myStatus) ? g.myStatus : 'Untracked'
    statusCounts[s] += 1
  })
  const statusEntries = Object.entries(statusCounts).filter(([, n]) => n > 0)
  const platCount: Record<string, number> = {}
  games.forEach((g) => { const p = g.platform || 'Other'; platCount[p] = (platCount[p] || 0) + 1 })
  const platEntries = Object.entries(platCount).sort((a, b) => b[1] - a[1])
  const yearCount: Record<number, number> = {}
  games.forEach((g) => { if (g.year) yearCount[g.year] = (yearCount[g.year] || 0) + 1 })
  const years = Object.keys(yearCount).map(Number).sort((a, b) => a - b)
  const bands: [string, (v: number) => boolean][] = [
    ['< 60', (v) => v < 60], ['60–69', (v) => v >= 60 && v < 70],
    ['70–79', (v) => v >= 70 && v < 80], ['80–89', (v) => v >= 80 && v < 90],
    ['90+', (v) => v >= 90],
  ]

  const openGame = games.find((g) => g.id === openId) ?? null

  const tiles = [
    { k: 'Total games', v: String(games.length), s: `${Object.keys(genreCount).length} genres` },
    { k: 'Avg Metacritic', v: avg(rated, (g) => g.metacritic!).toFixed(1), s: `${rated.length} games rated` },
    { k: 'Avg Steam rating', v: `${avg(steamRated, (g) => g.steam!).toFixed(0)}%`, s: `${steamRated.length} games with reviews` },
    { k: 'Biggest genre', v: String(topGenre[0]), s: `${topGenre[1]} games`, small: true },
  ]

  return (
    <div>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>📊 Library Analytics</h1>
          <p className={styles.tagline}>
            Interactive stats for your {games.length} saved games — click any title for details.
          </p>
          <SubTabs tabs={NAV.find((g) => g.label === 'Games')?.subtabs ?? []} />
        </div>
        <div className={styles.headTools}>
          {isStaff && <button className="btn-accent" onClick={() => setAdding(true)}>＋ Add title</button>}
          <div className={styles.search}>
            <span className={styles.lens}>🔍</span>
            <input
              type="search"
              placeholder="Search your games…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search games"
            />
            {hits && (
              <div className={`glass ${styles.pop}`} role="listbox">
                {hits.length === 0 && <button disabled>No matches</button>}
                {hits.map((g) => (
                  <button key={g.id} onClick={() => { setOpenId(g.id); setQuery('') }}>
                    <span>{g.title}</span>
                    <span className={styles.popSub}>{g.platform}{g.year ? ` · ${g.year}` : ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {topGames.length > 0 && (
        <div className={styles.topGamesSection}>
          <h2 className="section-title">🏆 Top 20 of All Time</h2>
          <div className={styles.topGamesGrid}>
            {topGames.map((g, i) => (
              <motion.button
                key={g.id}
                className={styles.topGameCard}
                onClick={() => setOpenId(g.id)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(i * 0.03, 0.5) }}
                whileHover={{ y: -6 }}
              >
                {g.cover ? (
                  <img src={g.cover} alt={g.title} loading="lazy" className={styles.topGameImg} />
                ) : (
                  <div className={styles.topGamePlaceholder}>🎮</div>
                )}
                <div className={styles.topGameScrim} />
                <div className={styles.topGameRank}>#{i + 1}</div>
                <div className={styles.topGameScore}>
                  <span className={scoreClass(score(g))}>
                    {score(g)}{g.metacritic == null ? '%' : ''}
                  </span>
                </div>
                <div className={styles.topGameInfo}>
                  <div className={styles.topGameTitle}>{g.title}</div>
                  <div className={styles.topGameMeta}>
                    {g.year && <span>{g.year}</span>}
                    {g.platform && <span>{g.platform}</span>}
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      <div className={styles.statGrid}>
        {tiles.map((t, i) => (
          <motion.div
            key={t.k}
            className={`glass ${styles.stat}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.06 }}
          >
            <div className={styles.statK}>{t.k}</div>
            <div className={styles.statV} style={t.small ? { fontSize: '1.25rem' } : undefined}>{t.v}</div>
            <div className={styles.statS}>{t.s}</div>
          </motion.div>
        ))}
        {best && (
          <motion.div
            className={`glass ${styles.stat}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.24 }}
          >
            <div className={styles.statK}>Highest rated</div>
            <div className={styles.statV} style={{ fontSize: '1.05rem' }}>
              <button className={styles.linkBtn} onClick={() => setOpenId(best.id)}>{best.title}</button>
            </div>
            <div className={styles.statS}>Metacritic {best.metacritic}</div>
          </motion.div>
        )}
        <motion.div
          className={`glass ${styles.stat}`}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
        >
          <div className={styles.statK}>My avg verdict</div>
          <div className={styles.statV}>
            {myRated.length ? `${avg(myRated, (g) => g.rating!).toFixed(1)}/10` : '—'}
          </div>
          <div className={styles.statS}>{myRated.length} games I've scored</div>
        </motion.div>
      </div>

      <h2 className="section-title">Charts</h2>
      <div className={styles.chartGrid}>
        <div className={`glass ${styles.panel}`}>
          <h3>Games by genre</h3>
          <p className={styles.hint}>Top 10 genres in your library</p>
          <div className={styles.plot}>
            <Bar
              data={{
                labels: genresTop.map((x) => x[0]),
                datasets: [{ data: genresTop.map((x) => x[1]), backgroundColor: C.violet, borderRadius: 4, maxBarThickness: 16 }],
              }}
              options={{
                indexAxis: 'y', maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: TIP },
                scales: { x: { grid: { color: GRID }, ticks: { precision: 0 } }, y: { grid: { display: false } } },
              }}
            />
          </div>
        </div>
        <div className={`glass ${styles.panel}`}>
          <h3>Platform split</h3>
          <p className={styles.hint}>Where your library lives</p>
          <div className={styles.plot}>
            <Doughnut
              data={{
                labels: platEntries.map((x) => x[0]),
                datasets: [{
                  data: platEntries.map((x) => x[1]),
                  backgroundColor: [C.blue, C.aqua, C.yellow, C.violet],
                  borderColor: SURFACE, borderWidth: 2, hoverOffset: 6,
                }],
              }}
              options={{
                maintainAspectRatio: false, cutout: '62%',
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 14 } },
                  tooltip: { ...TIP, displayColors: true },
                },
              }}
            />
          </div>
        </div>
        <div className={`glass ${styles.panel}`}>
          <h3>Releases by year</h3>
          <p className={styles.hint}>Release years of rated &amp; dated games</p>
          <div className={styles.plot}>
            <Line
              data={{
                labels: years,
                datasets: [{
                  data: years.map((y) => yearCount[y]), borderColor: C.blue,
                  backgroundColor: 'rgba(57,135,229,0.12)', fill: true, tension: 0.3,
                  borderWidth: 2, pointRadius: 2.5, pointHoverRadius: 6, pointBackgroundColor: C.blue,
                }],
              }}
              options={{
                maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
                plugins: { legend: { display: false }, tooltip: TIP },
                scales: {
                  x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
                  y: { grid: { color: GRID }, ticks: { precision: 0 }, beginAtZero: true },
                },
              }}
            />
          </div>
        </div>
        <div className={`glass ${styles.panel}`}>
          <h3>Games by mood</h3>
          <p className={styles.hint}>What kind of game am I in the mood for?</p>
          <div className={styles.plot}>
            <Bar
              data={{
                labels: moodCounts.map((x) => `${x.mood.icon} ${x.mood.label}`),
                datasets: [{ data: moodCounts.map((x) => x.n), backgroundColor: C.blue, borderRadius: 4, maxBarThickness: 16 }],
              }}
              options={{
                indexAxis: 'y', maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: TIP },
                scales: { x: { grid: { color: GRID }, ticks: { precision: 0 } }, y: { grid: { display: false } } },
              }}
            />
          </div>
        </div>
        <div className={`glass ${styles.panel}`}>
          <h3>My status</h3>
          <p className={styles.hint}>Playing, completed, backlog or dropped</p>
          <div className={styles.plot}>
            <Doughnut
              data={{
                labels: statusEntries.map(([s]) => s),
                datasets: [{
                  data: statusEntries.map(([, n]) => n),
                  backgroundColor: statusEntries.map(([s]) => STATUS_COLORS[s]),
                  borderColor: SURFACE, borderWidth: 2, hoverOffset: 6,
                }],
              }}
              options={{
                maintainAspectRatio: false, cutout: '62%',
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 14 } },
                  tooltip: { ...TIP, displayColors: true },
                },
              }}
            />
          </div>
        </div>
        <div className={`glass ${styles.panel}`}>
          <h3>Metacritic distribution</h3>
          <p className={styles.hint}>Critic score bands across the library</p>
          <div className={styles.plot}>
            <Bar
              data={{
                labels: bands.map((b) => b[0]),
                datasets: [{
                  data: bands.map((b) => rated.filter((g) => b[1](g.metacritic!)).length),
                  backgroundColor: C.aqua, borderRadius: 4, maxBarThickness: 44,
                }],
              }}
              options={{
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: TIP },
                scales: {
                  x: { grid: { display: false } },
                  y: { grid: { color: GRID }, ticks: { precision: 0 }, beginAtZero: true },
                },
              }}
            />
          </div>
        </div>
      </div>

      <h2 className="section-title">Top 5 by mood</h2>
      <div className={styles.topGrid}>
        {MOODS.map((mood) => {
          const pool = games.filter((g) => moodMatches(mood, g.genres) && score(g) != null)
          const top = [...pool].sort(byScore).slice(0, 5)
          if (!top.length) return null
          return (
            <div key={mood.key} className={`glass ${styles.topPanel}`}>
              <h3>{mood.icon} {mood.label}<span className={styles.topCount}>{pool.length} rated</span></h3>
              <ol>
                {top.map((g, i) => {
                  const sc = score(g)
                  return (
                    <li key={g.id}>
                      <button className={styles.topRow} onClick={() => setOpenId(g.id)}>
                        <span className={styles.rank}>{i + 1}</span>
                        <span>
                          <span className={styles.rowTitle}>{g.title}</span>
                          {g.year && <span className={styles.rowYear}> · {g.year}</span>}
                        </span>
                        <span
                          className={`${styles.scoreBadge} ${scoreClass(sc)}`}
                          title={g.metacritic != null ? 'Metacritic' : 'Steam rating'}
                        >
                          {sc}{g.metacritic == null ? '%' : ''}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          )
        })}
      </div>

      <GameModal game={openGame} onClose={() => setOpenId(null)} />
      <AddTitleModal
        category="games"
        label="Games"
        placeholder="Search games…"
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(msg) => { setToast(msg); refresh() }}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
