import { useState } from 'react'
import { Layers, Sparkles, Download, Plus, Trash2, Edit2, RotateCcw } from 'lucide-react'
import { Button } from './Button'
import { Card, CardHeader, CardContent } from './Card'
import { Input } from './Input'
import { Textarea } from './Textarea'
import { Modal } from './Modal'
import { Flashcard, Resource } from '../types'
import * as api from '../lib/api'

interface FlashcardsPanelProps {
  flashcards: Flashcard[]
  resources: Resource[]
  hasApiKey: boolean
  onFlashcardsChange: () => void
}

export function FlashcardsPanel({ flashcards, resources, hasApiKey, onFlashcardsChange }: FlashcardsPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [numCards, setNumCards] = useState(10)
  const [focusTopic, setFocusTopic] = useState('')
  const [newCardText, setNewCardText] = useState('')
  const [newCardFront, setNewCardFront] = useState('')
  const [newCardBack, setNewCardBack] = useState('')
  const [useAi, setUseAi] = useState(true)
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null)
  const [studyMode, setStudyMode] = useState(false)
  const [currentCardIndex, setCurrentCardIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError('')

    try {
      await api.generateFlashcards({
        numCards,
        focusTopic: focusTopic || undefined,
      })
      onFlashcardsChange()
      setShowGenerateModal(false)
      setFocusTopic('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCreate = async () => {
    setIsGenerating(true)
    setError('')

    try {
      if (useAi) {
        await api.createFlashcard({ text: newCardText, useAi: true })
      } else {
        await api.createFlashcard({
          text: '',
          useAi: false,
          front: newCardFront,
          back: newCardBack,
        })
      }
      onFlashcardsChange()
      setShowCreateModal(false)
      setNewCardText('')
      setNewCardFront('')
      setNewCardBack('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Creation failed')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleUpdate = async () => {
    if (!editingCard) return

    try {
      await api.updateFlashcard(editingCard.id, {
        front: newCardFront,
        back: newCardBack,
      })
      onFlashcardsChange()
      setShowEditModal(false)
      setEditingCard(null)
      setNewCardFront('')
      setNewCardBack('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    }
  }

  const handleDelete = async (cardId: string) => {
    try {
      await api.deleteFlashcard(cardId)
      onFlashcardsChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const handleExport = async () => {
    try {
      const { csv } = await api.exportFlashcardsCsv()
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'flashcards.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    }
  }

  const startEdit = (card: Flashcard) => {
    setEditingCard(card)
    setNewCardFront(card.front)
    setNewCardBack(card.back)
    setShowEditModal(true)
  }

  const nextCard = () => {
    setShowAnswer(false)
    setCurrentCardIndex((i) => (i + 1) % flashcards.length)
  }

  const prevCard = () => {
    setShowAnswer(false)
    setCurrentCardIndex((i) => (i - 1 + flashcards.length) % flashcards.length)
  }

  return (
    <>
      <Card className="h-full flex flex-col">
        <CardHeader className="bg-amber-400 rounded-t-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-900" />
              <h2 className="text-lg font-semibold text-amber-900">Flashcards</h2>
            </div>
            <div className="flex gap-2">
              {flashcards.length > 0 && (
                <>
                  <Button
                    size="sm"
                    variant="amber"
                    onClick={() => {
                      setStudyMode(!studyMode)
                      setCurrentCardIndex(0)
                      setShowAnswer(false)
                    }}
                  >
                    {studyMode ? 'List' : 'Study'}
                  </Button>
                  <Button size="sm" variant="amber" onClick={handleExport}>
                    <Download className="w-4 h-4" />
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="amber"
                onClick={() => setShowCreateModal(true)}
              >
                <Plus className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="amber"
                onClick={() => setShowGenerateModal(true)}
                disabled={!hasApiKey || resources.length === 0}
              >
                <Sparkles className="w-4 h-4 mr-1" />
                Generate
              </Button>
            </div>
          </div>
          {!hasApiKey && (
            <p className="text-xs text-amber-800 mt-2">
              Set your API key to generate flashcards
            </p>
          )}
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {flashcards.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Layers className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No flashcards yet</p>
              <p className="text-xs text-gray-400 mt-1">
                Generate from resources or create manually
              </p>
            </div>
          ) : studyMode ? (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="text-sm text-gray-500 mb-4">
                Card {currentCardIndex + 1} of {flashcards.length}
              </div>
              <div
                onClick={() => setShowAnswer(!showAnswer)}
                className="w-full max-w-md aspect-[3/2] bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl shadow-lg flex items-center justify-center p-6 cursor-pointer hover:shadow-xl transition-shadow"
              >
                <div className="text-center">
                  {showAnswer ? (
                    <>
                      <p className="text-xs text-primary-600 mb-2">Answer</p>
                      <p className="text-lg text-gray-800">{flashcards[currentCardIndex].back}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-primary-600 mb-2">Question</p>
                      <p className="text-lg text-gray-800">{flashcards[currentCardIndex].front}</p>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-4">Click card to flip</p>
              <div className="flex gap-4 mt-6">
                <Button variant="secondary" onClick={prevCard}>
                  ← Previous
                </Button>
                <Button variant="secondary" onClick={() => setShowAnswer(!showAnswer)}>
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Flip
                </Button>
                <Button variant="secondary" onClick={nextCard}>
                  Next →
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {flashcards.map((card) => (
                <div
                  key={card.id}
                  className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{card.front}</p>
                      <p className="text-sm text-gray-500 mt-1">{card.back}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button
                        onClick={() => startEdit(card)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-white transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(card.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-white transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Flashcards"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Generate flashcards from all {resources.length} resource(s) in your session.
          </p>
          <Input
            label="Number of cards"
            type="number"
            min={1}
            max={50}
            value={numCards}
            onChange={(e) => setNumCards(parseInt(e.target.value) || 10)}
          />
          <Input
            label="Focus topic (optional)"
            placeholder="e.g., Word embeddings, Neural networks..."
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowGenerateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Create Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Flashcard"
      >
        <div className="space-y-4">
          {hasApiKey && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(e) => setUseAi(e.target.checked)}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              Use AI to generate front/back from text
            </label>
          )}

          {useAi && hasApiKey ? (
            <Textarea
              label="Text to convert"
              placeholder="Paste text and AI will create a question/answer pair..."
              value={newCardText}
              onChange={(e) => setNewCardText(e.target.value)}
              rows={4}
            />
          ) : (
            <>
              <Textarea
                label="Front (Question)"
                placeholder="What is...?"
                value={newCardFront}
                onChange={(e) => setNewCardFront(e.target.value)}
                rows={2}
              />
              <Textarea
                label="Back (Answer)"
                placeholder="The answer is..."
                value={newCardBack}
                onChange={(e) => setNewCardBack(e.target.value)}
                rows={2}
              />
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={
                isGenerating ||
                (useAi && hasApiKey ? !newCardText.trim() : !newCardFront.trim() || !newCardBack.trim())
              }
            >
              {isGenerating ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Flashcard"
      >
        <div className="space-y-4">
          <Textarea
            label="Front (Question)"
            value={newCardFront}
            onChange={(e) => setNewCardFront(e.target.value)}
            rows={2}
          />
          <Textarea
            label="Back (Answer)"
            value={newCardBack}
            onChange={(e) => setNewCardBack(e.target.value)}
            rows={2}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate}>Save</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
