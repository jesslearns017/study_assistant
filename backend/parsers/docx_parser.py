"""Parse Microsoft Word (.docx) files."""

from docx import Document
from io import BytesIO


def parse_docx(file_bytes: bytes, filename: str) -> dict:
    """
    Extract text content from a Word document.
    
    Args:
        file_bytes: Raw bytes of the .docx file
        filename: Original filename
        
    Returns:
        Dictionary with extracted content and metadata
    """
    doc = Document(BytesIO(file_bytes))
    
    paragraphs = []
    for para in doc.paragraphs:
        text = para.text.strip()
        if text:
            paragraphs.append(text)
    
    # Also extract text from tables
    for table in doc.tables:
        for row in table.rows:
            row_text = []
            for cell in row.cells:
                cell_text = cell.text.strip()
                if cell_text:
                    row_text.append(cell_text)
            if row_text:
                paragraphs.append(" | ".join(row_text))
    
    content = "\n\n".join(paragraphs)
    
    # Get document properties if available
    metadata = {
        "filename": filename,
        "paragraph_count": len(doc.paragraphs),
        "table_count": len(doc.tables),
    }
    
    try:
        core_props = doc.core_properties
        if core_props.title:
            metadata["title"] = core_props.title
        if core_props.author:
            metadata["author"] = core_props.author
        if core_props.subject:
            metadata["subject"] = core_props.subject
    except Exception:
        pass
    
    return {
        "content": content,
        "metadata": metadata
    }
