"""Parse Microsoft PowerPoint (.pptx) files."""

from pptx import Presentation
from pptx.util import Inches
from io import BytesIO


def parse_pptx(file_bytes: bytes, filename: str) -> dict:
    """
    Extract text content from a PowerPoint presentation.
    
    Args:
        file_bytes: Raw bytes of the .pptx file
        filename: Original filename
        
    Returns:
        Dictionary with extracted content and metadata
    """
    prs = Presentation(BytesIO(file_bytes))
    
    slides_content = []
    
    for slide_num, slide in enumerate(prs.slides, 1):
        slide_texts = []
        slide_texts.append(f"--- Slide {slide_num} ---")
        
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                slide_texts.append(shape.text.strip())
            
            # Handle tables in slides
            if shape.has_table:
                table = shape.table
                for row in table.rows:
                    row_text = []
                    for cell in row.cells:
                        cell_text = cell.text.strip()
                        if cell_text:
                            row_text.append(cell_text)
                    if row_text:
                        slide_texts.append(" | ".join(row_text))
        
        if len(slide_texts) > 1:  # More than just the slide header
            slides_content.append("\n".join(slide_texts))
    
    content = "\n\n".join(slides_content)
    
    metadata = {
        "filename": filename,
        "slide_count": len(prs.slides),
    }
    
    # Try to get presentation properties
    try:
        core_props = prs.core_properties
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
