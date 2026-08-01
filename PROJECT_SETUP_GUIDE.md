# 🎮 gamersParadise - Complete Setup Guide

## Overview
Full-stack entertainment collection platform (games, movies, TV, books, manga, anime).
- **Frontend**: React + TypeScript + Vite (SPA)
- **Backend**: Django + PostgreSQL + REST API
- **Auth**: Session-based with member comments
- **Data**: 1,287+ items (787 games, 310 movies, 92 TV shows, 70 books, 15 manga, 8 sports, 5 anime)

---

## Quick Start (Local PC)

### Prerequisites
```bash
Python 3.13+
Node.js 18+
PostgreSQL 13+
```

### 1. Clone & Setup Backend
```bash
git clone https://github.com/Scavy619/personal-redesign-website.git
cd gamersParadise

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (see Environment Variables section below)
cp .env.example .env  # if available, else create manually

# Setup database
python manage.py migrate
python manage.py createsuperuser  # admin user

# Seed initial data (optional)
python manage.py populate_watched  # adds demo movies/TV/anime/books
python manage.py add_movies  # adds 200 international cinema films
python manage.py add_top_movies  # adds 500 top IMDb movies
python manage.py add_manga_tv_books  # adds 81 TV + 59 books + 11 manga

# Run backend
python manage.py runserver
```

### 2. Setup Frontend
```bash
cd frontend

# Install dependencies
npm install

# Development server
npm run dev  # runs on http://localhost:5173

# Build for production
npm run build
```

### 3. Access Application
- Frontend: http://localhost:5173
- Django admin: http://localhost:8000/admin
- API: http://localhost:8000/api/

---

## Environment Variables

Create `.env` in project root:

```
# Django
DEBUG=True
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/gamers_paradise

# Optional APIs (leave blank to use free alternatives)
TMDB_API_KEY=  # Movies (optional, uses Cinemeta if blank)
RAWG_API_KEY=  # Games (optional, uses Steam if blank)

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## Database Schema

### Core Models

#### Item (core/models.py)
```python
class Item(models.Model):
    CATEGORIES = [
        'games',        # Steam/RAWG
        'movies',       # Cinemeta/TMDB
        'tv',           # TVmaze
        'tv-anime',     # Jikan
        'manga',        # Jikan
        'books',        # OpenLibrary
        'sports'        # TheSportsDB
    ]
    
    category = CharField(max_length=20)
    title = CharField(max_length=300)
    slug = SlugField(max_length=340)  # category + slug = unique
    cover_url = URLField(blank=True)
    summary = TextField(blank=True)
    external_source = CharField(max_length=40)  # "Steam", "Cinemeta", etc
    external_id = CharField(max_length=64)      # Steam AppID, IMDB ID, etc
    attrs = JSONField()  # Category-specific fields (Platform, Director, Genre, etc)
    rating = PositiveSmallIntegerField(1-10, nullable)  # User's personal rating
    review = TextField(blank=True)  # User's personal verdict (markdown)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

#### User (Django auth)
```python
# Uses Django's built-in User model
# is_staff = True  → can write to API
# is_superuser = True  → admin access
```

#### Comment (core/models.py)
```python
class Comment(models.Model):
    user = ForeignKey(User, on_delete=CASCADE)
    item = ForeignKey(Item, nullable=True, blank=True)  # Comment on saved item
    post = ForeignKey(Post, nullable=True, blank=True)  # Comment on blog post
    parent = ForeignKey(Comment, nullable=True, blank=True)  # One-level replies
    body = TextField(max_length=2000)
    created_at = DateTimeField(auto_now_add=True)
    
    # Constraint: exactly one of item or post must be set
    # Replies can only go one level deep
```

#### Post (core/models.py)
```python
class Post(models.Model):
    KINDS = ['journal', 'blog', 'book', 'football', 'cricket', 'sport']
    
    kind = CharField(max_length=10)
    title = CharField(max_length=300)
    slug = SlugField(max_length=340, unique=True)
    content = TextField()  # Markdown
    tags = CharField(max_length=300)  # Comma-separated
    published = BooleanField(default=True)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)
```

---

## API Endpoints

### Collections
```
GET    /api/games/collection/          List all games
GET    /api/movies/collection/         List all movies
GET    /api/tv/collection/             List all TV shows
GET    /api/books/collection/          List all books
GET    /api/manga/collection/          List all manga
GET    /api/tv-anime/collection/       List all anime
GET    /api/sports/collection/         List all sports teams

POST   /api/items/                     Add new item (staff only)
PATCH  /api/items/<id>/                Update item (staff only)
```

### Auth
```
POST   /api/auth/signup/               Register new user
POST   /api/auth/login/                Login (session-based)
POST   /api/auth/logout/               Logout
GET    /api/auth/me/                   Get current user
```

### Comments
```
GET    /api/comments/                  List comments
POST   /api/comments/                  Add comment (authenticated)
PATCH  /api/comments/<id>/             Update own comment
DELETE /api/comments/<id>/             Delete own comment
```

### Analytics
```
GET    /api/games/analytics/           Game stats + scores
GET    /api/categories/                Category metadata (icons, labels)
```

---

## Data Import

### Pre-loaded Collections (as of 2026-08-01)

| Category | Count | Source | Coverage |
|----------|-------|--------|----------|
| Games | 787 | Steam | 88% covers, 34% summaries |
| Movies | 310 | Cinemeta | 99% covers, 99% summaries |
| TV Shows | 92 | TVmaze | 100% covers, 100% summaries |
| Books | 70 | OpenLibrary | 82% covers, 57% summaries |
| Manga | 15 | Jikan | 100% covers, 100% summaries |
| Anime | 5 | Jikan | 100% covers, 100% summaries |
| Sports | 8 | TheSportsDB | 100% covers |
| **TOTAL** | **1,287** | | **94% avg covers** |

### Import Commands

```bash
# Games (auto-populated from Steam on first search)
python manage.py populate_watched  # 20 demo titles

# Movies
python manage.py add_movies        # 200 international films
python manage.py add_top_movies    # 500 IMDb top-rated

# TV/Manga/Books
python manage.py add_manga_tv_books
```

---

## Frontend Architecture

### Key Pages

| Route | Component | Purpose |
|-------|-----------|---------|
| / | Home | Welcome + featured collections |
| /games/analytics | AnalyticsDashboard | Stats, charts, top 20 games |
| /games/titles | CategoryPage | Museum-style game collection wall |
| /movies | CategoryPage | Movies collection |
| /tv | CategoryPage | TV shows collection |
| /manga | CategoryPage | Manga collection |
| /books/library | CategoryPage | Book collection |
| /profile | Profile | User profile, XP, achievements |
| /analytics | GlobalAnalytics | Cross-category stats |
| /discover | Discover | External trending + recommendations |

### Key Components

| Component | Purpose |
|-----------|---------|
| ItemCard | Portrait (2:3) or landscape (16:9) media cards |
| CardGrid | Responsive grid layout (160px or 280px columns) |
| AnalyticsDashboard | Charts, rankings, filtered browsing |
| CategoryPage | Category-specific collection views |
| AuthModal | Login/signup modal |
| CommentSection | Member comments on items |

---

## Features Implemented

### ✅ Games Collection (v4 "Entertainment OS")
- Mixed layouts (billboard, carousel, masonry, bookshelf)
- Top 20 games gallery (landscape 16:9 tiles)
- Museum-style "Curatorial Picks" hero wall
- Platform grouping (PS5, PS4, PC)
- Mood-based browsing (Action, RPG, Story-driven, etc)
- My Progress tracking (status, hours, progress %)

### ✅ Movies Collection
- 310+ films (international + IMDb top 500)
- Full metadata (director, cast, runtime, ratings)
- 99% cover image coverage

### ✅ TV/Anime/Manga/Books
- Bulk import from TVmaze, Jikan, OpenLibrary
- 92 TV shows, 15 manga, 70 books
- Full metadata enrichment

### ✅ Auth & Collaboration
- Session-based login/signup
- Member comments (one-level replies)
- Staff-only write endpoints
- User role system

### ✅ Search & Discovery
- Ctrl+K command palette with filters
- Full-text search across items
- Trending external data (Discover page)
- Save recommendations to collection

### ✅ Personal Ratings
- 1-10 star rating system
- Markdown review/verdict
- "Scavy's Verdict" cards on items

---

## Performance Metrics

- Page load times: 27-150ms
- Database queries: sub-10ms
- Concurrent load: 25.7ms avg per request
- Data integrity: 100% (zero duplicates)
- Safe capacity: ~10,000 items (current: 12% load)

---

## Git Workflow

```bash
# Clone
git clone https://github.com/Scavy619/personal-redesign-website.git

# See all commits
git log --oneline

# Key commits:
# 7af3ff6 - Fix chopped game tiles: landscape aspect ratio + wider gallery
# 9ca25da - Add bulk import command for manga, TV, books
# 57ba601 - Games collection museum redesign + 310 movies + auth system
# f19406d - Profile revamp: story sections, avatar, contact info

# Create feature branch
git checkout -b feature/my-feature

# Commit and push
git add .
git commit -m "description"
git push origin feature/my-feature

# Create PR on GitHub
```

---

## Troubleshooting

### Database errors
```bash
python manage.py migrate --run-syncdb
python manage.py makemigrations
python manage.py migrate
```

### Frontend build issues
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Clear cache
```bash
# Django
python manage.py clear_cache

# Frontend (Vite)
rm -rf frontend/.venv frontend/dist
```

---

## Next Steps for Local Setup

1. Clone repo: `git clone https://github.com/Scavy619/personal-redesign-website.git`
2. Follow Quick Start steps above
3. Seed data with management commands
4. Customize categories/fields as needed
5. Add your own items/ratings
6. Deploy to your server

---

## Support

- Django docs: https://docs.djangoproject.com/
- React docs: https://react.dev
- Vite docs: https://vitejs.dev
- API schema: http://localhost:8000/api/schema/ (when running)

