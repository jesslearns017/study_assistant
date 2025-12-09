"""Text and Markdown parsing."""

from typing import Tuple


def parse_text(content: str) -> Tuple[str, dict]:
    """
    Parse plain text content.
    
    Args:
        content: Raw text content
        
    Returns:
        Tuple of (text, metadata)
    """
    lines = content.split("\n")
    metadata = {
        "line_count": len(lines),
        "char_count": len(content),
        "word_count": len(content.split()),
    }
    return content, metadata


def parse_markdown(content: str) -> Tuple[str, dict]:
    """
    Parse Markdown content.
    For now, we keep the markdown as-is since LLMs understand it well.
    
    Args:
        content: Raw markdown content
        
    Returns:
        Tuple of (text, metadata)
    """
    lines = content.split("\n")
    
    # Extract headers for metadata
    headers = [line.strip("# ").strip() for line in lines if line.startswith("#")]
    
    metadata = {
        "line_count": len(lines),
        "char_count": len(content),
        "word_count": len(content.split()),
        "headers": headers[:10],  # First 10 headers
    }
    return content, metadata
