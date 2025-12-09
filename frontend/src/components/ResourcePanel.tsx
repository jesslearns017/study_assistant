import { useState, useRef } from 'react'
import { Upload, Link, FileText, Trash2, Eye, File, Globe, BookOpen } from 'lucide-react'
import { Button } from './Button'
import { Card, CardHeader, CardContent } from './Card'
import { Input } from './Input'
import { Textarea } from './Textarea'
import { Modal } from './Modal'
import { Resource } from '../types'
import * as api from '../lib/api'

interface ResourcePanelProps {
  resources: Resource[]
  onResourcesChange: () => void
  onViewResource: (resource: Resource) => void
}

export function ResourcePanel({ resources, onResourcesChange, onViewResource }: ResourcePanelProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [showUrlModal, setShowUrlModal] = useState(false)
  const [showTextModal, setShowTextModal] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [textInput, setTextInput] = useState('')
  const [textName, setTextName] = useState('')
  const [isMarkdown, setIsMarkdown] = useState(false)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    await uploadFiles(Array.from(files))
  }

  const uploadFiles = async (files: File[]) => {
    setIsUploading(true)
    setError('')

    const errors: string[] = []
    let successCount = 0

    for (const file of files) {
      try {
        await api.uploadFile(file)
        successCount++
        // Refresh after each successful upload so user sees progress
        onResourcesChange()
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : 'Upload failed'}`)
      }
    }

    if (errors.length > 0) {
      setError(`Failed to upload ${errors.length} file(s): ${errors.join('; ')}`)
    }

    setIsUploading(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const files = Array.from(e.dataTransfer.files).filter(file => {
      const ext = file.name.split('.').pop()?.toLowerCase()
      return ['pdf', 'txt', 'md', 'ipynb', 'docx', 'pptx', 'xlsx'].includes(ext || '')
    })
    
    if (files.length > 0) {
      await uploadFiles(files)
    } else {
      setError('Please drop supported files (PDF, Word, Excel, PowerPoint, TXT, MD)')
    }
  }

  const handleAddUrl = async () => {
    if (!urlInput.trim()) return

    setIsUploading(true)
    setError('')

    try {
      await api.addUrl(urlInput.trim())
      onResourcesChange()
      setShowUrlModal(false)
      setUrlInput('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch URL')
    } finally {
      setIsUploading(false)
    }
  }

  const handleAddText = async () => {
    if (!textInput.trim() || !textName.trim()) return

    setIsUploading(true)
    setError('')

    try {
      await api.addText(textInput.trim(), textName.trim(), isMarkdown)
      onResourcesChange()
      setShowTextModal(false)
      setTextInput('')
      setTextName('')
      setIsMarkdown(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add text')
    } finally {
      setIsUploading(false)
    }
  }

  const handleDelete = async (resourceId: string) => {
    try {
      await api.deleteResource(resourceId)
      onResourcesChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete')
    }
  }

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <File className="w-4 h-4 text-red-500" />
      case 'url':
        return <Globe className="w-4 h-4 text-blue-500" />
      case 'ipynb':
        return <BookOpen className="w-4 h-4 text-orange-500" />
      case 'docx':
        return <FileText className="w-4 h-4 text-blue-600" />
      case 'pptx':
        return <FileText className="w-4 h-4 text-orange-600" />
      case 'xlsx':
        return <FileText className="w-4 h-4 text-green-600" />
      default:
        return <FileText className="w-4 h-4 text-gray-500" />
    }
  }

  return (
    <>
      <Card className="h-full flex flex-col">
        <CardHeader className="bg-teal-500 rounded-t-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-white" />
              <h2 className="text-lg font-semibold text-white">Resources</h2>
            </div>
            <span className="text-sm text-teal-100">{resources.length} items</span>
          </div>
        </CardHeader>
        <CardContent 
          className={`flex-1 overflow-hidden flex flex-col relative ${isDragging ? 'ring-2 ring-emerald-500 ring-inset rounded-b-xl' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Drag overlay */}
          {isDragging && resources.length > 0 && (
            <div className="absolute inset-0 bg-emerald-50/90 flex items-center justify-center z-10 rounded-b-xl">
              <div className="text-center">
                <Upload className="w-12 h-12 mx-auto mb-2 text-emerald-500" />
                <p className="text-sm font-medium text-emerald-600">Drop files here</p>
              </div>
            </div>
          )}
          {/* Upload buttons */}
          <div className="flex gap-2 mb-4">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.txt,.md,.ipynb,.docx,.pptx,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              <Upload className="w-4 h-4 mr-1" />
              Upload
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowUrlModal(true)}
              disabled={isUploading}
            >
              <Link className="w-4 h-4 mr-1" />
              URL
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowTextModal(true)}
              disabled={isUploading}
            >
              <FileText className="w-4 h-4 mr-1" />
              Text
            </Button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Resource list */}
          <div className="flex-1 overflow-y-auto space-y-2">
            {resources.length === 0 ? (
              <div 
                className={`text-center py-8 border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
                  isDragging 
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
                    : 'border-gray-200 text-gray-500 hover:border-emerald-300 hover:bg-emerald-50/50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className={`w-12 h-12 mx-auto mb-3 ${isDragging ? 'text-emerald-500' : 'text-gray-300'}`} />
                <p className="text-sm font-medium">
                  {isDragging ? 'Drop files here' : 'Drag & drop files here'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  or click to browse • PDF, Word, Excel, PowerPoint
                </p>
              </div>
            ) : (
              resources.map((resource) => (
                <div
                  key={resource.id}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
                >
                  {getResourceIcon(resource.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {resource.name}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {resource.type}
                    </p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onViewResource(resource)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-white transition-colors"
                      title="View"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(resource.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-white transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* URL Modal */}
      <Modal
        isOpen={showUrlModal}
        onClose={() => setShowUrlModal(false)}
        title="Add URL"
      >
        <div className="space-y-4">
          <Input
            label="URL"
            placeholder="https://example.com/article"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowUrlModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddUrl} disabled={isUploading || !urlInput.trim()}>
              {isUploading ? 'Adding...' : 'Add URL'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Text Modal */}
      <Modal
        isOpen={showTextModal}
        onClose={() => setShowTextModal(false)}
        title="Add Text"
        className="max-w-2xl"
      >
        <div className="space-y-4">
          <Input
            label="Name"
            placeholder="Lecture transcript, notes, etc."
            value={textName}
            onChange={(e) => setTextName(e.target.value)}
          />
          <Textarea
            label="Content"
            placeholder="Paste your text or transcript here..."
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            rows={10}
          />
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isMarkdown}
              onChange={(e) => setIsMarkdown(e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            This is Markdown
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setShowTextModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddText} 
              disabled={isUploading || !textInput.trim() || !textName.trim()}
            >
              {isUploading ? 'Adding...' : 'Add Text'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
