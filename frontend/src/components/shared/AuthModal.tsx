import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { authLogin, authSignup, useAuth } from '../../api/auth'
import styles from './AuthModal.module.css'

type Mode = 'login' | 'signup'

interface Props {
  open: boolean
  onClose: () => void
  initialMode?: Mode
}

export function AuthModal({ open, onClose, initialMode = 'login' }: Props) {
  const { refresh } = useAuth()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setMode(initialMode)
      setUsername('')
      setPassword('')
      setError('')
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open, initialMode])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy || !username.trim() || !password) return
    setBusy(true)
    setError('')
    try {
      const call = mode === 'login' ? authLogin : authSignup
      await call(username.trim(), password)
      refresh()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            className={styles.modal}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
          >
            <h2 className={styles.title}>
              {mode === 'login' ? 'Welcome back' : 'Join Home of Scavy'}
            </h2>

            <div className={styles.modes}>
              {([['login', '🔑 Log in'], ['signup', '✨ Sign up']] as [Mode, string][]).map(([m, text]) => (
                <button
                  key={m}
                  type="button"
                  className={mode === m ? `${styles.modePill} ${styles.modePillOn}` : styles.modePill}
                  onClick={() => { setMode(m); setError('') }}
                >
                  {text}
                </button>
              ))}
            </div>

            <form className={styles.form} onSubmit={submit}>
              <label className={styles.field}>
                <span>Username</span>
                <input
                  ref={inputRef}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  maxLength={150}
                />
              </label>
              <label className={styles.field}>
                <span>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
              </label>
              {error && <p className={styles.error}>{error}</p>}
              <button className="btn-accent" type="submit" disabled={busy || !username.trim() || !password}>
                {busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}
              </button>
              {mode === 'signup' && (
                <p className={styles.hint}>Members can comment on reviews and posts.</p>
              )}
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
