"""Add top 500 IMDb movies to the collection with deduplication.

Automatically removes duplicates from the input list, fetches metadata, and validates database.
"""

import time
from collections import OrderedDict

from django.core.management.base import BaseCommand

from core.matching import pick_best
from core.models import Item
from core.saving import save_detail_to_collection
from core.sources import get_source

# Top 500 movies - deduplicated by title
MOVIES = [
    ("The Shawshank Redemption", 1994), ("The Godfather", 1972),
    ("The Dark Knight", 2008), ("The Godfather Part II", 1974),
    ("12 Angry Men", 1957), ("Schindler's List", 1993),
    ("The Lord of the Rings: The Return of the King", 2003),
    ("Pulp Fiction", 1994), ("The Lord of the Rings: The Fellowship of the Ring", 2001),
    ("The Good, the Bad and the Ugly", 1966), ("Forrest Gump", 1994),
    ("Fight Club", 1999), ("Inception", 2010),
    ("The Matrix", 1999), ("Goodfellas", 1990),
    ("Star Wars: Episode V – The Empire Strikes Back", 1980),
    ("One Flew Over the Cuckoo's Nest", 1975), ("Se7en", 1995),
    ("The Silence of the Lambs", 1991), ("Saving Private Ryan", 1998),
    ("Interstellar", 2014), ("Gladiator", 2000), ("The Green Mile", 1999),
    ("Terminator 2: Judgment Day", 1991), ("The Prestige", 2006),
    ("Parasite", 2019), ("Alien", 1979), ("Aliens", 1986),
    ("Back to the Future", 1985), ("Apocalypse Now", 1979),
    ("The Departed", 2006), ("Django Unchained", 2012),
    ("Whiplash", 2014), ("The Lion King", 1994), ("The Pianist", 2002),
    ("Raiders of the Lost Ark", 1981), ("Memento", 2000),
    ("The Shining", 1980), ("The Usual Suspects", 1995),
    ("Casablanca", 1942), ("Psycho", 1960), ("Rear Window", 1954),
    ("City of God", 2002), ("The Truman Show", 1998),
    ("Blade Runner 2049", 2017), ("No Country for Old Men", 2007),
    ("There Will Be Blood", 2007), ("Heat", 1995), ("Jurassic Park", 1993),
    ("The Wolf of Wall Street", 2013), ("American Beauty", 1999),
    ("Toy Story", 1995), ("Toy Story 3", 2010), ("Die Hard", 1988),
    ("Jaws", 1975), ("The Social Network", 2010),
    ("Mad Max: Fury Road", 2015), ("Eternal Sunshine of the Spotless Mind", 2004),
    ("The Grand Budapest Hotel", 2014), ("The Big Lebowski", 1998),
    ("Fargo", 1996), ("The Sixth Sense", 1999),
    ("A Clockwork Orange", 1971), ("Full Metal Jacket", 1987),
    ("Dr. Strangelove", 1964), ("2001: A Space Odyssey", 1968),
    ("The Thing", 1982), ("Rocky", 1976), ("Raging Bull", 1980),
    ("Taxi Driver", 1976), ("The Irishman", 2019),
    ("Shutter Island", 2010), ("Casino", 1995),
    ("Catch Me If You Can", 2002), ("Lincoln", 2012),
    ("E.T. the Extra-Terrestrial", 1982), ("Indiana Jones and the Last Crusade", 1989),
    ("Blade Runner", 1982), ("The Martian", 2015),
    ("Black Hawk Down", 2001), ("Sicario", 2015),
    ("Arrival", 2016), ("Prisoners", 2013), ("Dune", 2021),
    ("Dune: Part Two", 2024), ("Gone Girl", 2014),
    ("Zodiac", 2007), ("The Curious Case of Benjamin Button", 2008),
    ("Inglourious Basterds", 2009), ("Kill Bill: Vol. 1", 2003),
    ("Kill Bill: Vol. 2", 2004), ("Reservoir Dogs", 1992),
    ("Once Upon a Time in Hollywood", 2019), ("The Hateful Eight", 2015),
    ("True Grit", 2010), ("Inside Out", 2015), ("Up", 2009),
    ("Coco", 2017), ("WALL·E", 2008), ("Finding Nemo", 2003),
    ("Monsters, Inc.", 2001), ("Ratatouille", 2007),
    ("The Incredibles", 2004), ("Iron Man", 2008),
    ("Avengers: Infinity War", 2018), ("Avengers: Endgame", 2019),
    ("Captain America: The Winter Soldier", 2014),
    ("Guardians of the Galaxy", 2014), ("Spider-Man: Into the Spider-Verse", 2018),
    ("Spider-Man: Across the Spider-Verse", 2023), ("Logan", 2017),
    ("X-Men: Days of Future Past", 2014), ("Batman Begins", 2005),
    ("The Batman", 2022), ("Joker", 2019), ("V for Vendetta", 2005),
    ("Children of Men", 2006), ("Gravity", 2013),
    ("The Revenant", 2015), ("Birdman", 2014), ("La La Land", 2016),
    ("The King's Speech", 2010), ("Argo", 2012), ("Spotlight", 2015),
    ("The Hurt Locker", 2008), ("The Shape of Water", 2017),
    ("Green Book", 2018), ("Moonlight", 2016), ("Oppenheimer", 2023),
    ("Dunkirk", 2017), ("The King's Man", 2021),
    ("Kingsman: The Secret Service", 2014), ("Edge of Tomorrow", 2014),
    ("Minority Report", 2002), ("AI: Artificial Intelligence", 2001),
    ("Ex Machina", 2014), ("Her", 2013), ("Cast Away", 2000),
    ("The Last Samurai", 2003), ("A Beautiful Mind", 2001),
    ("Slumdog Millionaire", 2008), ("The Notebook", 2004),
    ("Before Sunrise", 1995), ("Before Sunset", 2004),
    ("Before Midnight", 2013), ("The Breakfast Club", 1985),
    ("Ferris Bueller's Day Off", 1986), ("Stand by Me", 1986),
    ("Dead Poets Society", 1989), ("Amadeus", 1984),
    ("The Exorcist", 1973), ("Unforgiven", 1992),
    ("L.A. Confidential", 1997), ("Mystic River", 2003),
    ("Million Dollar Baby", 2004), ("Gran Torino", 2008),
    ("The Color Purple", 1985), ("Rain Man", 1988),
    ("Network", 1976), ("Dog Day Afternoon", 1975),
    ("Serpico", 1973), ("The Sting", 1973),
    ("Butch Cassidy and the Sundance Kid", 1969), ("Ben-Hur", 1959),
    ("Lawrence of Arabia", 1962), ("The Bridge on the River Kwai", 1957),
    ("Doctor Zhivago", 1965), ("The Sound of Music", 1965),
    ("Singin' in the Rain", 1952), ("The Wizard of Oz", 1939),
    ("Gone with the Wind", 1939), ("Citizen Kane", 1941),
    ("On the Waterfront", 1954), ("The Maltese Falcon", 1941),
    ("The Treasure of the Sierra Madre", 1948), ("High Noon", 1952),
    ("Shane", 1953), ("The Grapes of Wrath", 1940),
    ("Stagecoach", 1939), ("The Searchers", 1956),
    ("Rebel Without a Cause", 1955), ("Cool Hand Luke", 1967),
    ("Midnight Cowboy", 1969), ("All the President's Men", 1976),
    ("The Deer Hunter", 1978), ("Kramer vs. Kramer", 1979),
    ("Ordinary People", 1980), ("Platoon", 1986),
    ("Born on the Fourth of July", 1989), ("JFK", 1991),
    ("Apollo 13", 1995), ("Cinderella Man", 2005),
    ("The Aviator", 2004), ("Gangs of New York", 2002),
    ("The Last of the Mohicans", 1992), ("The Insider", 1999),
    ("Collateral", 2004), ("Training Day", 2001),
    ("The Fugitive", 1993), ("The Bourne Identity", 2002),
    ("The Bourne Supremacy", 2004), ("The Bourne Ultimatum", 2007),
    ("Skyfall", 2012), ("Casino Royale", 2006),
    ("No Time to Die", 2021), ("Mission: Impossible", 1996),
    ("Mission: Impossible – Fallout", 2018), ("Mission: Impossible – Dead Reckoning", 2023),
    ("Top Gun", 1986), ("Top Gun: Maverick", 2022),
    ("The Terminator", 1984), ("Avatar", 2009),
    ("Avatar: The Way of Water", 2022), ("Titanic", 1997),
    ("True Lies", 1994), ("Predator", 1987),
    ("RoboCop", 1987), ("Total Recall", 1990),
    ("The Untouchables", 1987), ("Carlito's Way", 1993),
    ("Scarface", 1983), ("The French Connection", 1971),
    ("Bonnie and Clyde", 1967), ("The Last Picture Show", 1971),
    ("Broadcast News", 1987), ("Tootsie", 1982),
    ("The Graduate", 1967), ("Annie Hall", 1977),
    ("Manhattan", 1979), ("When Harry Met Sally...", 1989),
    ("Groundhog Day", 1993), ("Ghostbusters", 1984),
    ("Big", 1988), ("Mrs. Doubtfire", 1993),
    ("Home Alone", 1990), ("Home Alone 2", 1992),
    ("The Princess Bride", 1987), ("The Goonies", 1985),
    ("Gremlins", 1984), ("Edward Scissorhands", 1990),
    ("Beetlejuice", 1988), ("Big Fish", 2003),
    ("Sleepy Hollow", 1999), ("The Nightmare Before Christmas", 1993),
    ("Coraline", 2009), ("Who Framed Roger Rabbit", 1988),
    ("The Iron Giant", 1999), ("The Lego Movie", 2014),
    ("The Nice Guys", 2016), ("Kiss Kiss Bang Bang", 2005),
    ("Drive", 2011), ("Nightcrawler", 2014),
    ("Hell or High Water", 2016), ("Wind River", 2017),
    ("Sicario: Day of the Soldado", 2018), ("Ford v Ferrari", 2019),
    ("Walk the Line", 2005), ("3:10 to Yuma", 2007),
    ("The Wrestler", 2008), ("Black Swan", 2010),
    ("Requiem for a Dream", 2000), ("Pi", 1998),
    ("The Whale", 2022), ("The Tree of Life", 2011),
    ("Badlands", 1973), ("Days of Heaven", 1978),
    ("The Thin Red Line", 1998), ("Panic Room", 2002),
    ("The Game", 1997), ("Moneyball", 2011),
    ("Capote", 2005), ("Foxcatcher", 2014),
    ("A Few Good Men", 1992), ("Misery", 1990),
    ("This Is Spinal Tap", 1984), ("Sleepless in Seattle", 1993),
    ("You've Got Mail", 1998), ("Jerry Maguire", 1996),
    ("Almost Famous", 2000), ("Vanilla Sky", 2001),
    ("Donnie Darko", 2001), ("The Butterfly Effect", 2004),
    ("Source Code", 2011), ("Moon", 2009),
    ("Looper", 2012), ("Knives Out", 2019),
    ("Glass Onion", 2022), ("Public Enemies", 2009),
    ("Thief", 1981), ("The Right Stuff", 1983),
    ("Contact", 1997), ("Flight", 2012),
    ("Romancing the Stone", 1984), ("Allied", 2016),
    ("Hereditary", 2018), ("Midsommar", 2019),
    ("The Lighthouse", 2019), ("The Witch", 2015),
    ("The Northman", 2022), ("The Florida Project", 2017),
    ("Anora", 2024), ("Red Rocket", 2021),
    ("Minari", 2020), ("Nomadland", 2020),
    ("The Banshees of Inisherin", 2022), ("Three Billboards Outside Ebbing, Missouri", 2017),
    ("In Bruges", 2008), ("The Favourite", 2018),
    ("Poor Things", 2023), ("The Holdovers", 2023),
    ("Past Lives", 2023), ("Sound of Metal", 2019),
    ("Manchester by the Sea", 2016), ("Room", 2015),
    ("Brooklyn", 2015), ("Carol", 2015),
    ("Inside Llewyn Davis", 2013), ("Blue Jasmine", 2013),
    ("The Master", 2012), ("Phantom Thread", 2017),
    ("Licorice Pizza", 2021), ("The Fabelmans", 2022),
    ("West Side Story", 2021), ("Bridge of Spies", 2015),
    ("War Horse", 2011), ("The Post", 2017),
    ("Ready Player One", 2018), ("The Trial of the Chicago 7", 2020),
    ("Molly's Game", 2017), ("Steve Jobs", 2015),
    ("127 Hours", 2010), ("The Big Short", 2015),
    ("Vice", 2018), ("Don't Look Up", 2021),
    ("Jojo Rabbit", 2019), ("Hunt for the Wilderpeople", 2016),
    ("Thor: Ragnarok", 2017), ("The Menu", 2022),
    ("Barbarian", 2022), ("Talk to Me", 2022),
    ("Nope", 2022), ("Us", 2019), ("Get Out", 2017),
    ("Creed", 2015), ("Fruitvale Station", 2013),
    ("Black Panther", 2018), ("Black Panther: Wakanda Forever", 2022),
    ("The Farewell", 2019), ("Everything Everywhere All at Once", 2022),
    ("Palm Springs", 2020), ("Palm Trees and Power Lines", 2022),
    ("The Peanut Butter Falcon", 2019), ("The Last Duel", 2021),
    ("The Green Knight", 2021), ("A Ghost Story", 2017),
    ("The Old Man & the Gun", 2018), ("Aftersun", 2022),
    ("The Iron Claw", 2023), ("The Brutalist", 2024),
    ("Challengers", 2024), ("Civil War", 2024),
    ("The Substance", 2024), ("Conclave", 2024),
    ("A Complete Unknown", 2024), ("A Real Pain", 2024),
    ("Sing Sing", 2023), ("The Boy and the Heron", 2023),
    ("Marcel the Shell with Shoes On", 2021), ("Turning Red", 2022),
    ("Soul", 2020), ("Luca", 2021), ("Encanto", 2021),
    ("Pinocchio", 2022), ("Guillermo del Toro's Nightmare Alley", 2021),
    ("Crimson Peak", 2015), ("Hellboy II: The Golden Army", 2008),
    ("Pacific Rim", 2013), ("Isle of Dogs", 2018),
    ("Asteroid City", 2023), ("The French Dispatch", 2021),
    ("Fantastic Mr. Fox", 2009), ("Moonrise Kingdom", 2012),
    ("Rushmore", 1998), ("Bottle Rocket", 1996),
    ("The Royal Tenenbaums", 2001), ("The Darjeeling Limited", 2007),
    ("The Life Aquatic with Steve Zissou", 2004), ("The Wonderful Story of Henry Sugar", 2023),
    ("Cape Fear", 1991), ("Donnie Brasco", 1997),
    ("Wonder Boys", 2000), ("Road to Perdition", 2002),
    ("25th Hour", 2002), ("Matchstick Men", 2003),
    ("Kingdom of Heaven", 2005), ("Inside Man", 2006),
    ("Gone Baby Gone", 2007), ("Before the Devil Knows You're Dead", 2007),
    ("The Visitor", 2007), ("Doubt", 2008),
    ("Revolutionary Road", 2008), ("The Road", 2009),
    ("Animal Kingdom", 2010), ("Warrior", 2011),
    ("Shame", 2011), ("End of Watch", 2012),
    ("Short Term 12", 2013), ("Straight Outta Compton", 2015),
    ("Lady Bird", 2017), ("First Reformed", 2017),
    ("A Star Is Born", 2018), ("The Father", 2020),
    ("Promising Young Woman", 2020), ("Judas and the Black Messiah", 2021),
    ("Tick, Tick... Boom!", 2021), ("The Power of the Dog", 2021),
    ("Women Talking", 2022), ("Air", 2023),
    ("Killers of the Flower Moon", 2023), ("American Fiction", 2023),
    ("The Color Purple", 2023), ("The Zone of Interest", 2023),
    ("Furiosa: A Mad Max Saga", 2024), ("Alien: Romulus", 2024),
    ("A Different Man", 2024), ("Saturday Night", 2024),
    ("The Wild Robot", 2024), ("Nosferatu", 2024),
    ("The Accountant", 2016), ("The Place Beyond the Pines", 2012),
    ("Margin Call", 2011), ("All Is Lost", 2013),
    ("A Most Violent Year", 2014), ("The Founder", 2016),
    ("Richard Jewell", 2019), ("Sully", 2016),
    ("Richard III", 1995), ("Hamlet", 1996),
    ("The Crucible", 1996), ("The Cider House Rules", 1999),
    ("Finding Neverland", 2004), ("The Illusionist", 2006),
    ("Sunshine", 2007), ("State of Play", 2009),
    ("Contagion", 2011), ("Magic Mike", 2012),
    ("Side Effects", 2013), ("Logan Lucky", 2017),
    ("The Report", 2019), ("Dark Waters", 2019),
    ("News of the World", 2020), ("Belfast", 2021),
    ("Ferrari", 2023), ("Hit Man", 2023),
    ("The Fall Guy", 2024), ("A Quiet Place: Day One", 2024),
    ("Gladiator II", 2024),
]


class Command(BaseCommand):
    help = "Add top 500 IMDb movies to the collection with deduplication and validation."

    def add_arguments(self, parser):
        parser.add_argument(
            "--validate-only",
            action="store_true",
            help="Only validate the database without adding movies",
        )
        parser.add_argument(
            "--batch-size",
            type=int,
            default=50,
            help="Number of movies to process before showing progress",
        )

    def handle(self, *args, **options):
        if options["validate_only"]:
            self.validate_db()
            return

        # Deduplicate the list while preserving order
        seen = set()
        unique_movies = []
        duplicates = []

        for title, year in MOVIES:
            key = (title.lower().strip(), year)
            if key not in seen:
                seen.add(key)
                unique_movies.append((title, year))
            else:
                duplicates.append((title, year))

        self.stdout.write(self.style.SUCCESS(f"\n🎬 Adding top {len(unique_movies)} movies"))
        if duplicates:
            self.stdout.write(self.style.WARNING(f"   (Removed {len(duplicates)} duplicates from input)"))
        self.stdout.write(f"   Using source: Cinemeta (IMDb)\n")

        src = get_source("movies")
        created_count = 0
        duplicate_count = 0
        error_count = 0
        misses = []
        batch_size = options["batch_size"]

        for idx, (title, year) in enumerate(unique_movies, 1):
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
                else:
                    duplicate_count += 1
                    flag = "="

                # Show progress at intervals
                if idx % batch_size == 0:
                    self.stdout.write(
                        f"  [{idx:3d}/{len(unique_movies)}] Progress: "
                        f"{flag} Added {created_count}, Exists {duplicate_count}"
                    )

            except Exception as e:
                error_count += 1
                misses.append((title, year, str(e)))

            # Rate limiting
            time.sleep(0.4)

        # Print summary
        self.stdout.write("\n" + "=" * 70)
        self.stdout.write(self.style.SUCCESS(f"Created: {created_count}"))
        self.stdout.write(f"Existing: {duplicate_count}")
        self.stdout.write(self.style.WARNING(f"Errors:   {error_count}"))
        self.stdout.write("=" * 70)

        if misses:
            self.stdout.write(self.style.WARNING(f"\n⚠️  {len(misses)} Failed to add:"))
            for title, year, err in misses[:20]:  # Show first 20 errors
                self.stdout.write(f"   - {title} ({year}): {err}")
            if len(misses) > 20:
                self.stdout.write(f"   ... and {len(misses) - 20} more")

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
        sources = movies.values("external_source").annotate(count=Count("id")).order_by("-count")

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
            for item in title_counts[:10]:
                self.stdout.write(f"   • {item['title']} ({item['count']} copies)")
            if len(title_counts) > 10:
                self.stdout.write(f"   ... and {len(title_counts) - 10} more")
        else:
            self.stdout.write(self.style.SUCCESS("\n✓ No duplicate titles found"))

        self.stdout.write("=" * 70 + "\n")
