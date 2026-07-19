import { useEffect } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { SiteHeader } from './SiteHeader'
import { CommandPalette } from '../shared/CommandPalette'
import { ScrollProgress } from '../../ui/ScrollProgress'
import { useSmoothScroll } from '../../lib/useSmoothScroll'
import { ENTRY_KINDS, groupForPath } from '../../nav'
import styles from './Layout.module.css'

const DEFAULT_ACCENT = '#8b5cf6'

export function Layout() {
  useSmoothScroll()
  const location = useLocation()
  const [params] = useSearchParams()

  let accent = groupForPath(location.pathname)?.accent
  if (!accent && location.pathname.startsWith('/entry')) {
    const kind = params.get('kind') ?? ''
    accent = ENTRY_KINDS[kind]?.accent
  }

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent ?? DEFAULT_ACCENT)
  }, [accent])

  return (
    <div className={styles.shell}>
      <ScrollProgress />
      <SiteHeader />
      <CommandPalette />
      <main className={`container ${styles.main}`}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <p>Home of Scavy — my personal library of my favourite things.</p>
        <p>
          Data &amp; artwork courtesy of{' '}
          <a href="https://rawg.io" target="_blank" rel="noreferrer">RAWG</a>,{' '}
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>,{' '}
          <a href="https://jikan.moe" target="_blank" rel="noreferrer">Jikan / MyAnimeList</a>,{' '}
          <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a> and{' '}
          <a href="https://www.thesportsdb.com" target="_blank" rel="noreferrer">TheSportsDB</a>.
          {' · '}
          <a href="/admin/">Database admin</a>
        </p>
      </footer>
    </div>
  )
}
