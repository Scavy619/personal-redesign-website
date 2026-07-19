"""Title matching helpers, shared by populate_watched and the quick-add API."""

import re


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def year_of_card(card):
    m = re.search(r"(19|20)\d\d", str(card.get("subtitle") or ""))
    return int(m.group(0)) if m else None


def pick_best(cards, title, year, strict=False):
    """Best match: exact normalized title first, then year proximity, then rank.

    strict=True returns None instead of guessing when no card's title relates
    to the query — right for user-facing adds; the loose fallback suits
    curated import lists where the source's top hit is usually correct.
    """
    want = norm(title)
    scored = []
    for rank, c in enumerate(cards):
        got = norm(c.get("title"))
        title_score = 0 if got == want else (1 if want in got or got in want else 2)
        cy = year_of_card(c)
        year_score = 0 if (year and cy == year) else (1 if not year or not cy else 2)
        scored.append((title_score, year_score, rank, c))
    scored.sort(key=lambda t: t[:3])
    best = scored[0] if scored else None
    if best and best[0] < 2:
        return best[3]
    if strict:
        return None
    return cards[0] if cards else None


def parse_title_line(line):
    """Parse one pasted list line into (title, year | None).

    Handles list numbering and trailing years:
      "12. Inception (2010)" -> ("Inception", 2010)
      "3) The Wire 2002"     -> ("The Wire", 2002)
      "Dune"                 -> ("Dune", None)
    """
    s = line.strip()
    s = re.sub(r"^\s*\d{1,3}[.)\-:]\s*", "", s)  # leading "1." / "12)" / "3 -"
    year = None
    m = re.search(r"[([]\s*((?:19|20)\d\d)\s*[)\]]\s*$", s)
    if m:
        year = int(m.group(1))
        s = s[: m.start()].strip()
    else:
        m = re.search(r"\s((?:19|20)\d\d)\s*$", s)
        if m:
            year = int(m.group(1))
            s = s[: m.start()].strip()
    s = s.rstrip(" -–·|,")
    return s, year
