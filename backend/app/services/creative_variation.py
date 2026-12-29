"""Private, per-job creative diversity without additional model calls."""

import hashlib
import secrets

_COMPOSITIONS = (
    "one clear visual focal point with intentional negative space",
    "a layered composition with a clear foreground and background",
    "a balanced editorial arrangement with carefully spaced elements",
    "an asymmetric layout with deliberate visual rhythm",
    "a close detail-led composition if the subject benefits from it",
    "a wider environmental composition when the brief permits it",
    "a strong central composition with a clean hierarchy",
    "a distinctive framing treatment appropriate for the medium",
)
_TREATMENTS = (
    "subtle contrast and restrained visual details",
    "a refined interplay of texture and tonal contrast",
    "clear silhouette and natural depth",
    "a crisp, uncluttered visual hierarchy",
    "rich detail in the main subject, restrained background",
    "a coherent palette and deliberate emphasis",
    "soft tonal transitions and precise edges where suitable",
    "a fresh arrangement of supporting elements",
)


def fresh_seed() -> int:
    return secrets.randbits(32)


def creative_variation(account_id: object, seed: int) -> str:
    """Only return art direction; never expose account identifiers to providers."""
    digest = hashlib.sha256(f"{account_id}:{seed}".encode()).digest()
    return (
        f"Explore {_COMPOSITIONS[digest[0] % len(_COMPOSITIONS)]}; "
        f"use {_TREATMENTS[digest[1] % len(_TREATMENTS)]}. "
        "Apply only where compatible with the original brief and approved brand style."
    )
