import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { authLogout, useAuth } from '../../api/auth'
import { AuthModal } from '../shared/AuthModal'
import { GlobalAdd } from '../shared/GlobalAdd'
import { NAV, groupForPath } from '../../nav'
import styles from './SiteHeader.module.css'

export function SiteHeader() {
  const location = useLocation()
  const active = groupForPath(location.pathname)
  const { user, ready, refresh } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)

  function logout() {
    authLogout().finally(refresh)
  }

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandIcon}>🐾</span>
          <span>
            Home of <span className="accent-text">Scavy</span>
          </span>
        </Link>
        <button
          className={styles.searchHint}
          onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
          title="Search (Ctrl+K)"
        >
          🔍 <kbd>Ctrl K</kbd>
        </button>
        {user?.is_staff && <GlobalAdd />}
        {ready && (
          user ? (
            <span className={styles.account}>
              <span className={styles.accountName}>
                {user.is_staff ? '⭐ ' : ''}{user.username}
              </span>
              <button className={styles.accountBtn} onClick={logout}>Log out</button>
            </span>
          ) : (
            <button className={styles.accountBtn} onClick={() => setAuthOpen(true)}>
              🔑 Log in
            </button>
          )
        )}
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        <nav className={styles.nav}>
          {NAV.map((tab) => (
            <Link
              key={tab.label}
              to={tab.path}
              className={
                active?.label === tab.label ? `${styles.tab} ${styles.tabActive}` : styles.tab
              }
              style={{ '--tab-accent': tab.accent } as React.CSSProperties}
            >
              <span className={styles.tabIcon}>{tab.icon}</span>
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
