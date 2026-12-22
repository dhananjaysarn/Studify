"""Text from an uploaded PDF. Bounded, so a hostile or huge file cannot tie up a worker for long."""
import logging

from pypdf import PdfReader

MAX_PAGES, MAX_CHARS = 100, 200_000
log = logging.getLogger("studify")


def pdf_text(fh) -> str:
    """Return the text ('' for scanned pages). Raises ValueError if the PDF cannot be read."""
    try:
        parts, total = [], 0
        for number, page in enumerate(PdfReader(fh).pages):
            if number >= MAX_PAGES or total >= MAX_CHARS:
                break
            text = page.extract_text() or ""
            parts.append(text)
            total += len(text)
    except Exception as exc:  # noqa: BLE001 - pypdf raises many types on broken or locked files
        log.warning("PDF could not be read: %s", type(exc).__name__)
        raise ValueError("unreadable PDF") from exc
    # PostgreSQL text columns reject NUL characters.
    return "\n".join(parts).replace("\x00", "").strip()[:MAX_CHARS]
