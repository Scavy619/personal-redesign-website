import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../api/auth'
import { usePosts } from '../api/hooks'
import { MysticAmbience } from '../components/mystic/MysticAmbience'
import { Loading, Notice } from '../components/shared/Notice'
import { SubTabs } from '../components/shared/SubTabs'
import { youtubeId } from '../lib/youtube'
import { ENTRY_KINDS, NAV } from '../nav'
import styles from './Mystic.module.css'

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface Props {
  /** Post.kind value, e.g. "football". */
  kind: string
  title: string
  tagline: string
  icon: string
  /** Nav group label whose subtabs should render (e.g. "Sports"). */
  subtabsOf?: string
}

export function EntriesPage({ kind, title, tagline, icon, subtabsOf }: Props) {
  const { user } = useAuth()
  const { data, loading, error } = usePosts(kind)
  const subtabs = subtabsOf ? NAV.find((g) => g.label === subtabsOf)?.subtabs : undefined
  const back = ENTRY_KINDS[kind]?.back ?? '/'

  return (
    <div>
      {kind === 'journal' && <MysticAmbience />}
      <h1 className={styles.title}><span>{icon}</span> {title}</h1>
      <p className={styles.tagline}>{tagline}</p>

      {subtabs && <SubTabs tabs={subtabs} />}

      {user?.is_staff && (
        <div className={styles.actions}>
          <Link to={`/entry/new?kind=${kind}&back=${encodeURIComponent(back)}`} className="btn-accent">
            ＋ New entry
          </Link>
        </div>
      )}

      {loading && <Loading />}
      {error && <Notice>Could not load entries.</Notice>}
      {data && data.posts.length === 0 && <Notice>No entries yet — write your first one.</Notice>}

      <div className={styles.list}>
        {data?.posts.map((post, i) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.4) }}
          >
            <Link to={`/entry/${post.slug}`} className={`glass ${styles.postCard}`}>
              <div className={styles.postMeta}>
                <span className={styles.kind}>{icon} {title}</span>
                <span className={styles.date}>{fmtDate(post.created_at)}</span>
              </div>
              <h2 className={styles.postTitle}>{post.title}</h2>
              {post.tag_list.length > 0 && (
                <div className={styles.tags}>
                  {post.tag_list.map((t) => (
                    <span key={t} className={styles.tag}>#{t}</span>
                  ))}
                </div>
              )}
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function EntryVideo({ url }: { url: string | undefined }) {
  const id = youtubeId(url)
  if (!id) return null
  return (
    <iframe
      className={styles.video}
      src={`https://www.youtube.com/embed/${id}`}
      title="Video"
      allow="accelerometer; encrypted-media; picture-in-picture"
      allowFullScreen
      loading="lazy"
    />
  )
}
