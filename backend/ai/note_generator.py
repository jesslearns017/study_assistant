"""Generate structured notes using OpenAI."""

import json
from typing import Optional
from openai import AsyncOpenAI


NOTES_SYSTEM_PROMPT = """You are an expert study assistant that creates structured class notes.

Given lecture content (transcripts, slides, documents), generate comprehensive notes in the following JSON structure:

{
    "date": "The date of the class/lecture if mentioned, otherwise today's date",
    "category": "The subject/course category (e.g., 'Natural Language Processing', 'Machine Learning')",
    "professor": "The professor's name if mentioned, otherwise 'Unknown'",
    "summary": "A concise 2-3 sentence summary of the main topics covered",
    "action_items": [
        "List of homework, assignments, or things to do",
        "Each item should be actionable and specific"
    ],
    "overview": "A longer narrative overview (1-2 paragraphs) explaining what was covered and why it matters",
    "key_concepts": {
        "Concept Section Title": [
            "Bullet point explaining this concept",
            "Another bullet point with details",
            "Include examples, formulas, or code snippets as relevant"
        ],
        "Another Section": [
            "More bullet points..."
        ]
    },
    "definitions": {
        "Term or Concept": "A concise, one-sentence definition suitable for a flashcard",
        "Another Term": "Its definition..."
    },
    "study_prompts": [
        "Potential exam or quiz question based on the lecture content",
        "Another question that tests understanding, not just recall",
        "Questions should encourage critical thinking (e.g., 'Explain the trade-offs between...')"
    ],
    "clarity_flags": [
        "Any areas where the source material was ambiguous, unclear, or contradictory",
        "Topics that may need clarification from the professor"
    ],
    "resources": [
        "Any URLs, book references, or resources mentioned",
        "GitHub repos, documentation links, etc."
    ],
    "shared_links": [
        {"url": "https://example.com", "title": "Description of the link", "context": "Why it was shared"},
        "Extract ALL hyperlinks, URLs, and web resources mentioned in the lecture"
    ]
}

Guidelines:
- Extract ALL topics discussed, not just main points—be thorough and comprehensive
- For each concept, include detailed explanations, not just brief mentions
- Include technical details, formulas, code examples, and parameter explanations when present
- When code or functions are discussed, explain their parameters and usage (e.g., if stratify is mentioned in train_test_split, explain what it does and why it matters)
- Capture practical tips, best practices, and common pitfalls mentioned by the professor
- Identify action items even if not explicitly stated (e.g., "review this", "practice that")
- Group related concepts into logical sections with multiple bullet points each
- Create definitions for key terms that would make good flashcards
- Generate 3-5 study prompts that test understanding and critical thinking
- Flag any unclear or ambiguous content in clarity_flags (leave empty array if everything is clear)
- Preserve any URLs or references mentioned in the resources field
- Extract ALL hyperlinks/URLs into shared_links with title and context (why it was shared)
- Include examples and use cases discussed in class
- Do not omit minor topics—students need complete notes for studying
"""


async def generate_notes(
    content: str,
    api_key: str,
    model: str = "gpt-4o",
    additional_context: Optional[str] = None
) -> dict:
    """
    Generate structured notes from content using OpenAI.
    
    Args:
        content: The text content to generate notes from
        api_key: OpenAI API key
        model: Model to use (default: gpt-4o)
        additional_context: Optional additional context (e.g., course name, date)
        
    Returns:
        Dictionary with structured notes
    """
    client = AsyncOpenAI(api_key=api_key)
    
    user_message = f"Generate structured notes from the following content:\n\n{content}"
    
    if additional_context:
        user_message = f"Context: {additional_context}\n\n{user_message}"
    
    # Truncate if too long (keep ~100k chars to stay within context limits)
    if len(user_message) > 100000:
        user_message = user_message[:100000] + "\n\n[Content truncated due to length...]"
    
    response = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": NOTES_SYSTEM_PROMPT},
            {"role": "user", "content": user_message}
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
    )
    
    result = response.choices[0].message.content
    return json.loads(result)
