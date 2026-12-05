from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


# One retrievable passage: a "## " section of a knowledge-base article.
# `source` is the article's filename (used for citations); `title` and
# `section` are its headings, so answers can say where a passage came from.
@dataclass(frozen=True)
class DocChunk:
    source: str
    text: str
    title: str = ""
    section: str = ""


def split_sections(source: str, text: str) -> list[DocChunk]:
    """Split one markdown article into its "## " sections.

    Each chunk's text starts with the article and section headings so TF-IDF
    still matches on them. "### " subsections stay inside their section, and
    an article with no "## " headings stays one chunk.
    """
    lines = text.splitlines()
    title = lines[0].lstrip("#").strip() if lines and lines[0].startswith("# ") else source
    chunks: list[DocChunk] = []
    heading = ""
    body: list[str] = []

    def flush() -> None:
        content = "\n".join(line for line in body if line.strip() != "---").strip()
        if content:
            label = f"{title}\n{heading}" if heading else title
            chunks.append(DocChunk(source=source, text=f"{label}\n\n{content}", title=title, section=heading))

    for line in lines[1:] if title != source else lines:
        if line.startswith("## "):
            flush()
            heading, body = line[3:].strip(), []
        else:
            body.append(line)
    flush()
    return chunks


# Load every markdown article in the KB directory, split into sections
def load_kb(kb_dir: str = "kb") -> list[DocChunk]:
    chunks: list[DocChunk] = []
    # Sorted for a stable chunk order (and so stable tie-breaking in search)
    for p in sorted(Path(kb_dir).glob("*.md")):
        text = p.read_text(encoding="utf-8").strip()
        if text:
            chunks.extend(split_sections(p.name, text))
    return chunks


# Simple TF-IDF based retriever used for lightweight RAG
class TfidfRetriever:
    def __init__(self, chunks: list[DocChunk]):
        # Store original document chunks for later lookup
        self.chunks = chunks
        # Convert text into TF-IDF vectors (limit features for speed)
        self.vectorizer = TfidfVectorizer(stop_words="english", max_features=8000)
        # Precompute document-term matrix for cosine similarity search
        self.matrix = self.vectorizer.fit_transform([c.text for c in chunks])

    # Return top-k most similar KB chunks for a given query string
    def query(self, q: str, k: int = 4) -> list[tuple[DocChunk, float]]:
        # Guard against empty or whitespace-only queries
        if not q.strip():
            return []
        # Vectorize the user query using the same TF-IDF model
        qv = self.vectorizer.transform([q])
        # Compute cosine similarity between query and all KB docs
        sims = cosine_similarity(qv, self.matrix).flatten()
        # Get indices of top-k highest similarity scores
        idxs = sims.argsort()[::-1][:k]
        # Return matching DocChunk objects along with similarity score
        return [(self.chunks[i], float(sims[i])) for i in idxs]
