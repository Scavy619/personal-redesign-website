import { Link } from 'react-router-dom'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { NAV } from '../nav'
import styles from './GamingHome.module.css'

const gamesTabs = NAV.find((g) => g.label === 'Games')!.subtabs!

/* ──────────────────────────────────────────────────────────────
   Currently playing — edit this list as the rotation changes.
   `extId` is the Steam app id, which is also the detail-page route.
   ────────────────────────────────────────────────────────────── */
interface Showcase {
  extId: string
  title: string
  status: 'playing' | 'next'
  since?: string
  rating?: number
  tagline: string
  blurb: string
  highlights: string[]
}

const SHOWCASE: Showcase[] = [
  {
    extId: '1623730',
    title: 'Palworld',
    status: 'playing',
    since: 'Playing now — v1.0',
    rating: 9,
    tagline: 'Creature-collecting, rebuilt around survival',
    blurb:
      "The one I keep coming back to. Palworld takes the creature-collector loop I grew up on and " +
      "rebuilds it around base-building and survival, and somehow the two halves make each other better. " +
      "Catching Pals never stops being satisfying, the world rewards wandering off the path, and in co-op " +
      "it turns into the most relaxed fun I've had in years. Reaching 1.0 sharpened everything — it feels " +
      "finished now, not merely playable.",
    highlights: [
      'Creature-collection and survival that genuinely fit together',
      'An open world worth exploring off the marked path',
      'Pals with real personality — and real utility at the base',
      'Co-op that makes every system better',
    ],
  },
  {
    extId: '2807960',
    title: 'Battlefield 6',
    status: 'next',
    tagline: 'Up next — back to large-scale war',
    blurb:
      'Battlefield at its best is the sandbox nothing else replicates: the collapsing building, the ' +
      'unplanned rescue, the squad that pulls a round back from nowhere. Hoping 6 leans into that.',
    highlights: ['Large-scale combined arms', 'Destruction that changes the map', 'Squad play over scoreboards'],
  },
  {
    extId: '3321460',
    title: 'Crimson Desert',
    status: 'next',
    tagline: 'Up next — an open world to get lost in',
    blurb:
      'The one I am most curious about. A dense, hand-built world with combat that looks like it demands ' +
      'actual attention. If it lands, it is the kind of game I disappear into for a month.',
    highlights: ['Hand-built open world', 'Deliberate, weighty combat', 'Story with a real sense of place'],
  },
]

const hero = (id: string) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/library_hero.jpg`
const cap = (id: string) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/header.jpg`

export function GamingHome() {
  const now = SHOWCASE.find((g) => g.status === 'playing')!
  const next = SHOWCASE.filter((g) => g.status === 'next')

  return (
    <>
      <SubTabs tabs={gamesTabs} />

      {/* ── Now playing ── */}
      <section className={styles.hero}>
        <img className={styles.heroBg} src={hero(now.extId)} alt="" aria-hidden="true" loading="eager" />
        <div className={styles.heroScrim} aria-hidden="true" />
        <div className={styles.heroBody}>
          <span className={styles.badge}>{now.since}</span>
          <h1 className={styles.heroTitle}>{now.title}</h1>
          <p className={styles.heroTagline}>{now.tagline}</p>
          {now.rating != null && (
            <div className={styles.score}>
              <b>{now.rating}</b><span>/10</span>
            </div>
          )}
          <p className={styles.heroBlurb}>{now.blurb}</p>
          <ul className={styles.points}>
            {now.highlights.map((h) => <li key={h}>{h}</li>)}
          </ul>
          <div className={styles.heroActions}>
            <Link className={styles.primary} to={`/games/${now.extId}`}>Open {now.title}</Link>
            <Link className={styles.ghost} to="/games/titles">Browse all games</Link>
          </div>
        </div>
      </section>

      {/* ── Up next ── */}
      <Reveal>
        <h2 className={styles.h2}>On deck</h2>
        <div className={styles.deck}>
          {next.map((g) => (
            <Link key={g.extId} to={`/games/${g.extId}`} className={styles.card}>
              <img className={styles.cardArt} src={cap(g.extId)} alt="" loading="lazy" />
              <div className={styles.cardBody}>
                <span className={styles.cardKicker}>{g.tagline}</span>
                <h3 className={styles.cardTitle}>{g.title}</h3>
                <p className={styles.cardBlurb}>{g.blurb}</p>
                <ul className={styles.cardPoints}>
                  {g.highlights.map((h) => <li key={h}>{h}</li>)}
                </ul>
              </div>
            </Link>
          ))}
        </div>
      </Reveal>

      {/* ── Into the library ── */}
      <Reveal>
        <h2 className={styles.h2}>The rest of the library</h2>
        <div className={styles.jump}>
          <Link to="/games/analytics" className={styles.jumpCard}>
            <span className={styles.jumpIcon}>📊</span>
            <b>Analytics</b>
            <span>Ratings, platforms, genres and trends across the collection</span>
          </Link>
          <Link to="/games/titles" className={styles.jumpCard}>
            <span className={styles.jumpIcon}>🕹️</span>
            <b>Titles</b>
            <span>The full wall — every game, filterable by mood and platform</span>
          </Link>
        </div>
      </Reveal>
    </>
  )
}

export default GamingHome
