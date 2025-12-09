"""PDF parsing using PyMuPDF."""

import fitz  # PyMuPDF
from typing import Tuple


def parse_pdf(file_bytes: bytes) -> Tuple[str, dict]:
    """
    Parse a PDF file and extract text content.
    
    Args:
        file_bytes: Raw bytes of the PDF file
        
    Returns:
        Tuple of (extracted_text, metadata)
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    
    text_parts = []
    for page_num, page in enumerate(doc, start=1):
        page_text = page.get_text()
        if page_text.strip():
            text_parts.append(f"--- Page {page_num} ---\n{page_text}")
    
    metadata = {
        "page_count": len(doc),
        "title": doc.metadata.get("title", ""),
        "author": doc.metadata.get("author", ""),
        "subject": doc.metadata.get("subject", ""),
    }
    
    doc.close()
    
    return "\n\n".join(text_parts), metadata
