import re
from collections import Counter
from typing import TypedDict

from app.db.models import User

MAX_SOURCE_LENGTH = 20_000
STOP_WORDS = {
    "about", "and", "announcement", "create", "for", "from", "make", "our",
    "post", "please", "social", "the", "this", "with", "write", "your",
}


class BrandContext(TypedDict):
    facts: list[str]
    tone: str
    visual: str
    tags: list[str]
    sources: list[str]


def search_terms(text: str) -> set[str]:
    return {
        word for word in re.findall(r"[^\W_]{3,}", text.casefold())
        if word not in STOP_WORDS
    }


def retrieve_brand_context(user: User | None, brief: str) -> BrandContext | None:
    """Rank relevant FAQ passages and retrieve the brand guide's reusable fields."""
    if user is None or not (user.brand_guide or user.product_faq):
        return None

    guide = user.brand_guide or ""
    fields = {
        key.lower(): value.strip()[:240]
        for key, value in re.findall(r"^\s*(Tone|Visual|Hashtags):[ \t]*(.+)$", guide, re.I | re.M)
    }
    terms = search_terms(brief)
    matches: list[tuple[set[str], str]] = []
    for passage in re.split(r"\n\s*\n", user.product_faq or ""):
        answers = re.findall(r"^A(?:nswer)?:[ \t]*(.+)$", passage, re.I | re.M)
        passages = [(passage, " ".join(answers))] if answers else [
            (line, line.strip().removeprefix("- ")) for line in passage.splitlines()
        ]
        for query_text, fact in passages:
            overlap = search_terms(query_text) & terms
            if overlap and 0 < len(fact) <= 600 and not fact.endswith("?"):
                matches.append((overlap, fact))

    frequency = Counter(term for overlap, _ in matches for term in overlap)
    matches.sort(key=lambda match: sum(1 / frequency[term] for term in match[0]), reverse=True)
    facts = list(dict.fromkeys(fact for _, fact in matches))[:2]
    tags = re.findall(r"#[^\W#]+", fields.get("hashtags", ""))[:5]
    sources = []
    if fields.get("tone") or fields.get("visual") or tags:
        sources.append("Brand guide")
    if facts:
        sources.append("Product FAQ")
    return {
        "facts": facts,
        "tone": fields.get("tone", ""),
        "visual": fields.get("visual", ""),
        "tags": tags,
        "sources": sources,
    }
