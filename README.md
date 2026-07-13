# 🎮 Gamers Paradise

A personal media-hub website with seven tabs — **Games, Movies, Books, Manga,
TV Anime, Sports** and **Mystic** (your own journal & blog). Data, artwork and
trailers come from free public APIs but render entirely in this site's own
design. Everything is stored in **PostgreSQL** with flexible `jsonb` columns,
and the whole database is browsable/editable from the browser via the
**Django admin**.

## Stack

- **Python / Django 5** — pages, templates and the admin (web DB UI)
- **PostgreSQL 17** (native install, open source) — `jsonb` `attrs` columns so
  every tab can grow its own fields without migrations
- No Node, no Docker — the whole footprint is a few hundred MB

## It's live

- **Website: https://parashars.co.in** (nginx → gunicorn, HTTPS via Let's Encrypt)
- **Database admin (web UI): https://parashars.co.in/admin** — user `admin`,
  password in `.admin-credentials` (gitignored). Change it anytime with
  `.venv/bin/python manage.py changepassword admin`

The app runs as a systemd service and starts on boot:

```bash
sudo systemctl status gamers-paradise    # gunicorn on 127.0.0.1:8000
sudo systemctl restart gamers-paradise   # after changing code
sudo journalctl -u gamers-paradise -e    # logs
```

nginx config: `/etc/nginx/sites-available/parashars.co.in`.

## API keys — none required

**Every tab works with zero signups.** Games use the Steam store API and
Movies use the iTunes Search API, both keyless.

Optional upgrade: if you ever get keys for RAWG (rawg.io/apidocs) or TMDB
(themoviedb.org — note: often blocked by Indian ISPs), put them in `.env` as
`RAWG_API_KEY` / `TMDB_API_KEY` and those richer sources take over
automatically. Remove the keys to fall back to Steam/iTunes.

## Seed some content

```bash
.venv/bin/python manage.py seed   # pulls a few popular titles into every tab
```

## How data flows

1. A tab page asks its source client (`core/sources/*.py`) to browse or search:
   Steam (games), iTunes (movies), Open Library (books), Jikan/MyAnimeList
   (manga + TV anime), TheSportsDB (sports).
2. `cached_fetch()` checks the `external_cache` table first (24h TTL), so
   upstream APIs are hit rarely and pages stay fast.
3. Detail pages show summary, per-category attributes, screenshots and
   **embedded trailers** (YouTube embeds / RAWG mp4) — embedded, never
   re-hosted.
4. "Save to my collection" copies an item into the `items` table; its
   category-specific fields land in the `attrs` jsonb column. Add any new keys
   you like from the admin — no migration needed.

> **Attribution note:** the footer credits RAWG, TMDB, Jikan/MyAnimeList,
> Open Library and TheSportsDB. Keep it — their free terms require it.

## Project layout

```
paradise/           Django project (settings, urls)
core/
  models.py         Item / Post / ExternalCache (jsonb attrs)
  sources/          one client per public API + shared cache
  views.py urls.py  pages: home, category, detail, mystic
  templates/core/   the site's own presentation
  static/core/      dark theme CSS
  management/commands/seed.py
```
