import argparse
import json
import logging
import os
import re
import sys
import tempfile
import zipfile
from pathlib import Path
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)


def _read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8", errors="ignore")


def _parse_pdf(path: Path) -> Optional[str]:
    try:
        from pypdf import PdfReader
    except Exception:
        return None

    try:
        reader = PdfReader(str(path))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(page for page in pages if page).strip()
        return text or None
    except Exception:
        return None


def _parse_docx(path: Path) -> Optional[str]:
    try:
        from docx import Document
    except Exception:
        try:
            with zipfile.ZipFile(path) as archive:
                xml = archive.read("word/document.xml").decode("utf-8", errors="ignore")
                return re.sub(r"<[^>]+>", " ", xml)
        except Exception:
            return None

    try:
        document = Document(str(path))
        paragraphs = [paragraph.text.strip() for paragraph in document.paragraphs if paragraph.text.strip()]
        return "\n".join(paragraphs).strip() or None
    except Exception:
        return None


def _parse_html(path: Path) -> Optional[str]:
    try:
        html = _read_text(path)
    except Exception:
        return None

    html = re.sub(r"<script.*?</script>", " ", html, flags=re.IGNORECASE | re.DOTALL)
    html = re.sub(r"<style.*?</style>", " ", html, flags=re.IGNORECASE | re.DOTALL)
    html = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", html).strip()
    return text or None


def _extract_party_names(text: str) -> list[str]:
    match = re.search(r"between\s+([^,.\n]+?)\s+and\s+([^,.\n]+?)(?:\.|\n|$)", text, flags=re.IGNORECASE)
    if not match:
        return []

    parties = [match.group(1).strip(), match.group(2).strip()]
    cleaned = []
    for party in parties:
        cleaned_party = re.sub(r"\b(the|parties)\b", "", party, flags=re.IGNORECASE).strip()
        if cleaned_party and cleaned_party not in cleaned:
            cleaned.append(cleaned_party)
    return cleaned


def _extract_effective_date(text: str) -> Optional[str]:
    for pattern in [
        r"effective\s+date\s+(\d{4}-\d{2}-\d{2})",
        r"dated\s+(\d{4}-\d{2}-\d{2})",
        r"\b(\d{4}-\d{2}-\d{2})\b",
    ]:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            return match.group(1)
    return None


def _extract_obligation_hints(text: str) -> list[str]:
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if s.strip()]
    hints = []
    keywords = ["shall", "will", "must", "provide", "comply", "report", "deliver", "pay", "return", "maintain"]
    for sentence in sentences:
        lowered = sentence.lower()
        if any(keyword in lowered for keyword in keywords):
            cleaned = re.sub(r"\s+", " ", sentence).strip()
            if len(cleaned) <= 140 and cleaned not in hints:
                hints.append(cleaned)
        if len(hints) >= 3:
            break
    return hints


def extract_text(path: Path) -> str:
    suffix = path.suffix.lower()

    if suffix in {".txt", ".md", ".csv", ".json"}:
        return _read_text(path)

    if suffix in {".html", ".htm"}:
        return _parse_html(path) or _read_text(path)

    if suffix == ".pdf":
        return _parse_pdf(path) or _read_text(path)

    if suffix == ".docx":
        return _parse_docx(path) or _read_text(path)

    try:
        return _read_text(path)
    except Exception:
        return ""


def parse_document(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """
    Extracts text from uploaded documents using lightweight Python parsers.
    """
    try:
        suffix = Path(filename).suffix.lower()
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix or ".bin") as tmp_file:
            tmp_file.write(file_bytes)
            tmp_path = tmp_file.name

        try:
            path = Path(tmp_path)
            content = extract_text(path)
            content = re.sub(r"\s+", " ", content).strip()
            structured = {
                "party_names": _extract_party_names(content),
                "effective_date": _extract_effective_date(content),
                "obligation_hints": _extract_obligation_hints(content),
            }
            return {
                "status": "success",
                "type": "document",
                "title": filename,
                "author": "Extracted from Document",
                "content": content[:50000],
                "filename": filename,
                "metadata": {
                    "source": "python-lightweight-parser",
                    "content_length": len(content),
                    "extension": suffix,
                },
                "structured": structured,
            }
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    except Exception as exc:
        logger.exception("Document parsing failed for %s", filename)
        return {
            "status": "error",
            "type": "document",
            "message": f"Document parsing failed: {exc}",
            "filename": filename,
        }


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract text from a document file")
    parser.add_argument("path", help="Path to the uploaded document")
    args = parser.parse_args()

    path = Path(args.path)
    if not path.exists():
        print(json.dumps({"status": "error", "message": "File not found"}))
        return 1

    content = extract_text(path)
    payload = {
        "status": "success",
        "content": re.sub(r"\s+", " ", content).strip(),
        "metadata": {
            "parser": "python-lightweight-parser",
            "extension": path.suffix.lower(),
            "content_length": len(content),
        },
        "structured": {
            "party_names": _extract_party_names(content),
            "effective_date": _extract_effective_date(content),
            "obligation_hints": _extract_obligation_hints(content),
        },
    }
    print(json.dumps(payload))
    return 0


if __name__ == "__main__":
    sys.exit(main())
