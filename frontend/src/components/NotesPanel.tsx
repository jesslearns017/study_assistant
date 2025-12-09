import { useState } from 'react'
import { FileText, Sparkles, Download, ChevronDown, ChevronRight, CheckSquare, BookOpen, HelpCircle, AlertTriangle, Link2 } from 'lucide-react'
import { Button } from './Button'
import { Card, CardHeader, CardContent } from './Card'
import { Input } from './Input'
import { Modal } from './Modal'
import { Note, Resource } from '../types'
import * as api from '../lib/api'

interface NotesPanelProps {
  notes: Note[]
  resources: Resource[]
  hasApiKey: boolean
  onNotesChange: () => void
}

export function NotesPanel({ notes, resources, hasApiKey, onNotesChange }: NotesPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [additionalContext, setAdditionalContext] = useState('')
  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError('')

    try {
      await api.generateNotes({
        additionalContext: additionalContext || undefined,
      })
      onNotesChange()
      setShowGenerateModal(false)
      setAdditionalContext('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExport = async (noteId: string) => {
    try {
      const { markdown } = await api.exportNoteMarkdown(noteId)
      const blob = new Blob([markdown], { type: 'text/markdown' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'notes.md'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    }
  }

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(section)) {
      newExpanded.delete(section)
    } else {
      newExpanded.add(section)
    }
    setExpandedSections(newExpanded)
  }

  return (
    <>
      <Card className="h-full flex flex-col">
        <CardHeader className="bg-pink-500 rounded-t-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-white" />
              <h2 className="text-lg font-semibold text-white">Notes</h2>
            </div>
            <Button
              variant="pink"
              size="sm"
              onClick={() => setShowGenerateModal(true)}
              disabled={!hasApiKey || resources.length === 0}
            >
              <Sparkles className="w-4 h-4 mr-1" />
              Generate
            </Button>
          </div>
          {!hasApiKey && (
            <p className="text-xs text-pink-100 mt-2">
              Set your API key to generate notes
            </p>
          )}
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {notes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm">No notes yet</p>
              <p className="text-xs text-gray-400 mt-1">
                Add resources and generate notes
              </p>
            </div>
          ) : selectedNote ? (
            <div className="space-y-4">
              {/* Back button */}
              <button
                onClick={() => setSelectedNote(null)}
                className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                ← Back to list
              </button>

              {/* Note header */}
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-medium rounded">
                      {selectedNote.category}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900 mt-1">
                      {selectedNote.date}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Professor: {selectedNote.professor}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleExport(selectedNote.id)}
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Export
                  </Button>
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Summary</h4>
                <p className="text-sm text-gray-600">{selectedNote.summary}</p>
              </div>

              {/* Action Items */}
              {selectedNote.action_items.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('actions')}
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                  >
                    {expandedSections.has('actions') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <CheckSquare className="w-4 h-4" />
                    Action Items ({selectedNote.action_items.length})
                  </button>
                  {expandedSections.has('actions') && (
                    <ul className="space-y-1 ml-6">
                      {selectedNote.action_items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                          <input type="checkbox" className="mt-1 rounded border-gray-300" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Overview */}
              <div>
                <button
                  onClick={() => toggleSection('overview')}
                  className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                >
                  {expandedSections.has('overview') ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  Overview
                </button>
                {expandedSections.has('overview') && (
                  <p className="text-sm text-gray-600 ml-6">{selectedNote.overview}</p>
                )}
              </div>

              {/* Key Concepts */}
              {Object.entries(selectedNote.key_concepts).map(([section, bullets]) => (
                <div key={section}>
                  <button
                    onClick={() => toggleSection(section)}
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                  >
                    {expandedSections.has(section) ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    {section}
                  </button>
                  {expandedSections.has(section) && (
                    <ul className="space-y-1 ml-6">
                      {bullets.map((bullet, i) => (
                        <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                          <span className="text-gray-400">•</span>
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

              {/* Definitions */}
              {selectedNote.definitions && Object.keys(selectedNote.definitions).length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('definitions')}
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                  >
                    {expandedSections.has('definitions') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <BookOpen className="w-4 h-4" />
                    Definitions ({Object.keys(selectedNote.definitions).length})
                  </button>
                  {expandedSections.has('definitions') && (
                    <div className="space-y-2 ml-6">
                      {Object.entries(selectedNote.definitions).map(([term, definition], i) => (
                        <div key={i} className="p-3 bg-blue-50 rounded-lg border border-blue-100">
                          <p className="text-sm font-medium text-blue-900">{term}</p>
                          <p className="text-sm text-blue-700 mt-1">{definition}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Study Prompts */}
              {selectedNote.study_prompts && selectedNote.study_prompts.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('study_prompts')}
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                  >
                    {expandedSections.has('study_prompts') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <HelpCircle className="w-4 h-4" />
                    Study Prompts ({selectedNote.study_prompts.length})
                  </button>
                  {expandedSections.has('study_prompts') && (
                    <ul className="space-y-2 ml-6">
                      {selectedNote.study_prompts.map((prompt, i) => (
                        <li key={i} className="p-3 bg-purple-50 rounded-lg border border-purple-100 text-sm text-purple-800">
                          <span className="font-medium text-purple-600">Q{i + 1}:</span> {prompt}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Clarity Flags */}
              {selectedNote.clarity_flags && selectedNote.clarity_flags.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('clarity_flags')}
                    className="flex items-center gap-2 text-sm font-medium text-amber-700 mb-2"
                  >
                    {expandedSections.has('clarity_flags') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <AlertTriangle className="w-4 h-4" />
                    Needs Clarification ({selectedNote.clarity_flags.length})
                  </button>
                  {expandedSections.has('clarity_flags') && (
                    <ul className="space-y-2 ml-6">
                      {selectedNote.clarity_flags.map((flag, i) => (
                        <li key={i} className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-sm text-amber-800">
                          {flag}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Shared Links */}
              {selectedNote.shared_links && selectedNote.shared_links.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('shared_links')}
                    className="flex items-center gap-2 text-sm font-medium text-blue-700 mb-2"
                  >
                    {expandedSections.has('shared_links') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    <Link2 className="w-4 h-4" />
                    Shared Links ({selectedNote.shared_links.length})
                  </button>
                  {expandedSections.has('shared_links') && (
                    <ul className="space-y-2 ml-6">
                      {selectedNote.shared_links.map((link, i) => (
                        <li key={i} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <a 
                            href={link.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {link.title || link.url}
                          </a>
                          {link.context && (
                            <p className="text-xs text-blue-600 mt-1">{link.context}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Resources */}
              {selectedNote.resources.length > 0 && (
                <div>
                  <button
                    onClick={() => toggleSection('resources')}
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                  >
                    {expandedSections.has('resources') ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                    Resources ({selectedNote.resources.length})
                  </button>
                  {expandedSections.has('resources') && (
                    <ul className="space-y-1 ml-6">
                      {selectedNote.resources.map((resource, i) => (
                        <li key={i} className="text-sm text-primary-600 hover:text-primary-700">
                          {resource.startsWith('http') ? (
                            <a href={resource} target="_blank" rel="noopener noreferrer">
                              {resource}
                            </a>
                          ) : (
                            resource
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {notes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => {
                    setSelectedNote(note)
                    setExpandedSections(new Set(['actions', 'overview']))
                  }}
                  className="w-full text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="inline-block px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-medium rounded">
                        {note.category}
                      </span>
                      <p className="text-sm font-medium text-gray-900 mt-1">
                        {note.date}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {note.summary}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Notes"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Generate structured notes from all {resources.length} resource(s) in your session.
          </p>
          <Input
            label="Additional Context (optional)"
            placeholder="e.g., Course: CS 101, Focus on algorithms..."
            value={additionalContext}
            onChange={(e) => setAdditionalContext(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowGenerateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Generate Notes'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
