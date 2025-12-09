"""Jupyter notebook (.ipynb) parsing."""

import json
from typing import Tuple


def parse_notebook(content: str) -> Tuple[str, dict]:
    """
    Parse a Jupyter notebook and extract text/code content.
    
    Args:
        content: Raw JSON content of the .ipynb file
        
    Returns:
        Tuple of (extracted_text, metadata)
    """
    notebook = json.loads(content)
    
    cells = notebook.get("cells", [])
    text_parts = []
    
    code_cell_count = 0
    markdown_cell_count = 0
    
    for i, cell in enumerate(cells, start=1):
        cell_type = cell.get("cell_type", "")
        source = cell.get("source", [])
        
        # Source can be a list of strings or a single string
        if isinstance(source, list):
            source_text = "".join(source)
        else:
            source_text = source
        
        if cell_type == "markdown":
            markdown_cell_count += 1
            text_parts.append(f"[Markdown Cell {i}]\n{source_text}")
        elif cell_type == "code":
            code_cell_count += 1
            text_parts.append(f"[Code Cell {i}]\n```python\n{source_text}\n```")
            
            # Also include outputs if they contain text
            outputs = cell.get("outputs", [])
            for output in outputs:
                if "text" in output:
                    output_text = "".join(output["text"]) if isinstance(output["text"], list) else output["text"]
                    text_parts.append(f"[Output]\n{output_text}")
                elif "data" in output and "text/plain" in output["data"]:
                    output_text = output["data"]["text/plain"]
                    if isinstance(output_text, list):
                        output_text = "".join(output_text)
                    text_parts.append(f"[Output]\n{output_text}")
    
    metadata = {
        "cell_count": len(cells),
        "code_cells": code_cell_count,
        "markdown_cells": markdown_cell_count,
        "kernel": notebook.get("metadata", {}).get("kernelspec", {}).get("display_name", "Unknown"),
    }
    
    return "\n\n".join(text_parts), metadata
