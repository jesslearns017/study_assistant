"""
Study Session Assistant - Backend API

A FastAPI server that provides:
- Session management (in-memory, ephemeral)
- File upload and parsing (PDF, text, URL, notebooks)
- AI-powered note generation and flashcard creation
- Export functionality
"""

import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from session_store import store, Resource, Flashcard, Note
from parsers import parse_pdf, parse_text, parse_markdown, parse_url, parse_notebook, parse_docx, parse_pptx, parse_xlsx
from ai import generate_notes, generate_flashcards, generate_flashcard_from_text


app = FastAPI(
    title="Study Session Assistant",
    description="In-memory study assistant for generating notes and flashcards",
    version="1.0.0"
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request/Response Models ---

class CreateSessionResponse(BaseModel):
    session_id: str
    expires_at: datetime


class SetApiKeyRequest(BaseModel):
    api_key: str


class AddUrlRequest(BaseModel):
    url: str
    name: Optional[str] = None


class AddTextRequest(BaseModel):
    content: str
    name: str
    is_markdown: bool = False


class GenerateNotesRequest(BaseModel):
    resource_ids: Optional[List[str]] = None  # None = all resources
    additional_context: Optional[str] = None
    model: str = "gpt-4o"


class GenerateFlashcardsRequest(BaseModel):
    resource_ids: Optional[List[str]] = None
    num_cards: int = 10
    focus_topic: Optional[str] = None
    model: str = "gpt-4o"


class CreateFlashcardRequest(BaseModel):
    text: str
    use_ai: bool = True
    front: Optional[str] = None  # For manual creation
    back: Optional[str] = None
    model: str = "gpt-4o"


class UpdateFlashcardRequest(BaseModel):
    front: Optional[str] = None
    back: Optional[str] = None


# --- Helper Functions ---

def get_session_id(x_session_id: str = Header(...)):
    """Extract and validate session ID from header."""
    session = store.get_session(x_session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    return x_session_id


# --- Session Endpoints ---

@app.post("/api/sessions", response_model=CreateSessionResponse)
async def create_session():
    """Create a new study session."""
    session = store.create_session()
    return CreateSessionResponse(
        session_id=session.id,
        expires_at=session.expires_at
    )


@app.get("/api/sessions/status")
async def get_session_status(x_session_id: str = Header(...)):
    """Check if a session is still valid."""
    session = store.get_session(x_session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    return {
        "valid": True,
        "expires_at": session.expires_at,
        "resource_count": len(session.resources),
        "flashcard_count": len(session.flashcards),
        "note_count": len(session.notes),
        "has_api_key": session.openai_api_key is not None
    }


@app.delete("/api/sessions")
async def end_session(x_session_id: str = Header(...)):
    """End a session and delete all its data."""
    if store.delete_session(x_session_id):
        return {"message": "Session ended successfully"}
    raise HTTPException(status_code=404, detail="Session not found")


@app.post("/api/sessions/api-key")
async def set_api_key(request: SetApiKeyRequest, x_session_id: str = Header(...)):
    """Set the OpenAI API key for this session."""
    if store.set_api_key(x_session_id, request.api_key):
        return {"message": "API key set successfully"}
    raise HTTPException(status_code=404, detail="Session not found")


# --- Resource Endpoints ---

@app.post("/api/resources/upload")
async def upload_file(
    file: UploadFile = File(...),
    x_session_id: str = Header(...)
):
    """Upload and parse a file (PDF, text, markdown, or notebook)."""
    session_id = get_session_id(x_session_id)
    
    filename = file.filename or "unnamed"
    content_bytes = await file.read()
    
    # Determine file type and parse
    if filename.lower().endswith(".pdf"):
        text, metadata = parse_pdf(content_bytes)
        file_type = "pdf"
    elif filename.lower().endswith(".ipynb"):
        text, metadata = parse_notebook(content_bytes.decode("utf-8"))
        file_type = "ipynb"
    elif filename.lower().endswith(".md"):
        text, metadata = parse_markdown(content_bytes.decode("utf-8"))
        file_type = "markdown"
    elif filename.lower().endswith(".docx"):
        result = parse_docx(content_bytes, filename)
        text = result["content"]
        metadata = result["metadata"]
        file_type = "docx"
    elif filename.lower().endswith(".pptx"):
        result = parse_pptx(content_bytes, filename)
        text = result["content"]
        metadata = result["metadata"]
        file_type = "pptx"
    elif filename.lower().endswith(".xlsx"):
        result = parse_xlsx(content_bytes, filename)
        text = result["content"]
        metadata = result["metadata"]
        file_type = "xlsx"
    else:
        text, metadata = parse_text(content_bytes.decode("utf-8"))
        file_type = "text"
    
    resource = Resource(
        id=str(uuid.uuid4()),
        name=filename,
        type=file_type,
        content=text,
        metadata=metadata
    )
    
    store.add_resource(session_id, resource)
    
    return {
        "id": resource.id,
        "name": resource.name,
        "type": resource.type,
        "metadata": resource.metadata,
        "content_preview": text[:500] + "..." if len(text) > 500 else text
    }


@app.post("/api/resources/url")
async def add_url(request: AddUrlRequest, x_session_id: str = Header(...)):
    """Fetch and parse content from a URL."""
    session_id = get_session_id(x_session_id)
    
    try:
        text, metadata = await parse_url(request.url)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch URL: {str(e)}")
    
    resource = Resource(
        id=str(uuid.uuid4()),
        name=request.name or metadata.get("title", request.url),
        type="url",
        content=text,
        metadata=metadata
    )
    
    store.add_resource(session_id, resource)
    
    return {
        "id": resource.id,
        "name": resource.name,
        "type": resource.type,
        "metadata": resource.metadata,
        "content_preview": text[:500] + "..." if len(text) > 500 else text
    }


@app.post("/api/resources/text")
async def add_text(request: AddTextRequest, x_session_id: str = Header(...)):
    """Add raw text or markdown content."""
    session_id = get_session_id(x_session_id)
    
    if request.is_markdown:
        text, metadata = parse_markdown(request.content)
        file_type = "markdown"
    else:
        text, metadata = parse_text(request.content)
        file_type = "text"
    
    resource = Resource(
        id=str(uuid.uuid4()),
        name=request.name,
        type=file_type,
        content=text,
        metadata=metadata
    )
    
    store.add_resource(session_id, resource)
    
    return {
        "id": resource.id,
        "name": resource.name,
        "type": resource.type,
        "metadata": resource.metadata
    }


@app.get("/api/resources")
async def list_resources(x_session_id: str = Header(...)):
    """List all resources in the session."""
    session_id = get_session_id(x_session_id)
    resources = store.get_resources(session_id)
    return [
        {
            "id": r.id,
            "name": r.name,
            "type": r.type,
            "metadata": r.metadata
        }
        for r in resources
    ]


@app.get("/api/resources/{resource_id}")
async def get_resource(resource_id: str, x_session_id: str = Header(...)):
    """Get a specific resource with its full content."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if resource_id not in session.resources:
        raise HTTPException(status_code=404, detail="Resource not found")
    
    resource = session.resources[resource_id]
    return {
        "id": resource.id,
        "name": resource.name,
        "type": resource.type,
        "content": resource.content,
        "metadata": resource.metadata
    }


@app.delete("/api/resources/{resource_id}")
async def delete_resource(resource_id: str, x_session_id: str = Header(...)):
    """Delete a resource from the session."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if resource_id not in session.resources:
        raise HTTPException(status_code=404, detail="Resource not found")
    
    del session.resources[resource_id]
    return {"message": "Resource deleted"}


# --- Notes Endpoints ---

@app.post("/api/notes/generate")
async def generate_notes_endpoint(
    request: GenerateNotesRequest,
    x_session_id: str = Header(...)
):
    """Generate structured notes from resources using AI."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if not session.openai_api_key:
        raise HTTPException(status_code=400, detail="OpenAI API key not set")
    
    # Gather content from specified resources (or all)
    if request.resource_ids:
        resources = [session.resources[rid] for rid in request.resource_ids if rid in session.resources]
    else:
        resources = list(session.resources.values())
    
    if not resources:
        raise HTTPException(status_code=400, detail="No resources to generate notes from")
    
    # Combine content
    combined_content = "\n\n---\n\n".join([
        f"# {r.name}\n\n{r.content}" for r in resources
    ])
    
    try:
        notes_data = await generate_notes(
            combined_content,
            session.openai_api_key,
            model=request.model,
            additional_context=request.additional_context
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")
    
    # Parse shared_links - handle both dict and string formats from AI
    raw_links = notes_data.get("shared_links", [])
    shared_links = []
    for link in raw_links:
        if isinstance(link, dict) and "url" in link:
            shared_links.append(link)
        elif isinstance(link, str) and link.startswith("http"):
            shared_links.append({"url": link, "title": "", "context": ""})
    
    note = Note(
        id=str(uuid.uuid4()),
        date=notes_data.get("date", datetime.now().strftime("%B %d, %Y")),
        category=notes_data.get("category", "General"),
        professor=notes_data.get("professor", "Unknown"),
        summary=notes_data.get("summary", ""),
        action_items=notes_data.get("action_items", []),
        overview=notes_data.get("overview", ""),
        key_concepts=notes_data.get("key_concepts", {}),
        definitions=notes_data.get("definitions", {}),
        study_prompts=notes_data.get("study_prompts", []),
        clarity_flags=notes_data.get("clarity_flags", []),
        resources=notes_data.get("resources", []),
        shared_links=shared_links
    )
    
    store.add_note(session_id, note)
    
    return note.model_dump()


@app.get("/api/notes")
async def list_notes(x_session_id: str = Header(...)):
    """List all generated notes in the session."""
    session_id = get_session_id(x_session_id)
    notes = store.get_notes(session_id)
    return [n.model_dump() for n in notes]


@app.get("/api/notes/{note_id}")
async def get_note(note_id: str, x_session_id: str = Header(...)):
    """Get a specific note."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if note_id not in session.notes:
        raise HTTPException(status_code=404, detail="Note not found")
    
    return session.notes[note_id].model_dump()


@app.get("/api/notes/{note_id}/export")
async def export_note_markdown(note_id: str, x_session_id: str = Header(...)):
    """Export a note as Markdown."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if note_id not in session.notes:
        raise HTTPException(status_code=404, detail="Note not found")
    
    note = session.notes[note_id]
    
    # Build markdown
    md_parts = [
        f"# {note.category} Notes",
        "",
        f"**Date:** {note.date}",
        f"**Professor:** {note.professor}",
        "",
        "## Summary",
        note.summary,
        "",
        "## Action Items",
    ]
    
    for item in note.action_items:
        md_parts.append(f"- [ ] {item}")
    
    md_parts.extend(["", "## Overview", note.overview, ""])
    
    for section, bullets in note.key_concepts.items():
        md_parts.append(f"## {section}")
        for bullet in bullets:
            md_parts.append(f"- {bullet}")
        md_parts.append("")
    
    # Definitions (flashcard-ready)
    if note.definitions:
        md_parts.append("## Definitions")
        md_parts.append("")
        for term, definition in note.definitions.items():
            md_parts.append(f"**{term}**: {definition}")
            md_parts.append("")
    
    # Study Prompts
    if note.study_prompts:
        md_parts.append("## Study Prompts")
        md_parts.append("")
        for i, prompt in enumerate(note.study_prompts, 1):
            md_parts.append(f"{i}. {prompt}")
        md_parts.append("")
    
    # Clarity Flags
    if note.clarity_flags:
        md_parts.append("## Needs Clarification")
        md_parts.append("")
        for flag in note.clarity_flags:
            md_parts.append(f"- ⚠️ {flag}")
        md_parts.append("")
    
    # Shared Links
    if note.shared_links:
        md_parts.append("## Shared Links")
        md_parts.append("")
        for link in note.shared_links:
            title = link.title if link.title else link.url
            md_parts.append(f"- [{title}]({link.url})")
            if link.context:
                md_parts.append(f"  - {link.context}")
        md_parts.append("")
    
    if note.resources:
        md_parts.append("## Resources")
        for resource in note.resources:
            md_parts.append(f"- {resource}")
    
    return {"markdown": "\n".join(md_parts)}


# --- Flashcard Endpoints ---

@app.post("/api/flashcards/generate")
async def generate_flashcards_endpoint(
    request: GenerateFlashcardsRequest,
    x_session_id: str = Header(...)
):
    """Generate flashcards from resources using AI."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if not session.openai_api_key:
        raise HTTPException(status_code=400, detail="OpenAI API key not set")
    
    # Gather content
    if request.resource_ids:
        resources = [session.resources[rid] for rid in request.resource_ids if rid in session.resources]
    else:
        resources = list(session.resources.values())
    
    if not resources:
        raise HTTPException(status_code=400, detail="No resources to generate flashcards from")
    
    combined_content = "\n\n---\n\n".join([
        f"# {r.name}\n\n{r.content}" for r in resources
    ])
    
    try:
        cards_data = await generate_flashcards(
            combined_content,
            session.openai_api_key,
            num_cards=request.num_cards,
            model=request.model,
            focus_topic=request.focus_topic
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")
    
    created_cards = []
    for card in cards_data:
        flashcard = Flashcard(
            id=str(uuid.uuid4()),
            front=card.get("front", ""),
            back=card.get("back", "")
        )
        store.add_flashcard(session_id, flashcard)
        created_cards.append(flashcard.model_dump())
    
    return created_cards


@app.post("/api/flashcards")
async def create_flashcard(
    request: CreateFlashcardRequest,
    x_session_id: str = Header(...)
):
    """Create a single flashcard (AI-assisted or manual)."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if request.use_ai:
        if not session.openai_api_key:
            raise HTTPException(status_code=400, detail="OpenAI API key not set")
        
        try:
            card_data = await generate_flashcard_from_text(
                request.text,
                session.openai_api_key,
                model=request.model
            )
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"AI generation failed: {str(e)}")
        
        front = card_data.get("front", "")
        back = card_data.get("back", "")
    else:
        if not request.front or not request.back:
            raise HTTPException(status_code=400, detail="Front and back required for manual creation")
        front = request.front
        back = request.back
    
    flashcard = Flashcard(
        id=str(uuid.uuid4()),
        front=front,
        back=back
    )
    store.add_flashcard(session_id, flashcard)
    
    return flashcard.model_dump()


@app.get("/api/flashcards")
async def list_flashcards(x_session_id: str = Header(...)):
    """List all flashcards in the session."""
    session_id = get_session_id(x_session_id)
    flashcards = store.get_flashcards(session_id)
    return [f.model_dump() for f in flashcards]


@app.put("/api/flashcards/{flashcard_id}")
async def update_flashcard(
    flashcard_id: str,
    request: UpdateFlashcardRequest,
    x_session_id: str = Header(...)
):
    """Update a flashcard."""
    session_id = get_session_id(x_session_id)
    session = store.get_session(session_id)
    
    if flashcard_id not in session.flashcards:
        raise HTTPException(status_code=404, detail="Flashcard not found")
    
    flashcard = session.flashcards[flashcard_id]
    if request.front is not None:
        flashcard.front = request.front
    if request.back is not None:
        flashcard.back = request.back
    
    return flashcard.model_dump()


@app.delete("/api/flashcards/{flashcard_id}")
async def delete_flashcard(flashcard_id: str, x_session_id: str = Header(...)):
    """Delete a flashcard."""
    session_id = get_session_id(x_session_id)
    if store.delete_flashcard(session_id, flashcard_id):
        return {"message": "Flashcard deleted"}
    raise HTTPException(status_code=404, detail="Flashcard not found")


@app.get("/api/flashcards/export")
async def export_flashcards_csv(x_session_id: str = Header(...)):
    """Export all flashcards as CSV (Anki-compatible)."""
    session_id = get_session_id(x_session_id)
    flashcards = store.get_flashcards(session_id)
    
    # Anki CSV format: front<tab>back
    lines = []
    for card in flashcards:
        # Escape quotes and handle newlines for CSV
        front = card.front.replace('"', '""').replace("\n", "<br>")
        back = card.back.replace('"', '""').replace("\n", "<br>")
        lines.append(f'"{front}"\t"{back}"')
    
    return {"csv": "\n".join(lines), "count": len(flashcards)}


# --- Health Check ---

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
