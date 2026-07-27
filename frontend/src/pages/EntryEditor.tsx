import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { createPost } from '../api/hooks'
import { Notice } from '../components/shared/Notice'
import { ENTRY_KINDS } from '../nav'
import styles from './Mystic.module.css'

export function EntryEditor() {
  const navigate = useNavigate()
  const { user, ready } = useAuth()
  const [params] = useSearchParams()
  const kind = params.get('kind') ?? 'journal'
  const cfg = ENTRY_KINDS[kind] ?? ENTRY_KINDS.journal
  const back = params.get('back') ?? cfg.back

  const [title, setTitle] = useState('')
  const [tags, setTags] = useState('')
  const [youtube, setYoutube] = useState('')
  const [link, setLink] = useState('')
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    setError(null)
    const attrs: Record<string, string> = {}
    if (youtube.trim()) attrs.youtube = youtube.trim()
    if (link.trim()) attrs.link = link.trim()
    try {
      await createPost({ kind, title: title.trim(), content, tags, attrs })
      navigate(back)
    } catch {
      setError('Could not create the entry — please try again.')
      setBusy(false)
    }
  }

  if (ready && !user?.is_staff) return <Notice>Only the admin can write entries.</Notice>

  return (
    <div className={styles.editorWrap}>
      <nav className={styles.crumbs}>
        <Link to={back}>{cfg.icon} {cfg.label}</Link>
        <span> / </span>
        <span>New entry</span>
      </nav>
      <h1 className={styles.title}>New {cfg.label.toLowerCase()} entry</h1>

      <form onSubmit={submit} className={`glass ${styles.form}`}>
        <label className={styles.field}>
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={300} />
        </label>
        <label className={styles.field}>
          <span>Tags (comma-separated)</span>
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="derby, highlights" maxLength={300} />
        </label>
        <label className={styles.field}>
          <span>YouTube video URL (optional — embedded on the entry)</span>
          <input value={youtube} onChange={(e) => setYoutube(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
        </label>
        <label className={styles.field}>
          <span>Extra link (optional)</span>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" />
        </label>
        <label className={styles.field}>
          <span>Content (markdown supported)</span>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={12} />
        </label>
        {error && <p className={styles.error}>{error}</p>}
        <button type="submit" className="btn-accent" disabled={busy}>
          {busy ? 'Creating…' : 'Create entry'}
        </button>
      </form>
    </div>
  )
}
