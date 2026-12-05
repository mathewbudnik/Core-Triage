from __future__ import annotations

from .triage import Intake


# Convert structured Intake data into a single text query for KB retrieval
def build_query(i: Intake) -> str:
    # Include all key intake fields so retrieval captures full context
    parts = [
        f"region: {i.region}",
        f"onset: {i.onset}",
        f"pain_type: {i.pain_type}",
        f"severity: {i.severity}/10",
        f"swelling: {i.swelling}",
        f"bruising: {i.bruising}",
        f"numbness: {i.numbness}",
        f"weakness: {i.weakness}",
        f"instability: {i.instability}",
        f"mechanism: {i.mechanism}",
        f"notes: {i.free_text}",
    ]
    # Join fields into one searchable string for TF-IDF matching
    return " | ".join(parts)


# Format retrieved DocChunk results into readable citation strings for the UI
def format_citations(results: list[tuple[object, float]]) -> list[str]:
    # Each result contains a document chunk and its similarity score
    # One citation per article: results are sections, several of which can
    # come from the same file. Results arrive best-first, so keep the first.
    cites: list[str] = []
    seen: set[str] = set()
    for chunk, score in results:
        if chunk.source in seen:
            continue
        seen.add(chunk.source)
        cites.append(f"{chunk.source} (relevance {score:.2f})")
    # Return list of citation strings (filename + relevance)
    return cites


# Chat answer built straight from retrieved passages, for when no language
# model is configured or the provider fails. Quotes the best sections with
# their article and section names so the reader can tell where each is from.
def passages_answer(results: list[tuple[object, float]], max_passages: int = 3, max_chars: int = 900) -> str:
    useful = [(chunk, score) for chunk, score in results if score > 0][:max_passages]
    if not useful:
        return (
            "I couldn't find anything in the guide on that. Try naming the body part "
            "and what you were doing, for example \"sore finger after crimping\"."
        )
    parts = ["Here is what the guide says on this:"]
    for chunk, _ in useful:
        heading = f"{chunk.title}: {chunk.section}" if chunk.section else chunk.title
        body = chunk.text.split("\n\n", 1)[-1].strip()
        if len(body) > max_chars:
            body = body[:max_chars].rsplit(" ", 1)[0] + "..."
        parts.append(f"**{heading}**\n\n{body}")
    return "\n\n".join(parts)
