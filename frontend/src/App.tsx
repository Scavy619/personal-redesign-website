import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { apiGet } from './api/client'
import { AuthContext, fetchMe, type AuthUser } from './api/auth'
import { CategoriesContext } from './api/hooks'
import type { CategoriesResponse } from './types'
import { Layout } from './components/layout/Layout'
import { Loading } from './components/shared/Notice'
import { NAV } from './nav'
import { Home } from './pages/Home'

// Route-level code splitting: heavier pages load on demand.
const Info = lazy(() => import('./pages/Info').then((m) => ({ default: m.Info })))
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })))
const GlobalAnalytics = lazy(() => import('./pages/GlobalAnalytics').then((m) => ({ default: m.GlobalAnalytics })))
const Discover = lazy(() => import('./pages/Discover').then((m) => ({ default: m.Discover })))
const CategoryPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })))
const DetailPage = lazy(() => import('./pages/DetailPage').then((m) => ({ default: m.DetailPage })))
const SavedDetailPage = lazy(() => import('./pages/SavedDetailPage').then((m) => ({ default: m.SavedDetailPage })))
const AnalyticsDashboard = lazy(() => import('./pages/AnalyticsDashboard').then((m) => ({ default: m.AnalyticsDashboard })))
const EntriesPage = lazy(() => import('./pages/EntriesPage').then((m) => ({ default: m.EntriesPage })))
const EntryDetail = lazy(() => import('./pages/EntryDetail').then((m) => ({ default: m.EntryDetail })))
const EntryEditor = lazy(() => import('./pages/EntryEditor').then((m) => ({ default: m.EntryEditor })))

const GamingHome = lazy(() => import('./pages/GamingHome').then(m => ({ default: m.GamingHome })))
const BooksLibrary = lazy(() => import('./pages/BooksLibrary').then((m) => ({ default: m.BooksLibrary })))
const BooksHome = lazy(() => import('./pages/BooksHome').then((m) => ({ default: m.BooksHome })))

const gamesTabs = NAV.find((g) => g.label === 'Games')!.subtabs!
const moviesTabs = NAV.find((g) => g.label === 'Movies / TV')!.subtabs!
const animeTabs = NAV.find((g) => g.label === 'Anime / Manga')!.subtabs!
const sportsTabs = NAV.find((g) => g.label === 'Sports')!.subtabs!

const S = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/info', element: S(<Info />) },
      { path: '/profile', element: S(<Profile />) },
      { path: '/analytics', element: S(<GlobalAnalytics />) },
      { path: '/discover', element: S(<Discover />) },

      // Games — analytics + collection wall; saved-item route before :extId.
      { path: '/games', element: S(<GamingHome />) },
      { path: '/games/analytics', element: S(<AnalyticsDashboard />) },
      { path: '/games/titles', element: S(<CategoryPage category="games" subtabs={gamesTabs} wallTitle="All games" moods />) },
      { path: '/games/item/:itemId', element: S(<SavedDetailPage category="games" basePath="/games/titles" />) },
      { path: '/games/:extId', element: S(<DetailPage category="games" basePath="/games/titles" />) },

      // Movies / TV
      { path: '/movies', element: S(<CategoryPage category="movies" subtabs={moviesTabs} wallTitle="Watched" />) },
      { path: '/movies/item/:itemId', element: S(<SavedDetailPage category="movies" basePath="/movies" />) },
      { path: '/movies/:extId', element: S(<DetailPage category="movies" />) },
      { path: '/tv', element: S(<CategoryPage category="tv" subtabs={moviesTabs} wallTitle="Watched" />) },
      { path: '/tv/item/:itemId', element: S(<SavedDetailPage category="tv" basePath="/tv" />) },
      { path: '/tv/:extId', element: S(<DetailPage category="tv" />) },

      // Anime / Manga
      { path: '/anime', element: S(<CategoryPage category="tv-anime" subtabs={animeTabs} wallTitle="Watched" />) },
      { path: '/anime/item/:itemId', element: S(<SavedDetailPage category="tv-anime" basePath="/anime" />) },
      { path: '/anime/:extId', element: S(<DetailPage category="tv-anime" basePath="/anime" />) },
      { path: '/manga', element: S(<CategoryPage category="manga" subtabs={animeTabs} wallTitle="Reading" />) },
      { path: '/manga/item/:itemId', element: S(<SavedDetailPage category="manga" basePath="/manga" />) },
      { path: '/manga/:extId', element: S(<DetailPage category="manga" />) },

      // Sports — entry tabs + team collection
      { path: '/sports', element: <Navigate to="/sports/football" replace /> },
      { path: '/sports/football', element: S(<EntriesPage kind="football" title="Football" tagline="Match notes, analysis and videos" icon="⚽" subtabsOf="Sports" />) },
      { path: '/sports/cricket', element: S(<EntriesPage kind="cricket" title="Cricket" tagline="Match notes, analysis and videos" icon="🏏" subtabsOf="Sports" />) },
      { path: '/sports/more', element: S(<EntriesPage kind="sport" title="More sports" tagline="Everything beyond football and cricket" icon="🎯" subtabsOf="Sports" />) },
      { path: '/sports/teams', element: S(<CategoryPage category="sports" subtabs={sportsTabs} wallTitle="My teams" />) },
      { path: '/sports/teams/item/:itemId', element: S(<SavedDetailPage category="sports" basePath="/sports/teams" />) },
      { path: '/sports/teams/:extId', element: S(<DetailPage category="sports" basePath="/sports/teams" />) },

      // Books — notes (entries) + library collection
      { path: '/books', element: S(<BooksHome />) },
      { path: '/books/library', element: S(<BooksLibrary />) },
      { path: '/books/notes', element: S(<EntriesPage kind="book" title="Book notes" tagline="What I read, with notes and videos" icon="📚" subtabsOf="Books" />) },
      { path: '/books/library/item/:itemId', element: S(<SavedDetailPage category="books" basePath="/books/library" />) },
      { path: '/books/library/:extId', element: S(<DetailPage category="books" basePath="/books/library" />) },
      // Short forms kept working for links built before the split.
      { path: '/books/item/:itemId', element: S(<SavedDetailPage category="books" basePath="/books/library" />) },
      { path: '/books/:extId', element: S(<DetailPage category="books" basePath="/books/library" />) },

      // Mystic & Blogs
      { path: '/mystic', element: S(<EntriesPage kind="journal" title="Mystic" tagline="Random entries and link drops" icon="🔮" />) },
      { path: '/blogs', element: S(<EntriesPage kind="blog" title="Blogs" tagline="Longer writing and link drops" icon="✍️" />) },

      // Entries (shared)
      { path: '/entry/new', element: S(<EntryEditor />) },
      { path: '/entry/:slug', element: S(<EntryDetail />) },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  const [cats, setCats] = useState<CategoriesResponse | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authReady, setAuthReady] = useState(false)

  const refreshAuth = useCallback(() => {
    fetchMe()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true))
  }, [])

  useEffect(() => {
    apiGet<CategoriesResponse>('/api/categories/').then(setCats).catch(() => {})
    refreshAuth()
  }, [refreshAuth])

  return (
    <CategoriesContext.Provider value={cats}>
      <AuthContext.Provider value={{ user, ready: authReady, refresh: refreshAuth }}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </CategoriesContext.Provider>
  )
}
