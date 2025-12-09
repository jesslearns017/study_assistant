import { useState, useEffect, useCallback } from 'react'
import { BookOpen, Key, LogOut } from 'lucide-react'
import { Button } from './components/Button'
import { Input } from './components/Input'
import { Modal } from './components/Modal'
import { ResourcePanel } from './components/ResourcePanel'
import { NotesPanel } from './components/NotesPanel'
import { FlashcardsPanel } from './components/FlashcardsPanel'
import { ResourceViewer } from './components/ResourceViewer'
import { Resource, Note, Flashcard, SessionStatus } from './types'
import * as api from './lib/api'

function App() {
  const [sessionActive, setSessionActive] = useState(false)
  const [sessionStatus, setSessionStatus] = useState<SessionStatus | null>(null)
  const [resources, setResources] = useState<Resource[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [viewingResource, setViewingResource] = useState<Resource | null>(null)
  const [showApiKeyModal, setShowApiKeyModal] = useState(false)
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshData = useCallback(async () => {
    try {
      const [resourcesData, notesData, flashcardsData, status] = await Promise.all([
        api.listResources(),
        api.listNotes(),
        api.listFlashcards(),
        api.getSessionStatus(),
      ])
      setResources(resourcesData)
      setNotes(notesData)
      setFlashcards(flashcardsData)
      setSessionStatus(status)
    } catch (err) {
      console.error('Failed to refresh data:', err)
    }
  }, [])

  useEffect(() => {
    const initSession = async () => {
      const existingSessionId = api.restoreSession()
      if (existingSessionId) {
        try {
          const status = await api.getSessionStatus()
          setSessionStatus(status)
          setSessionActive(true)
          await refreshData()
        } catch {
          api.setSessionId(null)
        }
      }
      setLoading(false)
    }
    initSession()
  }, [refreshData])

  const handleStartSession = async () => {
    try {
      setError('')
      await api.createSession()
      setSessionActive(true)
      setSessionStatus({
        valid: true,
        expires_at: '',
        resource_count: 0,
        flashcard_count: 0,
        note_count: 0,
        has_api_key: false,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session')
    }
  }

  const handleEndSession = async () => {
    try {
      await api.endSession()
      setSessionActive(false)
      setSessionStatus(null)
      setResources([])
      setNotes([])
      setFlashcards([])
    } catch (err) {
      console.error('Failed to end session:', err)
    }
  }

  const handleSetApiKey = async () => {
    try {
      await api.setApiKey(apiKeyInput)
      setShowApiKeyModal(false)
      setApiKeyInput('')
      await refreshData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set API key')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!sessionActive) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-2xl mb-4">
              <BookOpen className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Study Assistant</h1>
            <p className="text-gray-600">Your in-memory study companion for generating notes and flashcards</p>
          </div>
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold text-gray-900">How it works</h2>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-primary-600 font-medium">1.</span>
                    Upload PDFs, paste text, or add URLs
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary-600 font-medium">2.</span>
                    Generate structured notes with AI
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary-600 font-medium">3.</span>
                    Create flashcards for studying
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary-600 font-medium">4.</span>
                    Export and end session when done
                  </li>
                </ul>
              </div>
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm text-amber-800">
                  <strong>Ephemeral by design:</strong> All data is stored in memory only. When you end your session, everything is forgotten.
                </p>
              </div>
              {error && (
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}
              <Button size="lg" className="w-full" onClick={handleStartSession}>
                Start Study Session
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-blue-600 px-6 py-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">My Study Assistant</h1>
              <p className="text-xs text-blue-200">
                {resources.length} resources • {notes.length} notes • {flashcards.length} flashcards
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="light"
              size="sm"
              onClick={() => setShowApiKeyModal(true)}
            >
              <Key className="w-4 h-4 mr-1" />
              {sessionStatus?.has_api_key ? 'API Key Set ✓' : 'Set API Key'}
            </Button>
            <Button variant="light" size="sm" onClick={handleEndSession} className="hover:bg-red-500/30">
              <LogOut className="w-4 h-4 mr-1" />
              End Session
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 overflow-hidden">
        <div className="h-full grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-full min-h-0">
            <ResourcePanel
              resources={resources}
              onResourcesChange={refreshData}
              onViewResource={setViewingResource}
            />
          </div>
          <div className="h-full min-h-0">
            <NotesPanel
              notes={notes}
              resources={resources}
              hasApiKey={sessionStatus?.has_api_key || false}
              onNotesChange={refreshData}
            />
          </div>
          <div className="h-full min-h-0">
            <FlashcardsPanel
              flashcards={flashcards}
              resources={resources}
              hasApiKey={sessionStatus?.has_api_key || false}
              onFlashcardsChange={refreshData}
            />
          </div>
        </div>
      </main>

      <footer className="py-3 text-center text-sm text-gray-500">
        Built by Jessie with 💜
      </footer>

      {viewingResource && (
        <ResourceViewer resource={viewingResource} onClose={() => setViewingResource(null)} />
      )}

      <Modal isOpen={showApiKeyModal} onClose={() => setShowApiKeyModal(false)} title="Set OpenAI API Key">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Enter your OpenAI API key to enable AI-powered note generation and flashcard creation.
          </p>
          <Input
            label="API Key"
            type="password"
            placeholder="sk-..."
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
          />
          <p className="text-xs text-gray-500">
            Your key is stored only in memory for this session and never saved permanently.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowApiKeyModal(false)}>Cancel</Button>
            <Button onClick={handleSetApiKey} disabled={!apiKeyInput.trim()}>Save Key</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default App
