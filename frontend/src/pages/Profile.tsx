import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCollection, useStats } from '../api/hooks'
import { Shelf } from '../components/shared/Shelf'
import { SubTabs } from '../components/shared/SubTabs'
import { Reveal } from '../ui/Reveal'
import { SpotlightCard } from '../ui/SpotlightCard'
import { StatCounter } from '../ui/StatCounter'
import { NAV, SECTIONS, savedItemLink } from '../nav'
import type { SavedItem } from '../types'
import styles from './Profile.module.css'

interface Achievement { icon: string; name: string; desc: string; earned: boolean }

const STORY: { icon: string; title: string; body: string; accent: string; wide?: boolean }[] = [
  {
    icon: '✍️', title: 'The Storyteller', accent: '#f43f5e',
    body: "Writing is where it all began. I've been part of the Mumbai Writers' Association guild since my college days, and the road since has run through Bollywood and regional projects of every shape — newsrooms and post-production floors, a script supervisor's chair on working sets, plays under the lights of Prithvi Theatre, and the writers' rooms of TV series. Different mediums, same job: build a world, fill it with characters worth caring about, and make it resonate.",
    wide: true,
  },
  {
    icon: '🎮', title: 'Player Two, Ready', accent: '#8b5cf6',
    body: "Games, movies and anime are more than entertainment to me — they're culture, inspiration, and some of the best lessons in people and emotion I've ever had. I game on PC and PlayStation, and I love a good online session — hit me up for a party invite.",
  },
  {
    icon: '🧠', title: 'The Techie Bit', accent: '#38bdf8',
    body: "I built and host this website myself — it's my playground as much as my library. These days I'm deep into AI and cybersecurity, learning by building and breaking things. Creativity plus technology is the whole point: make things that work, then make them mean something.",
  },
  {
    icon: '⚽', title: 'The Beautiful Game', accent: '#22c55e',
    body: "Football has my whole heart — international nights and league weekends alike. It starts at home: the Indian national team and Jamshedpur FC, and a stubborn dream of watching India qualify for a World Cup. And yes — I'm a Liverpool fan. The comebacks, the relentless pressing, eleven playing as one: that's not just football, that's a mindset I carry everywhere. When the cricket's on? Team India, always.",
    wide: true,
  },
  {
    icon: '🐾', title: 'Four-Legged Loyalties', accent: '#f59e0b',
    body: "Proud former pet parent. The companionship animals bring is unmatched, and I'll happily derail any conversation to talk about them.",
  },
  {
    icon: '🤝', title: "Let's Connect", accent: '#ec4899',
    body: "If you can talk games, films, anime, tech, football, writing — or just life — we'll get along. I'm open to conversations, collaborations and writing work, and I offer free legal consultation to anyone who needs it.",
  },
]

function levelFromXp(xp: number) {
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 120)))
  const currFloor = 120 * level * level
  const nextFloor = 120 * (level + 1) * (level + 1)
  const pct = Math.min(99, Math.round(((xp - currFloor) / (nextFloor - currFloor)) * 100))
  return { level, pct, next: nextFloor - xp }
}

export function Profile() {
  const stats = useStats()
  const games = useCollection('games', true)
  const movies = useCollection('movies', true)
  const tv = useCollection('tv', true)
  const anime = useCollection('tv-anime', true)
  const books = useCollection('books', true)

  const s = stats.data
  const totalItems = useMemo(
    () => Object.values(s?.counts ?? {}).reduce((a, b) => a + b, 0),
    [s],
  )
  const xp = totalItems * 2 + (s?.reviews ?? 0) * 25 + (s?.rated ?? 0) * 10 + (s?.posts ?? 0) * 15
  const { level, pct, next } = levelFromXp(xp)

  const favorites: SavedItem[] = useMemo(() => {
    const pools = [games.data, movies.data, tv.data, anime.data, books.data]
      .flatMap((d) => d?.items ?? [])
    return pools.filter((i) => i.rating != null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 12)
  }, [games.data, movies.data, tv.data, anime.data, books.data])

  const achievements: Achievement[] = useMemo(() => {
    const g = s?.counts.games ?? 0
    return [
      { icon: '🏰', name: 'Vault Keeper', desc: '500+ games in the vault', earned: g >= 500 },
      { icon: '⚖️', name: 'First Verdict', desc: 'Rated your first title', earned: (s?.rated ?? 0) >= 1 },
      { icon: '✍️', name: 'Critic', desc: 'Wrote your first review', earned: (s?.reviews ?? 0) >= 1 },
      { icon: '💯', name: 'Century Club', desc: 'Rated 100 titles', earned: (s?.rated ?? 0) >= 100 },
      { icon: '🎬', name: 'Cinephile', desc: '20+ movies watched', earned: (s?.counts.movies ?? 0) >= 20 },
      { icon: '📚', name: 'Bookworm', desc: '10+ books shelved', earned: (s?.counts.books ?? 0) >= 10 },
      { icon: '⛩️', name: 'Otaku Rising', desc: '5+ anime tracked', earned: (s?.counts['tv-anime'] ?? 0) >= 5 },
      { icon: '🔮', name: 'Mystic Scribe', desc: '10 journal entries', earned: (s?.posts ?? 0) >= 10 },
    ]
  }, [s])

  const profileTabs = NAV[0].subtabs ?? []
  const maxMonth = Math.max(...(s?.growth.map((g) => g.n) ?? [1]), 1)

  return (
    <div>
      <div className={styles.banner}>
        <div className={styles.bannerGlow} />
        <motion.div
          className={styles.identity}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <img
            src="/static/core/profile.jpg"
            alt="Scavy"
            className={styles.avatarImg}
            onError={(e) => { (e.target as HTMLImageElement).outerHTML = '<div class="' + styles.avatar + '">🐾</div>' }}
          />
          <div>
            <h1 className={styles.name}>Scavy</h1>
            <p className={styles.sub}>Storyteller · Gamer · Techie · Curator of this castle</p>
            <div className={styles.contact}>
              <a className="chip" href="mailto:sindhusmonk@gmail.com">✉️ sindhusmonk@gmail.com</a>
              <a className="chip" href="tel:+918588873768">📞 +91 85888 73768</a>
            </div>
          </div>
          <div className={styles.xp}>
            <div className="score-ring" style={{ '--pct': pct, width: 84, height: 84 } as React.CSSProperties}>
              <div className={styles.xpInner}>
                <span className={styles.xpLevel}>{level}</span>
                <span className={styles.xpLabel}>level</span>
              </div>
            </div>
            <span className={styles.xpNext}>{next.toLocaleString()} XP to next</span>
          </div>
        </motion.div>
      </div>

      <SubTabs tabs={profileTabs} />

      <Reveal>
        <p className={styles.lede}>
          I'm a creative mind with an incurable love for stories — the ones we play, the ones
          we watch, and the ones I get to write. This site is my castle: a window into what I
          collect, what I build, and what I'd happily talk about for hours. If you're here,
          you're already curious — and that's the best starting point I know.
        </p>
      </Reveal>

      <Reveal>
        <div className={styles.storyGrid}>
          {STORY.map((sct) => (
            <SpotlightCard
              key={sct.title}
              className={`glass ${styles.storyCard} ${sct.wide ? styles.storyWide : ''}`}
              style={{ '--accent': sct.accent } as React.CSSProperties}
            >
              <span className={styles.storyIcon}>{sct.icon}</span>
              <h3 className={styles.storyTitle}>{sct.title}</h3>
              <p className={styles.storyBody}>{sct.body}</p>
              {sct.title === "Let's Connect" && (
                <div className={styles.storyContact}>
                  <a className="chip chip--accent" href="mailto:sindhusmonk@gmail.com">✉️ sindhusmonk@gmail.com</a>
                  <a className="chip" href="tel:+918588873768">📞 +91 85888 73768</a>
                </div>
              )}
            </SpotlightCard>
          ))}
        </div>
      </Reveal>

      {s && (
        <Reveal>
          <div className={styles.quickStats}>
            {[
              ['🎮', s.counts.games ?? 0, 'games'],
              ['🎬', (s.counts.movies ?? 0) + (s.counts.tv ?? 0), 'watched'],
              ['⛩️', (s.counts['tv-anime'] ?? 0) + (s.counts.manga ?? 0), 'anime & manga'],
              ['📚', s.counts.books ?? 0, 'books'],
              ['⚖️', s.rated, 'verdicts'],
              ['✍️', s.posts, 'entries'],
            ].map(([icon, n, label]) => (
              <div key={String(label)} className={`glass ${styles.quickStat}`}>
                <span>{icon}</span>
                <strong><StatCounter value={Number(n)} /></strong>
                <em>{label}</em>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <h2 className="section-title">🏆 Achievements</h2>
        <div className={styles.badges}>
          {achievements.map((a) => (
            <SpotlightCard
              key={a.name}
              className={`glass ${styles.badge} ${a.earned ? '' : styles.badgeLocked}`}
            >
              <span className={styles.badgeIcon}>{a.icon}</span>
              <span className={styles.badgeName}>{a.name}</span>
              <span className={styles.badgeDesc}>{a.desc}</span>
              {!a.earned && <span className={styles.lock}>🔒</span>}
            </SpotlightCard>
          ))}
        </div>
      </Reveal>

      {s && s.top_genres.length > 0 && (
        <Reveal>
          <h2 className="section-title">🧬 Favourite genres</h2>
          <div className={styles.genres}>
            {s.top_genres.map((g, i) => (
              <span key={g.genre} className="chip" style={{ fontSize: `${Math.max(0.95 - i * 0.03, 0.72)}rem` }}>
                {g.genre} <em className={styles.genreN}>{g.n}</em>
              </span>
            ))}
          </div>
        </Reveal>
      )}

      {favorites.length > 0 && (
        <Reveal>
          <Shelf
            title="⭐ All-time favourites"
            accent="#eab308"
            items={favorites.map((it) => ({
              key: `${it.category}-${it.id}`,
              to: savedItemLink(it.category, it),
              title: it.title,
              cover: it.cover_url || null,
              rating: it.rating,
            }))}
          />
        </Reveal>
      )}

      {s && (
        <Reveal>
          <h2 className="section-title">🗓️ Collection heatmap</h2>
          <div className={`glass ${styles.heatmap}`}>
            {s.growth.map((g) => (
              <div key={g.month} className={styles.heatCol} title={`${g.month}: ${g.n} added`}>
                <div
                  className={styles.heatCell}
                  style={{ opacity: 0.15 + (g.n / maxMonth) * 0.85 }}
                />
                <span>{g.month.slice(2)}</span>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {s && s.activity.length > 0 && (
        <Reveal>
          <h2 className="section-title">⚡ Recent activity</h2>
          <div className={styles.activity}>
            {s.activity.map((a, i) => (
              <Link
                key={i}
                className={`glass ${styles.event}`}
                to={a.type === 'item'
                  ? savedItemLink(a.category!, { id: a.id!, external_id: a.external_id ?? '' })
                  : `/entry/${a.slug}`}
              >
                <span className={styles.eventIcon}>
                  {a.type === 'item' ? SECTIONS[a.category!]?.icon ?? '📦' : '✍️'}
                </span>
                <span className={styles.eventBody}>
                  <strong>{a.title}</strong>
                  <em>{a.type === 'item' ? `added to ${SECTIONS[a.category!]?.label ?? a.category}` : `new ${a.kind} entry`}</em>
                </span>
                {a.rating != null && <span className={styles.eventRating}>★ {a.rating}</span>}
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      <Reveal>
        <h2 className="section-title">🌐 Community</h2>
        <div className={styles.soonGrid}>
          {[
            ['💬', 'Comments', 'Margin notes from friends on your verdicts'],
            ['👥', 'Followers', 'Let others follow the castle'],
            ['🏅', 'Ranks', 'Community leaderboards'],
          ].map(([icon, name, desc]) => (
            <div key={String(name)} className={`glass ${styles.soonCard}`}>
              <span className={styles.soonBadge}>coming soon</span>
              <span className={styles.soonIcon}>{icon}</span>
              <strong>{name}</strong>
              <em>{desc}</em>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
  )
}
