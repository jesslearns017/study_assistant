export interface Resource {
  id: string
  name: string
  type: 'pdf' | 'text' | 'markdown' | 'url' | 'ipynb'
  content?: string
  metadata: Record<string, unknown>
}

export interface Flashcard {
  id: string
  front: string
  back: string
  source_resource_id?: string
  created_at: string
}

export interface SharedLink {
  url: string
  title: string
  context: string
}

export interface Note {
  id: string
  date: string
  category: string
  professor: string
  summary: string
  action_items: string[]
  overview: string
  key_concepts: Record<string, string[]>
  definitions: Record<string, string>  // term -> definition (flashcard-ready)
  study_prompts: string[]  // exam-style questions
  clarity_flags: string[]  // ambiguous content needing clarification
  resources: string[]
  shared_links: SharedLink[]  // hyperlinks shared in class
  created_at: string
}

export interface SessionStatus {
  valid: boolean
  expires_at: string
  resource_count: number
  flashcard_count: number
  note_count: number
  has_api_key: boolean
}
