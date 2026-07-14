export interface CategoryConfig {
  slug: string
  label: string
  tagline: string
  accent: string
  icon: string
  placeholder?: string
}

export interface CategoriesResponse {
  categories: CategoryConfig[]
  mystic: CategoryConfig
}

export interface Card {
  id: string
  title: string
  cover: string | null
  subtitle: string | null
}

/** Freeform per-category attributes — values may be strings, numbers or lists. */
export type Attrs = Record<string, string | number | string[] | null | undefined>

export interface Video {
  title: string
  mp4?: string
  youtube_id?: string
  thumb?: string | null
}

export interface SavedItem {
  id: number
  category: string
  title: string
  slug: string
  cover_url: string
  summary: string
  external_source: string
  external_id: string
  attrs: Attrs
  rating: number | null
  review: string
  created_at: string
}

export interface ItemDetail {
  id: string
  title: string
  cover: string | null
  backdrop: string | null
  summary: string | null
  attrs: Attrs
  videos: Video[]
  images: string[]
  source_name: string
  source_url: string
  is_saved: boolean
  saved_item: SavedItem | null
}

export interface PostSummary {
  id: number
  kind: string
  title: string
  slug: string
  tag_list: string[]
  created_at: string
}

export interface PostDetail extends PostSummary {
  content: string
  tags: string
  attrs: Record<string, string | undefined>
  published: boolean
  updated_at: string
}

export interface GameAnalytics {
  id: number
  title: string
  cover: string
  summary: string
  platform: string
  launcher: string
  genres: string[]
  year: number | null
  metacritic: number | null
  steam: number | null
  steamLabel: string
  dev: string
  pub: string
  esrb: string
  rating: number | null
  myStatus: string
}
