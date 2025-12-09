/**
 * API client for the Study Session Assistant backend
 */

const API_BASE = '/api'

let sessionId: string | null = null

export function getSessionId(): string | null {
  return sessionId
}

export function setSessionId(id: string | null) {
  sessionId = id
  if (id) {
    localStorage.setItem('study_session_id', id)
  } else {
    localStorage.removeItem('study_session_id')
  }
}

// Try to restore session from localStorage
export function restoreSession(): string | null {
  const stored = localStorage.getItem('study_session_id')
  if (stored) {
    sessionId = stored
  }
  return sessionId
}

async function fetchWithSession(url: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  }
  
  if (sessionId) {
    headers['X-Session-ID'] = sessionId
  }
  
  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  })
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(error.detail || `HTTP ${response.status}`)
  }
  
  return response.json()
}

// Session endpoints
export async function createSession(): Promise<{ session_id: string; expires_at: string }> {
  const result = await fetch(`${API_BASE}/sessions`, { method: 'POST' }).then(r => r.json())
  setSessionId(result.session_id)
  return result
}

export async function getSessionStatus() {
  return fetchWithSession('/sessions/status')
}

export async function endSession() {
  const result = await fetchWithSession('/sessions', { method: 'DELETE' })
  setSessionId(null)
  return result
}

export async function setApiKey(apiKey: string) {
  return fetchWithSession('/sessions/api-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  })
}

// Resource endpoints
export async function uploadFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  
  return fetchWithSession('/resources/upload', {
    method: 'POST',
    body: formData,
  })
}

export async function addUrl(url: string, name?: string) {
  return fetchWithSession('/resources/url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, name }),
  })
}

export async function addText(content: string, name: string, isMarkdown = false) {
  return fetchWithSession('/resources/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, name, is_markdown: isMarkdown }),
  })
}

export async function listResources() {
  return fetchWithSession('/resources')
}

export async function getResource(resourceId: string) {
  return fetchWithSession(`/resources/${resourceId}`)
}

export async function deleteResource(resourceId: string) {
  return fetchWithSession(`/resources/${resourceId}`, { method: 'DELETE' })
}

// Notes endpoints
export async function generateNotes(options: {
  resourceIds?: string[]
  additionalContext?: string
  model?: string
} = {}) {
  return fetchWithSession('/notes/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resource_ids: options.resourceIds,
      additional_context: options.additionalContext,
      model: options.model || 'gpt-4o',
    }),
  })
}

export async function listNotes() {
  return fetchWithSession('/notes')
}

export async function getNote(noteId: string) {
  return fetchWithSession(`/notes/${noteId}`)
}

export async function exportNoteMarkdown(noteId: string): Promise<{ markdown: string }> {
  return fetchWithSession(`/notes/${noteId}/export`)
}

// Flashcard endpoints
export async function generateFlashcards(options: {
  resourceIds?: string[]
  numCards?: number
  focusTopic?: string
  model?: string
} = {}) {
  return fetchWithSession('/flashcards/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resource_ids: options.resourceIds,
      num_cards: options.numCards || 10,
      focus_topic: options.focusTopic,
      model: options.model || 'gpt-4o',
    }),
  })
}

export async function createFlashcard(options: {
  text: string
  useAi?: boolean
  front?: string
  back?: string
  model?: string
}) {
  return fetchWithSession('/flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: options.text,
      use_ai: options.useAi ?? true,
      front: options.front,
      back: options.back,
      model: options.model || 'gpt-4o',
    }),
  })
}

export async function listFlashcards() {
  return fetchWithSession('/flashcards')
}

export async function updateFlashcard(flashcardId: string, updates: { front?: string; back?: string }) {
  return fetchWithSession(`/flashcards/${flashcardId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  })
}

export async function deleteFlashcard(flashcardId: string) {
  return fetchWithSession(`/flashcards/${flashcardId}`, { method: 'DELETE' })
}

export async function exportFlashcardsCsv(): Promise<{ csv: string; count: number }> {
  return fetchWithSession('/flashcards/export')
}
