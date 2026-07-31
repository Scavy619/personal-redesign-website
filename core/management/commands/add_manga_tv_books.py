"""Bulk add manga, TV shows, and books to collections with validation."""

import time
from django.core.management.base import BaseCommand

from core.matching import pick_best
from core.models import Item
from core.saving import save_detail_to_collection
from core.sources import get_source

MANGA_TITLES = [
    ("Berserk", 1989), ("One Piece", 1997), ("Vagabond", 1998),
    ("Monster", 1994), ("Fullmetal Alchemist", 2001), ("Vinland Saga", 2005),
    ("20th Century Boys", 1999), ("Kingdom", 2006), ("Death Note", 2003),
    ("Hunter × Hunter", 1998), ("Slam Dunk", 1990), ("JoJo's Bizarre Adventure", 1987),
    ("Attack on Titan", 2009), ("Goodnight Punpun", 2007), ("Pluto", 2003),
    ("The Climber", 2007), ("Akira", 1982), ("Ashita no Joe", 1968),
    ("Gintama", 2003), ("Dorohedoro", 2000), ("Claymore", 2001),
    ("Chainsaw Man", 2018), ("Tokyo Ghoul", 2011), ("Haikyuu!!", 2012),
    ("Dragon Ball", 1984),
]

TV_TITLES = [
    # Drama/Premium
    ("Breaking Bad", 2008), ("The Wire", 2002), ("The Sopranos", 1999),
    ("Game of Thrones", 2011), ("Chernobyl", 2019), ("Band of Brothers", 2001),
    ("Better Call Saul", 2015), ("True Detective", 2014), ("Sherlock", 2010),
    ("The Twilight Zone", 1959), ("Succession", 2018), ("Mad Men", 2007),
    ("Fargo", 2014), ("Severance", 2022), ("Dark", 2017),
    ("Twin Peaks", 1990), ("The Leftovers", 2014), ("Peaky Blinders", 2013),
    ("Six Feet Under", 2001), ("Lost", 2004),

    # Comedy
    ("The Office", 2005), ("Friends", 1994), ("Frasier", 1993),
    ("Cheers", 1982), ("Parks and Recreation", 2009), ("Arrested Development", 2003),
    ("Fleabag", 2016), ("The Bear", 2022), ("The West Wing", 1999),

    # Action/Thriller
    ("24", 2001), ("Prison Break", 2005), ("Narcos", 2015),
    ("Oz", 1997), ("Rome", 2005), ("Boardwalk Empire", 2010),
    ("Deadwood", 2004), ("Justified", 2010), ("The Shield", 2002),
    ("Dexter", 2006), ("Mr. Robot", 2015), ("Person of Interest", 2011),
    ("The Expanse", 2015), ("Firefly", 2002), ("Battlestar Galactica", 2004),

    # Sci-Fi/Fantasy/Anime
    ("Stranger Things", 2016), ("The Last of Us", 2023), ("The Boys", 2019),
    ("Arcane", 2021), ("Andor", 2022), ("The Mandalorian", 2019),
    ("Avatar: The Last Airbender", 2005), ("BoJack Horseman", 2014),
    ("The Simpsons", 1989), ("South Park", 1997), ("Cowboy Bebop", 1998),
    ("Steins;Gate", 2011), ("Neon Genesis Evangelion", 1995),
    ("Hunter × Hunter", 2011), ("One Piece", 1999),

    # Mystery/Thriller
    ("The Haunting of Hill House", 2018), ("The Queen's Gambit", 2020),
    ("Mare of Easttown", 2021), ("Shōgun", 2024), ("Blue Eye Samurai", 2023),

    # Period/Drama
    ("The Crown", 2016), ("The Marvelous Mrs. Maisel", 2017),
    ("Ozark", 2017), ("The Good Place", 2016), ("Broadchurch", 2013),
    ("Line of Duty", 2012), ("Blackadder", 1983),

    # Comedy/Misc
    ("It's Always Sunny in Philadelphia", 2005), ("Community", 2009),
    ("Silicon Valley", 2014), ("The IT Crowd", 2006), ("Spartacus", 2010),
    ("The Walking Dead", 2010), ("Hannibal", 2013), ("Utopia", 2014),
    ("The Newsroom", 2012), ("The Pacific", 2010), ("Daredevil", 2015),
    ("The Penguin", 2024), ("Bluey", 2018), ("Futurama", 1999),
    ("Rick and Morty", 2013), ("Seinfeld", 1989),
    ("Twin Peaks: The Return", 2017), ("The Knick", 2013),
]

BOOK_TITLES = [
    ("Becoming Supernatural", "Dr. Joe Dispenza"),
    ("Fingerprints of the Gods", "Graham Hancock"),
    ("Midnight's Children", "Salman Rushdie"),
    ("Chandrakanta", "Babu Devkinandan Khatri"),
    ("A Game of Thrones", "George R.R. Martin"),
    ("Dune", "Frank Herbert"),
    ("Gods, Guns & Missionaries", "Manu S. Pillai"),
    ("Pet Sematary", "Stephen King"),
    ("Speaking Of Films", "Satyajit Ray"),
    ("Mahagatha", "Satyarth Nayak"),
    ("Project Hail Mary", "Andy Weir"),
    ("The Fyodor Dostoevsky BBC Radio Drama Collection", "Fyodor Dostoevsky"),
    ("The Art of Dramatic Writing", "Lajos Egri"),
    ("Why Nations Fail", "Daron Acemoglu"),
    ("Indica", "Pranay Lal"),
    ("Urdu Ki Chuni Hui Kahaniyan", "Kamleshwar"),
    ("Nexus", "Yuval Noah Harari"),
    ("Night Train at Deoli", "Ruskin Bond"),
    ("Kafka on the Shore", "Haruki Murakami"),
    ("The Golden Road", "William Dalrymple"),
    ("Early Indians", "Tony Joseph"),
    ("P.G. Wodehouse Volume 1", "P.G. Wodehouse"),
    ("Understanding Power", "Noam Chomsky"),
    ("The Covenant of Water", "Abraham Verghese"),
    ("Sapiens", "Yuval Noah Harari"),
    ("Indian Summer", "Alex von Tunzelmann"),
    ("Mahabharat", "Sadhguru"),
    ("Being Different", "Rajiv Malhotra"),
    ("The Ultimate Horror Collection", "H.P. Lovecraft"),
    ("Meditation and Its Method", "Swami Vivekananda"),
    ("365 Tales of Indian Mythology", "Om Books International"),
    ("Cosmos", "Carl Sagan"),
    ("Krantikari", "Sanjeev Sanyal"),
    ("Maalgudi Ki Kahaniyan", "R.K. Narayan"),
    ("Emergency Chronicles", "Gyan Prakash"),
    ("Autobiography of a Yogi", "Paramahansa Yogananda"),
    ("Essence of the Upanishads", "Eknath Easwaran"),
    ("The Monkey's Paw", "W. W. Jacobs"),
    ("The Brain", "David Eagleman"),
    ("Savarkar Vol 1", "Vikram Sampath"),
    ("The Bhagavad Gita", "Eknath Easwaran"),
    ("Sita Ke Paanch Nirnay", "Devdutt Pattanaik"),
    ("A Time for all Things", "Ruskin Bond"),
    ("Harry Potter and the Goblet of Fire", "J.K. Rowling"),
    ("India's Wars", "Arjun Subramaniam"),
    ("1962: The War That Wasn't", "Shiv Kunal Verma"),
    ("Anatomy of a Murder", "Robert Traver"),
    ("Fire and Blood", "George R.R. Martin"),
    ("The God Delusion", "Richard Dawkins"),
    ("The Story of World War II", "Donald L. Miller"),
    ("Norwegian Wood", "Haruki Murakami"),
    ("The Demon-Haunted World", "Carl Sagan"),
    ("The Silk Roads", "Peter Frankopan"),
    ("The Pillars of the Earth", "Ken Follett"),
    ("The Phoenix Project", "Gene Kim"),
    ("Ajaya Pason ka Khel", "Anand Neelakantan"),
    ("A History of the World", "Andrew Marr"),
    ("The Journey Home", "Radhanath Swami"),
    ("A Promised Land", "Barack Obama"),
    ("Harappa", "Vineet Bajpai"),
    ("Kitne Pakistan?", "Kamleshwar"),
    ("Yayaati", "Vishnu Sakharam Khandekar"),
    ("The Immortals of Meluha", "Amish Tripathi"),
    ("My Seditious Heart", "Arundhati Roy"),
    ("1Q84", "Haruki Murakami"),
]


class Command(BaseCommand):
    help = "Bulk add manga, TV shows, and books with performance tracking."

    def add_arguments(self, parser):
        parser.add_argument(
            "--category",
            type=str,
            choices=["manga", "tv", "books"],
            help="Add specific category only",
        )
        parser.add_argument("--validate-only", action="store_true")

    def handle(self, *args, **options):
        if options["validate_only"]:
            self.validate_all()
            return

        category = options.get("category")

        if category in (None, "manga"):
            self.add_titles("manga", MANGA_TITLES)
        if category in (None, "tv"):
            self.add_titles("tv", TV_TITLES)
        if category in (None, "books"):
            self.add_titles("books", BOOK_TITLES)

        self.validate_all()

    def add_titles(self, category, titles):
        self.stdout.write(f"\n📚 Adding {len(titles)} {category}...\n")

        src = get_source(category)
        created = 0
        exists = 0
        errors = 0
        misses = []

        start_time = time.time()

        for idx, (title, *rest) in enumerate(titles, 1):
            try:
                cards = src.search(title)
                if not cards:
                    raise LookupError("no search results")

                card = pick_best(cards, title, None)
                if not card:
                    raise LookupError("no match")

                d = src.detail(card["id"])
                if not d:
                    raise LookupError("detail fetch failed")

                item, was_created = save_detail_to_collection(category, card["id"], d)

                if was_created:
                    created += 1
                    flag = "✓"
                else:
                    exists += 1
                    flag = "="

                self.stdout.write(f"  {flag} [{idx:2d}] {title}")

            except Exception as e:
                errors += 1
                misses.append((title, str(e)))
                self.stdout.write(self.style.WARNING(f"  ✗ [{idx:2d}] {title} - {e}"))

            time.sleep(0.35)

        elapsed = time.time() - start_time

        self.stdout.write(self.style.SUCCESS(f"\n✅ {category.upper()} Summary:"))
        self.stdout.write(f"   Created: {created}")
        self.stdout.write(f"   Existing: {exists}")
        self.stdout.write(self.style.WARNING(f"   Errors: {errors}"))
        self.stdout.write(f"   Time: {elapsed:.1f}s ({elapsed/len(titles):.2f}s per title)")

        if misses:
            self.stdout.write(self.style.WARNING(f"\n   Failed ({len(misses)}):"))
            for title, err in misses[:5]:
                self.stdout.write(f"     - {title}: {err}")

    def validate_all(self):
        from django.db.models import Count

        self.stdout.write("\n" + "=" * 70)
        self.stdout.write(self.style.SUCCESS("📊 Collection Validation"))
        self.stdout.write("=" * 70)

        categories = {"manga": "Manga", "tv": "TV Shows", "books": "Books"}
        total_all = 0

        for cat_key, cat_label in categories.items():
            items = Item.objects.filter(category=cat_key)
            count = items.count()
            total_all += count

            with_cover = items.exclude(cover_url="").count()
            with_summary = items.exclude(summary="").count()

            self.stdout.write(f"\n📖 {cat_label}:")
            self.stdout.write(f"   Total: {count}")
            self.stdout.write(
                f"   Covers: {with_cover}/{count} ({with_cover*100//max(count,1)}%)"
            )
            self.stdout.write(
                f"   Summaries: {with_summary}/{count} ({with_summary*100//max(count,1)}%)"
            )

        self.stdout.write(f"\n🎯 Grand Total: {total_all} items across all categories")
        self.stdout.write("=" * 70 + "\n")
