import math
import re
from collections import Counter
from typing import TypedDict

from app.db.models import User

MAX_SOURCE_LENGTH = 20_000
STOP_WORDS = {
    "what", "how", "does", "can", "are", "where", "when", "announce", "show",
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


# Keep expansion conservative because retrieved answers can be published verbatim.
ALIASES = {
    "prices": "price", "pricing": "price", "cost": "price", "costs": "price",
    "delivery": "shipping", "ship": "shipping", "ships": "shipping",
    "returns": "return", "discounts": "discount", "offers": "offer",
    "jobs": "hiring", "recruitment": "hiring", "vacancies": "hiring",
    "deepavali": "diwali",
}


def normalized_terms(text: str) -> set[str]:
    return {ALIASES.get(term, term) for term in search_terms(text)}


def faq_passages(document: str):
    """Keep adjacent Q/A pairs separate, including when pasted without blank lines."""
    question = ""
    for line in document.splitlines():
        line = line.strip().removeprefix("- ").strip()
        if re.match(r"^Q(?:uestion)?:", line, re.I):
            question = line
            continue
        answer = re.match(r"^A(?:nswer)?:\s*(.*)", line, re.I)
        fact = answer[1].strip() if answer else line
        if 0 < len(fact) <= 600 and not fact.endswith("?"):
            yield (question + " " + fact if answer else fact), fact
        question = ""


def relevant_facts(document: str, terms: set[str]) -> list[str]:
    passages = [(normalized_terms(text), fact) for text, fact in faq_passages(document)]
    frequency = Counter(term for words, _ in passages for term in words)
    # Binary term frequency avoids rewarding repetition in short FAQ answers.
    weights = {term: math.log1p(len(passages) / frequency[term])
               for term in terms if frequency[term]}
    matches = [(words & terms, fact) for words, fact in passages if words & terms]
    matches.sort(key=lambda row: sum(weights[t] for t in sorted(row[0])), reverse=True)
    if not matches:
        return []
    # Suppress weaker hits such as another product matching only "price".
    best = matches[0][0]
    return list(dict.fromkeys(fact for overlap, fact in matches if overlap == best))[:2]


def retrieve_brand_context(user: User | None, brief: str) -> BrandContext | None:
    """Retrieve only from the current account's approved documents."""
    if user is None or not (user.brand_guide or user.product_faq):
        return None

    guide = user.brand_guide or ""
    fields = {
        key.lower(): value.strip()[:240]
        for key, value in re.findall(r"^[ \t]*(Tone|Visual|Hashtags):[ \t]*(.+)$", guide, re.I | re.M)
    }
    terms = normalized_terms(brief)
    facts = relevant_facts(user.product_faq or "", terms) if terms else []
    # The most specific matching topic wins. Preserve guide order for ties.
    prompts = []
    for line in guide.splitlines():
        match = re.fullmatch(r"Prompt\[([^\]]{1,100})\]:\s*(.+)", line.strip(), re.I)
        if match:
            topic = normalized_terms(match[1])
            if topic and topic <= terms:
                prompts.append((len(topic), match[2][:400]))
    visual = fields.get("visual", "")
    if prompts:
        direction = max(prompts, key=lambda item: item[0])[1]
        visual = ". ".join(filter(None, [visual, direction]))

    tags = re.findall(r"#[^\W#]+", fields.get("hashtags", ""))[:5]
    sources = []
    if fields.get("tone") or visual or tags:
        sources.append("Brand guide")
    if facts:
        sources.append("Product FAQ")
    if not sources:
        return None
    return {
        "facts": facts,
        "tone": fields.get("tone", ""),
        "visual": visual,
        "tags": tags,
        "sources": sources,
    }
