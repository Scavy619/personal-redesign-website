import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS,
  Filler, Legend, LinearScale, LineElement, LogarithmicScale, PointElement, Tooltip,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { useStats } from '../api/hooks'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { StatCounter } from '../ui/StatCounter'
import { NAV, SECTIONS } from '../nav'
import styles from './Analytics.module.css'

ChartJS.register(
  ArcElement, BarElement, CategoryScale, Filler, Legend,
  LinearScale, LineElement, LogarithmicScale, PointElement, Tooltip,
)

const C = { blue: '#3987e5', aqua: '#199e70', yellow: '#c98500', violet: '#9085e9', rose: '#e5527a' }
const GRID = '#23232f'
const INK_DIM = '#9a9aad'
const TIP = {
  backgroundColor: '#12121c', borderColor: GRID, borderWidth: 1,
  titleColor: '#e8e8f0', bodyColor: INK_DIM, padding: 10, cornerRadius: 8, displayColors: false,
}

export function GlobalAnalytics() {
  const { data: s, loading, error } = useStats()

  if (loading) return <Loading />
  if (error || !s) return <Notice>Could not load stats.</Notice>

  const growthCum: number[] = []
  s.growth.reduce((acc, g) => { growthCum.push(acc + g.n); return acc + g.n }, 0)

  const catEntries = Object.entries(s.counts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])

  return (
    <div>
      <h1 className={styles.title}>📊 Collection Analytics</h1>
      <p className={styles.tagline}>The whole castle in numbers</p>
      <SubTabs tabs={NAV[0].subtabs ?? []} />

      <Reveal>
        <div className={styles.statGrid}>
          {catEntries.map(([cat, n]) => (
            <div key={cat} className={`glass ${styles.stat}`} style={{ '--accent': SECTIONS[cat]?.accent } as React.CSSProperties}>
              <div className={styles.statK}>{SECTIONS[cat]?.icon} {SECTIONS[cat]?.label ?? cat}</div>
              <div className={styles.statV}><StatCounter value={n} /></div>
              {s.avg_by_category[cat] != null && (
                <div className={styles.statS}>avg verdict {s.avg_by_category[cat]}/10</div>
              )}
            </div>
          ))}
          <div className={`glass ${styles.stat}`} style={{ '--accent': '#eab308' } as React.CSSProperties}>
            <div className={styles.statK}>⚖️ Verdicts</div>
            <div className={styles.statV}><StatCounter value={s.rated} /></div>
            <div className={styles.statS}>{s.reviews} written reviews</div>
          </div>
        </div>
      </Reveal>

      <h2 className="section-title">Charts</h2>
      <div className={styles.chartGrid}>
        <Reveal>
          <div className={`glass ${styles.panel}`}>
            <h3>Collection growth</h3>
            <p className={styles.hint}>Cumulative titles over time</p>
            <div className={styles.plot}>
              <Line
                data={{
                  labels: s.growth.map((g) => g.month),
                  datasets: [{
                    data: growthCum, borderColor: C.violet,
                    backgroundColor: 'rgba(144,133,233,0.12)', fill: true, tension: 0.3,
                    borderWidth: 2, pointRadius: 2.5, pointBackgroundColor: C.violet,
                  }],
                }}
                options={{
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false }, tooltip: TIP },
                  scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
                    y: { grid: { color: GRID }, beginAtZero: true },
                  },
                }}
              />
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <div className={`glass ${styles.panel}`}>
            <h3>Genre distribution</h3>
            <p className={styles.hint}>Top genres across everything</p>
            <div className={styles.plot}>
              <Doughnut
                data={{
                  labels: s.top_genres.slice(0, 6).map((g) => g.genre),
                  datasets: [{
                    data: s.top_genres.slice(0, 6).map((g) => g.n),
                    backgroundColor: [C.violet, C.blue, C.aqua, C.yellow, C.rose, '#64748b'],
                    borderColor: '#16161f', borderWidth: 2, hoverOffset: 6,
                  }],
                }}
                options={{
                  maintainAspectRatio: false, cutout: '62%',
                  plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 12, boxHeight: 12, padding: 12 } },
                    tooltip: { ...TIP, displayColors: true },
                  },
                }}
              />
            </div>
          </div>
        </Reveal>
        <Reveal>
          <div className={`glass ${styles.panel}`}>
            <h3>Verdict histogram</h3>
            <p className={styles.hint}>How I score things (1–10)</p>
            <div className={styles.plot}>
              <Bar
                data={{
                  labels: Object.keys(s.histogram),
                  datasets: [{
                    data: Object.values(s.histogram),
                    backgroundColor: C.yellow, borderRadius: 4, maxBarThickness: 34,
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
        </Reveal>
        <Reveal delay={0.05}>
          <div className={`glass ${styles.panel}`}>
            <h3>Split by section</h3>
            <p className={styles.hint}>Where the collection lives</p>
            <div className={styles.plot}>
              <Bar
                data={{
                  labels: catEntries.map(([cat]) => SECTIONS[cat]?.label ?? cat),
                  datasets: [{
                    data: catEntries.map(([, n]) => n),
                    backgroundColor: catEntries.map(([cat]) => SECTIONS[cat]?.accent ?? C.blue),
                    borderRadius: 4, maxBarThickness: 26,
                  }],
                }}
                options={{
                  indexAxis: 'y', maintainAspectRatio: false,
                  plugins: { legend: { display: false }, tooltip: TIP },
                  scales: {
                    x: { grid: { color: GRID }, type: 'logarithmic' as const },
                    y: { grid: { display: false } },
                  },
                }}
              />
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  )
}
