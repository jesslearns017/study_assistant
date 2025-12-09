"""Generate flashcards using OpenAI."""

import json
from typing import List, Optional
from openai import AsyncOpenAI


FLASHCARD_SYSTEM_PROMPT = """You are an expert study assistant that creates effective flashcards for learning.

Generate flashcards in the following JSON format:
{
    "flashcards": [
        {
            "front": "Question or prompt (clear and specific)",
            "back": "Answer (concise but complete)"
        }
    ]
}

Guidelines for great flashcards:
- One concept per card
- Front should be a clear question or prompt
- Back should be a concise, memorable answer
- Include key terms, definitions, formulas, and examples
- For code concepts, show small code snippets
- Avoid yes/no questions - prefer "what", "how", "why"
- Make cards that test understanding, not just memorization
"""


SINGLE_FLASHCARD_PROMPT = """Create a single flashcard from the following text.

Return JSON in this format:
{
    "front": "Question or prompt",
    "back": "Answer"
}

Make the front a clear question that tests understanding of the key concept.
Make the back a concise but complete answer.
"""


async def generate_flashcards(
    content: str,
    api_key: str,
    num_cards: int = 10,
    model: str = "gpt-4o",
    focus_topic: Optional[str] = None
) -> List[dict]:
    """
    Generate multiple flashcards from content.
    
    Args:
        content: The text content to generate flashcards from
        api_key: OpenAI API key
        num_cards: Target number of flashcards to generate
        model: Model to use
        focus_topic: Optional topic to focus on
        
    Returns:
        List of flashcard dictionaries with 'front' and 'back' keys
    """
    client = AsyncOpenAI(api_key=api_key)
    
    user_message = f"Generate {num_cards} flashcards from the following content:\n\n{content}"
    
    if focus_topic:
        user_message = f"Focus on: {focus_topic}\n\n{user_message}"
    
    # Truncate if too long
    if len(user_message) > 50000:
        user_message = user_message[:50000] + "\n\n[Content truncated...]"
    
    response = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": FLASHCARD_SYSTEM_PROMPT},
            {"role": "user", "content": user_message}
        ],
        response_format={"type": "json_object"},
        temperature=0.5,
    )
    
    result = json.loads(response.choices[0].message.content)
    return result.get("flashcards", [])


async def generate_flashcard_from_text(
    text: str,
    api_key: str,
    model: str = "gpt-4o"
) -> dict:
    """
    Generate a single flashcard from a text selection.
    
    Args:
        text: The selected text to create a flashcard from
        api_key: OpenAI API key
        model: Model to use
        
    Returns:
        Dictionary with 'front' and 'back' keys
    """
    client = AsyncOpenAI(api_key=api_key)
    
    response = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": SINGLE_FLASHCARD_PROMPT},
            {"role": "user", "content": text}
        ],
        response_format={"type": "json_object"},
        temperature=0.5,
    )
    
    return json.loads(response.choices[0].message.content)
