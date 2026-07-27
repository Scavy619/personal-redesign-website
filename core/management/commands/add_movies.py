"""Add international cinema masterpieces to the movies collection.

Fetches movie data from Cinemeta/TMDB and handles duplicates automatically.
Validates database after insertion.
"""

import time
from collections import defaultdict

from django.core.management.base import BaseCommand

from core.matching import pick_best
from core.models import Item
from core.saving import save_detail_to_collection
from core.sources import get_source

MOVIES = [
    ("Seven Samurai", 1954), ("Spirited Away", 2001), ("Parasite", 2019),
    ("City of God", 2002), ("Cinema Paradiso", 1988), ("Life Is Beautiful", 1997),
    ("Oldboy", 2003), ("Rashomon", 1950), ("Ikiru", 1952),
    ("The Lives of Others", 2006), ("Pan's Labyrinth", 2006), ("Amélie", 2001),
    ("Crouching Tiger, Hidden Dragon", 2000), ("In the Mood for Love", 2000),
    ("Chungking Express", 1994), ("A Separation", 2011), ("Yojimbo", 1961),
    ("Ran", 1985), ("Princess Mononoke", 1997), ("Grave of the Fireflies", 1988),
    ("The Handmaiden", 2016), ("Memories of Murder", 2003), ("The Hunt", 2012),
    ("Another Round", 2020), ("Let the Right One In", 2008), ("Wild Tales", 2014),
    ("Incendies", 2010), ("The Secret in Their Eyes", 2009), ("Downfall", 2004),
    ("Das Boot", 1981), ("The Seventh Seal", 1957), ("Persona", 1966),
    ("Fanny and Alexander", 1982), ("Autumn Sonata", 1978), ("The 400 Blows", 1959),
    ("La Haine", 1995), ("Breathless", 1960), ("The Umbrellas of Cherbourg", 1964),
    ("Stalker", 1979), ("Solaris", 1972), ("Andrei Rublev", 1966),
    ("Mirror", 1975), ("Come and See", 1985), ("The Cranes Are Flying", 1957),
    ("Infernal Affairs", 2002), ("Hard Boiled", 1992), ("A Better Tomorrow", 1986),
    ("Hero", 2002), ("House of Flying Daggers", 2004), ("Raise the Red Lantern", 1991),
    ("Yi Yi", 2000), ("A Brighter Summer Day", 1991), ("Taipei Story", 1985),
    ("Millennium Mambo", 2001), ("The Assassin", 2015), ("Still Walking", 2008),
    ("Shoplifters", 2018), ("Nobody Knows", 2004), ("Drive My Car", 2021),
    ("Perfect Days", 2023), ("Decision to Leave", 2022), ("Burning", 2018),
    ("Poetry", 2010), ("Oasis", 2002), ("Secret Sunshine", 2007),
    ("Mother", 2009), ("The Host", 2006), ("Joint Security Area", 2000),
    ("Spring, Summer, Fall, Winter... and Spring", 2003), ("3-Iron", 2004),
    ("A Tale of Two Sisters", 2003), ("I Saw the Devil", 2010), ("The Chaser", 2008),
    ("The Wailing", 2016), ("The Raid", 2011), ("The Raid 2", 2014),
    ("Elite Squad", 2007), ("Elite Squad: The Enemy Within", 2010), ("Central Station", 1998),
    ("Black Orpheus", 1959), ("The Official Story", 1985), ("Nine Queens", 2000),
    ("Talk to Her", 2002), ("All About My Mother", 1999), ("Volver", 2006),
    ("Pain and Glory", 2019), ("The Skin I Live In", 2011), ("The Orphanage", 2007),
    ("REC", 2007), ("Open Your Eyes", 1997), ("The Intouchables", 2011),
    ("Blue Is the Warmest Colour", 2013), ("Portrait of a Lady on Fire", 2019),
    ("Caché", 2005), ("The Piano Teacher", 2001), ("Funny Games", 1997),
    ("The White Ribbon", 2009), ("Ida", 2013), ("Cold War", 2018),
    ("The Promised Land", 1975), ("The Great Beauty", 2013), ("Il Divo", 2008),
    ("Bicycle Thieves", 1948), ("Umberto D.", 1952), ("La Dolce Vita", 1960),
    ("8½", 1963), ("Amarcord", 1973), ("Nights of Cabiria", 1957),
    ("Rocco and His Brothers", 1960), ("The Leopard", 1963), ("Investigation of a Citizen Above Suspicion", 1970),
    ("The Conformist", 1970), ("Last Tango in Paris", 1972), ("Nostalgia", 1983),
    ("Red Desert", 1964), ("L'Avventura", 1960), ("Blow-Up", 1966),
    ("The Best of Youth", 2003), ("Gomorrah", 2008), ("Dogman", 2018),
    ("Force Majeure", 2014), ("The Square", 2017), ("Triangle of Sadness", 2022),
    ("Flee", 2021), ("The Celebration (Festen)", 1998), ("After the Wedding", 2006),
    ("In a Better World", 2010), ("Pelle the Conqueror", 1987), ("Babette's Feast", 1987),
    ("Ordet", 1955), ("The Passion of Joan of Arc", 1928), ("Army of Shadows", 1969),
    ("Le Samouraï", 1967), ("Le Cercle Rouge", 1970), ("Bob le Flambeur", 1956),
    ("Rififi", 1955), ("The Earrings of Madame de...", 1953), ("Children of Paradise", 1945),
    ("Army of Crime", 2009), ("Tell No One", 2006), ("The Diving Bell and the Butterfly", 2007),
    ("Rust and Bone", 2012), ("A Prophet", 2009), ("Dheepan", 2015),
    ("Emilia Pérez", 2024), ("Delicatessen", 1991), ("The City of Lost Children", 1995),
    ("La Vie en Rose", 2007), ("Cléo from 5 to 7", 1962), ("Vagabond", 1985),
    ("The Vanishing", 1988), ("Character", 1997), ("Soldier of Orange", 1977),
    ("Black Book", 2006), ("Borgman", 2013), ("Man Bites Dog", 1992),
    ("Bullhead", 2011), ("Close", 2022), ("The Broken Circle Breakdown", 2012),
    ("The Brand New Testament", 2015), ("Son of Saul", 2015), ("Mephisto", 1981),
    ("On Body and Soul", 2017), ("Closely Watched Trains", 1966), ("Kolya", 1996),
    ("The Shop on Main Street", 1965), ("Marketa Lazarová", 1967), ("Firemen's Ball", 1967),
    ("Underground", 1995), ("Time of the Gypsies", 1988), ("Black Cat, White Cat", 1998),
    ("No Man's Land", 2001), ("Quo Vadis, Aida?", 2020), ("4 Months, 3 Weeks and 2 Days", 2007),
    ("Graduation", 2016), ("Beyond the Hills", 2012), ("Police, Adjective", 2009),
    ("The Death of Mr. Lazarescu", 2005), ("Toni Erdmann", 2016), ("Wings of Desire", 1987),
    ("Paris, Texas", 1984), ("Alice in the Cities", 1974), ("Aguirre, the Wrath of God", 1972),
    ("Fitzcarraldo", 1982), ("Nosferatu the Vampyre", 1979), ("Stroszek", 1977),
    ("The Enigma of Kaspar Hauser", 1974), ("Europa Europa", 1990), ("Kanal", 1957),
    ("Ashes and Diamonds", 1958), ("Dekalog", 1989), ("Three Colours: Blue", 1993),
    ("Three Colours: White", 1994), ("Three Colours: Red", 1994), ("The Double Life of Véronique", 1991),
    ("Blind Chance", 1987),
]


class Command(BaseCommand):
    help = "Add 200 international cinema masterpieces to the movies collection."

    def add_arguments(self, parser):
        parser.add_argument(
            "--validate-only",
            action="store_true",
            help="Only validate the database without adding movies",
        )
        parser.add_argument(
            "--skip-duplicates",
            action="store_true",
            help="List existing duplicates without removing them",
        )

    def handle(self, *args, **options):
        if options["validate_only"]:
            self.validate_db()
            return

        self.stdout.write(self.style.SUCCESS(f"\n🎬 Adding {len(MOVIES)} movies..."))
        self.stdout.write(f"   Using source: Cinemeta (IMDb)\n")

        src = get_source("movies")
        created_count = 0
        duplicate_count = 0
        error_count = 0
        misses = []

        for idx, (title, year) in enumerate(MOVIES, 1):
            try:
                # Search for the movie
                cards = src.search(title)
                if not cards:
                    raise LookupError("no search results")

                # Pick the best match
                card = pick_best(cards, title, year)
                if not card:
                    raise LookupError("no matching results")

                # Get full details
                d = src.detail(card["id"])
                if not d:
                    raise LookupError("detail fetch failed")

                # Save to collection
                item, created = save_detail_to_collection("movies", card["id"], d)

                if created:
                    created_count += 1
                    flag = "✓"
                    status = "Added"
                else:
                    duplicate_count += 1
                    flag = "="
                    status = "Exists"

                self.stdout.write(
                    f"  {flag} [{idx:3d}] {title} ({year}) → {d['title']}"
                )

            except Exception as e:
                error_count += 1
                misses.append((title, year, str(e)))
                self.stdout.write(
                    self.style.WARNING(f"  ✗ [{idx:3d}] {title} ({year}) - {e}")
                )

            # Rate limiting to be nice to public APIs
            time.sleep(0.5)

        # Print summary
        self.stdout.write("\n" + "=" * 70)
        self.stdout.write(self.style.SUCCESS(f"Created: {created_count}"))
        self.stdout.write(f"Existing: {duplicate_count}")
        self.stdout.write(self.style.WARNING(f"Errors:   {error_count}"))
        self.stdout.write("=" * 70)

        if misses:
            self.stdout.write(self.style.WARNING(f"\n⚠️  {len(misses)} Failed to add:"))
            for title, year, err in misses:
                self.stdout.write(f"   - {title} ({year}): {err}")

        # Validate database
        self.validate_db()

    def validate_db(self):
        """Check database integrity and report statistics."""
        self.stdout.write("\n" + "=" * 70)
        self.stdout.write(self.style.SUCCESS("📊 Database Validation"))
        self.stdout.write("=" * 70)

        movies = Item.objects.filter(category="movies")
        total_count = movies.count()

        # Check for duplicates by title
        from django.db.models import Count

        title_counts = (
            movies.values("title")
            .annotate(count=Count("id"))
            .filter(count__gt=1)
            .order_by("-count")
        )

        # Check for empty or missing fields
        missing_cover = movies.filter(cover_url="").count()
        missing_summary = movies.filter(summary="").count()

        # Statistics
        sources = movies.values("external_source").annotate(count=Count("id"))

        self.stdout.write(f"\n✓ Total movies: {total_count}")
        self.stdout.write(f"  - Missing cover_url: {missing_cover}")
        self.stdout.write(f"  - Missing summary: {missing_summary}")

        self.stdout.write(f"\n  Sources:")
        for source in sources:
            self.stdout.write(
                f"    • {source['external_source']}: {source['count']}"
            )

        if title_counts:
            self.stdout.write(
                self.style.WARNING(f"\n⚠️  {len(title_counts)} Titles with duplicates:")
            )
            for item in title_counts:
                dups = movies.filter(title=item["title"]).values_list(
                    "id", "external_id", "created_at"
                )
                self.stdout.write(f"   • {item['title']} ({item['count']} copies)")
                for pid, ext_id, created in dups:
                    self.stdout.write(f"      - ID: {pid}, ExtID: {ext_id}, {created}")
        else:
            self.stdout.write(self.style.SUCCESS("\n✓ No duplicate titles found"))

        self.stdout.write("=" * 70 + "\n")
