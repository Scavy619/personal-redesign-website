import { useEffect, useState } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { apiGet } from './api/client'
import { CategoriesContext } from './api/hooks'
import type { CategoriesResponse } from './types'
import { Layout } from './components/layout/Layout'
import { NAV } from './nav'
import { Home } from './pages/Home'
import { Info } from './pages/Info'
import { CategoryPage } from './pages/CategoryPage'
import { DetailPage } from './pages/DetailPage'
import { SavedDetailPage } from './pages/SavedDetailPage'
import { AnalyticsDashboard } from './pages/AnalyticsDashboard'
import { EntriesPage } from './pages/EntriesPage'
import { EntryDetail } from './pages/EntryDetail'
import { EntryEditor } from './pages/EntryEditor'

const gamesTabs = NAV.find((g) => g.label === 'Games')!.subtabs!
const moviesTabs = NAV.find((g) => g.label === 'Movies / TV')!.subtabs!
const animeTabs = NAV.find((g) => g.label === 'Anime / Manga')!.subtabs!
const booksTabs = NAV.find((g) => g.label === 'Books')!.subtabs!
const sportsTabs = NAV.find((g) => g.label === 'Sports')!.subtabs!

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/info', element: <Info /> },

      // Games — analytics + collection wall; saved-item route before :extId.
      { path: '/games', element: <Navigate to="/games/analytics" replace /> },
      { path: '/games/analytics', element: <AnalyticsDashboard /> },
      { path: '/games/titles', element: <CategoryPage category="games" subtabs={gamesTabs} wallTitle="All games" /> },
      { path: '/games/item/:itemId', element: <SavedDetailPage category="games" basePath="/games/titles" /> },
      { path: '/games/:extId', element: <DetailPage category="games" basePath="/games/titles" /> },

      // Movies / TV
      { path: '/movies', element: <CategoryPage category="movies" subtabs={moviesTabs} wallTitle="Watched" /> },
      { path: '/movies/item/:itemId', element: <SavedDetailPage category="movies" basePath="/movies" /> },
      { path: '/movies/:extId', element: <DetailPage category="movies" /> },
      { path: '/tv', element: <CategoryPage category="tv" subtabs={moviesTabs} wallTitle="Watched" /> },
      { path: '/tv/item/:itemId', element: <SavedDetailPage category="tv" basePath="/tv" /> },
      { path: '/tv/:extId', element: <DetailPage category="tv" /> },

      // Anime / Manga
      { path: '/anime', element: <CategoryPage category="tv-anime" subtabs={animeTabs} wallTitle="Watched" /> },
      { path: '/anime/item/:itemId', element: <SavedDetailPage category="tv-anime" basePath="/anime" /> },
      { path: '/anime/:extId', element: <DetailPage category="tv-anime" basePath="/anime" /> },
      { path: '/manga', element: <CategoryPage category="manga" subtabs={animeTabs} wallTitle="Reading" /> },
      { path: '/manga/item/:itemId', element: <SavedDetailPage category="manga" basePath="/manga" /> },
      { path: '/manga/:extId', element: <DetailPage category="manga" /> },

      // Sports — entry tabs + team collection
      { path: '/sports', element: <Navigate to="/sports/football" replace /> },
      { path: '/sports/football', element: <EntriesPage kind="football" title="Football" tagline="Match notes, analysis and videos" icon="⚽" subtabsOf="Sports" /> },
      { path: '/sports/cricket', element: <EntriesPage kind="cricket" title="Cricket" tagline="Match notes, analysis and videos" icon="🏏" subtabsOf="Sports" /> },
      { path: '/sports/more', element: <EntriesPage kind="sport" title="More sports" tagline="Everything beyond football and cricket" icon="🎯" subtabsOf="Sports" /> },
      { path: '/sports/teams', element: <CategoryPage category="sports" subtabs={sportsTabs} wallTitle="My teams" /> },
      { path: '/sports/teams/item/:itemId', element: <SavedDetailPage category="sports" basePath="/sports/teams" /> },
      { path: '/sports/teams/:extId', element: <DetailPage category="sports" basePath="/sports/teams" /> },

      // Books — notes (entries) + library collection
      { path: '/books', element: <Navigate to="/books/notes" replace /> },
      { path: '/books/notes', element: <EntriesPage kind="book" title="Book notes" tagline="What I read, with notes and videos" icon="📚" subtabsOf="Books" /> },
      { path: '/books/library', element: <CategoryPage category="books" subtabs={booksTabs} wallTitle="My books" /> },
      { path: '/books/library/item/:itemId', element: <SavedDetailPage category="books" basePath="/books/library" /> },
      { path: '/books/library/:extId', element: <DetailPage category="books" basePath="/books/library" /> },

      // Mystic & Blogs
      { path: '/mystic', element: <EntriesPage kind="journal" title="Mystic" tagline="Random entries and link drops" icon="🔮" /> },
      { path: '/blogs', element: <EntriesPage kind="blog" title="Blogs" tagline="Longer writing and link drops" icon="✍️" /> },

      // Entries (shared)
      { path: '/entry/new', element: <EntryEditor /> },
      { path: '/entry/:slug', element: <EntryDetail /> },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  const [cats, setCats] = useState<CategoriesResponse | null>(null)

  useEffect(() => {
    apiGet<CategoriesResponse>('/api/categories/').then(setCats).catch(() => {})
  }, [])

  return (
    <CategoriesContext.Provider value={cats}>
      <RouterProvider router={router} />
    </CategoriesContext.Provider>
  )
}
