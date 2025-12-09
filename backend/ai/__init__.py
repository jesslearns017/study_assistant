"""AI integration for note generation and flashcard creation."""

from .note_generator import generate_notes
from .flashcard_generator import generate_flashcards, generate_flashcard_from_text

__all__ = ["generate_notes", "generate_flashcards", "generate_flashcard_from_text"]
