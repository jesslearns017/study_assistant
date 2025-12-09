"""Parse Microsoft Excel (.xlsx) files."""

from openpyxl import load_workbook
from io import BytesIO


def parse_xlsx(file_bytes: bytes, filename: str) -> dict:
    """
    Extract text content from an Excel workbook.
    
    Args:
        file_bytes: Raw bytes of the .xlsx file
        filename: Original filename
        
    Returns:
        Dictionary with extracted content and metadata
    """
    wb = load_workbook(BytesIO(file_bytes), read_only=True, data_only=True)
    
    sheets_content = []
    total_rows = 0
    
    for sheet_name in wb.sheetnames:
        sheet = wb[sheet_name]
        sheet_texts = []
        sheet_texts.append(f"--- Sheet: {sheet_name} ---")
        
        for row in sheet.iter_rows():
            row_values = []
            for cell in row:
                if cell.value is not None:
                    row_values.append(str(cell.value).strip())
            if any(row_values):  # Only add non-empty rows
                sheet_texts.append(" | ".join(row_values))
                total_rows += 1
        
        if len(sheet_texts) > 1:  # More than just the sheet header
            sheets_content.append("\n".join(sheet_texts))
    
    wb.close()
    
    content = "\n\n".join(sheets_content)
    
    metadata = {
        "filename": filename,
        "sheet_count": len(wb.sheetnames),
        "total_rows": total_rows,
    }
    
    return {
        "content": content,
        "metadata": metadata
    }
