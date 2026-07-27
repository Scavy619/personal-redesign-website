import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { usePost } from '../api/hooks'
import { CommentSection } from '../components/shared/CommentSection'
import { Loading, Notice } from '../components/shared/Notice'
import { EntryVideo } from './EntriesPage'
import { ENTRY_KINDS } from '../nav'
import styles from './Mystic.module.css'

export function EntryDetail() {
  const { slug = '' } = useParams()
  const { data, loading, error } = usePost(slug)

  const kind = data?.post.kind
  useEffect(() => {
    const accent = kind ? ENTRY_KINDS[kind]?.accent : undefined
    if (accent) document.documentElement.style.setProperty('--accent', accent)
  }, [kind])

  if (loading) return <Loading />
  if (error || !data) return <Notice>Entry not found.</Notice>
  const post = data.post
  const cfg = ENTRY_KINDS[post.kind]

  return (
    <article>
      <nav className={styles.crumbs}>
        <Link to={cfg?.back ?? '/'}>{cfg?.icon ?? '📄'} {cfg?.label ?? 'Entries'}</Link>
        <span> / </span>
        <span>{post.title}</span>
      </nav>
      <h1 className={styles.title}>{post.title}</h1>
      <div className={styles.postMeta}>
        <span className={styles.kind}>{cfg?.icon} {cfg?.label ?? post.kind}</span>
        <span className={styles.date}>
          {new Date(post.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
      </div>

      <EntryVideo url={post.attrs?.youtube} />

      <div className={styles.content}>
        <Markdown remarkPlugins={[remarkGfm]}>{post.content}</Markdown>
      </div>

      {post.attrs?.link && (
        <p>
          <a className="btn-accent" href={post.attrs.link} target="_blank" rel="noreferrer">
            🔗 Open link
          </a>
        </p>
      )}

      {post.tag_list.length > 0 && (
        <div className={styles.tags}>
          {post.tag_list.map((t) => (
            <span key={t} className={styles.tag}>#{t}</span>
          ))}
        </div>
      )}

      <CommentSection post={post.id} />
    </article>
  )
}
