"""
In-memory session store for study sessions.
All data is ephemeral and lost when the server restarts or session ends.
"""

import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from pydantic import BaseModel


class Resource(BaseModel):
    """A single uploaded/parsed resource."""
    id: str
    name: str
    type: str  # "pdf", "text", "url", "ipynb"
    content: str  # Extracted text content
    metadata: dict = {}


class Flashcard(BaseModel):
    """A single flashcard."""
    id: str
    front: str
    back: str
    source_resource_id: Optional[str] = None
    created_at: datetime = datetime.now()


class SharedLink(BaseModel):
    """A hyperlink shared in class."""
    url: str
    title: str = ""
    context: str = ""


class Note(BaseModel):
    """Generated structured notes."""
    id: str
    date: str
    category: str
    professor: str
    summary: str
    action_items: List[str]
    overview: str
    key_concepts: Dict[str, List[str]]  # section_title -> bullet points
    definitions: Dict[str, str] = {}  # term -> definition (flashcard-ready)
    study_prompts: List[str] = []  # exam-style questions
    clarity_flags: List[str] = []  # ambiguous content needing clarification
    resources: List[str]
    shared_links: List[SharedLink] = []  # hyperlinks shared in class
    created_at: datetime = datetime.now()


class Session(BaseModel):
    """A single study session with all its data."""
    id: str
    created_at: datetime
    expires_at: datetime
    resources: Dict[str, Resource] = {}
    flashcards: Dict[str, Flashcard] = {}
    notes: Dict[str, Note] = {}
    openai_api_key: Optional[str] = None


class SessionStore:
    """In-memory store for all active sessions."""
    
    def __init__(self, session_ttl_hours: int = 12):
        self._sessions: Dict[str, Session] = {}
        self._session_ttl = timedelta(hours=session_ttl_hours)
    
    def create_session(self) -> Session:
        """Create a new study session."""
        session_id = str(uuid.uuid4())
        now = datetime.now()
        session = Session(
            id=session_id,
            created_at=now,
            expires_at=now + self._session_ttl
        )
        self._sessions[session_id] = session
        return session
    
    def get_session(self, session_id: str) -> Optional[Session]:
        """Get a session by ID, returns None if expired or not found."""
        session = self._sessions.get(session_id)
        if session is None:
            return None
        if datetime.now() > session.expires_at:
            self.delete_session(session_id)
            return None
        return session
    
    def delete_session(self, session_id: str) -> bool:
        """Delete a session and all its data."""
        if session_id in self._sessions:
            del self._sessions[session_id]
            return True
        return False
    
    def add_resource(self, session_id: str, resource: Resource) -> Optional[Resource]:
        """Add a resource to a session."""
        session = self.get_session(session_id)
        if session is None:
            return None
        session.resources[resource.id] = resource
        return resource
    
    def get_resources(self, session_id: str) -> List[Resource]:
        """Get all resources for a session."""
        session = self.get_session(session_id)
        if session is None:
            return []
        return list(session.resources.values())
    
    def add_flashcard(self, session_id: str, flashcard: Flashcard) -> Optional[Flashcard]:
        """Add a flashcard to a session."""
        session = self.get_session(session_id)
        if session is None:
            return None
        session.flashcards[flashcard.id] = flashcard
        return flashcard
    
    def get_flashcards(self, session_id: str) -> List[Flashcard]:
        """Get all flashcards for a session."""
        session = self.get_session(session_id)
        if session is None:
            return []
        return list(session.flashcards.values())
    
    def delete_flashcard(self, session_id: str, flashcard_id: str) -> bool:
        """Delete a flashcard from a session."""
        session = self.get_session(session_id)
        if session is None:
            return False
        if flashcard_id in session.flashcards:
            del session.flashcards[flashcard_id]
            return True
        return False
    
    def add_note(self, session_id: str, note: Note) -> Optional[Note]:
        """Add generated notes to a session."""
        session = self.get_session(session_id)
        if session is None:
            return None
        session.notes[note.id] = note
        return note
    
    def get_notes(self, session_id: str) -> List[Note]:
        """Get all notes for a session."""
        session = self.get_session(session_id)
        if session is None:
            return []
        return list(session.notes.values())
    
    def set_api_key(self, session_id: str, api_key: str) -> bool:
        """Set the OpenAI API key for a session."""
        session = self.get_session(session_id)
        if session is None:
            return False
        session.openai_api_key = api_key
        return True
    
    def get_api_key(self, session_id: str) -> Optional[str]:
        """Get the OpenAI API key for a session."""
        session = self.get_session(session_id)
        if session is None:
            return None
        return session.openai_api_key
    
    def cleanup_expired(self) -> int:
        """Remove all expired sessions. Returns count of removed sessions."""
        now = datetime.now()
        expired = [
            sid for sid, session in self._sessions.items()
            if now > session.expires_at
        ]
        for sid in expired:
            del self._sessions[sid]
        return len(expired)


# Global session store instance
store = SessionStore()
