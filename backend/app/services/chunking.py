import re

_PARAGRAPH_SPLIT_RE = re.compile(r"\n\s*\n+")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")


def _split_into_units(text: str, max_words: int) -> list[str]:
    """Split text into paragraph/sentence units, falling back to word slices for huge sentences."""
    units: list[str] = []
    for paragraph in _PARAGRAPH_SPLIT_RE.split(text):
        para = paragraph.strip()
        if not para:
            continue
        if len(para.split()) <= max_words:
            units.append(para)
            continue

        for sentence in _SENTENCE_SPLIT_RE.split(para):
            sent = sentence.strip()
            if not sent:
                continue
            words = sent.split()
            if len(words) <= max_words:
                units.append(sent)
            else:
                for start in range(0, len(words), max_words):
                    units.append(" ".join(words[start : start + max_words]))
    return units


def chunk_text(
    text: str,
    *,
    max_words: int = 500,
    overlap_words: int = 50,
) -> list[str]:
    """Split long text into overlapping chunks preferring paragraph/sentence boundaries."""
    if max_words <= 0:
        raise ValueError("max_words must be positive")
    if overlap_words < 0 or overlap_words >= max_words:
        raise ValueError("overlap_words must be >= 0 and < max_words")

    cleaned = text.strip()
    if not cleaned:
        return []

    if len(cleaned.split()) <= max_words:
        return [cleaned]

    units = _split_into_units(cleaned, max_words)
    chunks: list[str] = []
    current_units: list[str] = []
    current_words = 0

    for unit in units:
        unit_words = len(unit.split())
        if current_units and current_words + unit_words > max_words:
            chunks.append("\n\n".join(current_units))

            if overlap_words > 0:
                overlap_slice: list[str] = []
                overlap_count = 0
                for prev in reversed(current_units):
                    prev_words = len(prev.split())
                    if overlap_count + prev_words > overlap_words and overlap_slice:
                        break
                    overlap_slice.append(prev)
                    overlap_count += prev_words
                    if overlap_count >= overlap_words:
                        break
                overlap_slice.reverse()

                # Ensure adding the next unit still fits within max_words; otherwise trim overlap.
                while overlap_slice and overlap_count + unit_words > max_words:
                    removed = overlap_slice.pop(0)
                    overlap_count -= len(removed.split())

                current_units = overlap_slice
                current_words = overlap_count
            else:
                current_units = []
                current_words = 0

        current_units.append(unit)
        current_words += unit_words

    if current_units:
        chunks.append("\n\n".join(current_units))

    return chunks
