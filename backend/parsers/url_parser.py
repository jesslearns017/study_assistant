"""URL content parsing."""

import httpx
from bs4 import BeautifulSoup
from typing import Tuple


async def parse_url(url: str) -> Tuple[str, dict]:
    """
    Fetch and parse content from a URL.
    
    Args:
        url: The URL to fetch
        
    Returns:
        Tuple of (extracted_text, metadata)
    """
    async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
        response = await client.get(url)
        response.raise_for_status()
    
    content_type = response.headers.get("content-type", "")
    
    if "text/html" in content_type:
        soup = BeautifulSoup(response.text, "html.parser")
        
        # Remove script and style elements
        for element in soup(["script", "style", "nav", "footer", "header"]):
            element.decompose()
        
        # Get title
        title = soup.title.string if soup.title else ""
        
        # Get main content
        # Try to find main content area
        main_content = soup.find("main") or soup.find("article") or soup.find("body")
        
        if main_content:
            text = main_content.get_text(separator="\n", strip=True)
        else:
            text = soup.get_text(separator="\n", strip=True)
        
        # Clean up excessive whitespace
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        text = "\n".join(lines)
        
        metadata = {
            "url": url,
            "title": title,
            "content_type": "html",
        }
    else:
        # Plain text or other
        text = response.text
        metadata = {
            "url": url,
            "content_type": content_type,
        }
    
    return text, metadata
